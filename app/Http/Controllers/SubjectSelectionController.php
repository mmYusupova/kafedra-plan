<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\Department;
use App\Models\Semester;
use App\Models\Student;
use App\Models\Subject;
use App\Models\SubjectChoiceGroup;
use App\Models\SubjectSelection;
use App\Models\SubjectSelectionHistory;
use App\Models\Teacher;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\ExcelReportService;
use App\Services\NotificationService;
use App\Support\PhoneNormalizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SubjectSelectionController extends Controller
{
    use DepartmentScoped;

    /**
     * Staff / Admin management view.
     */
    public function manageIndex(Request $request): Response
    {
        $user = $request->user();
        Gate::authorize('manage', SubjectChoiceGroup::class);

        $subjects = $this->scopeDepartment(Subject::query()->with(['semester', 'teacher.user:id,name']), $user)->latest()->get();
        $choiceGroups = $this->scopeDepartment(
            SubjectChoiceGroup::query()->with(['semester', 'subjectA', 'subjectB', 'selections.student.user:id,name', 'selections.selectedSubject']),
            $user
        )->latest()->get();
        $students = $this->scopeDepartment(Student::query()->with('user:id,name,email,phone,username'), $user)->orderBy('course')->orderBy('group_name')->get();

        return Inertia::render('SubjectSelection/Manage', [
            'subjects' => $subjects,
            'choiceGroups' => $choiceGroups,
            'students' => $students,
            'semesters' => Semester::with('academicYear')->orderByDesc('id')->get(),
            'teachers' => $this->scopeDepartment(Teacher::query()->with('user:id,name')->where('is_active', true), $user)->get(),
            'departments' => $user->isAdmin() ? Department::all() : [$user->department],
        ]);
    }

    public function storeSubject(Request $request): RedirectResponse
    {
        $user = $request->user();
        Gate::authorize('manage', SubjectChoiceGroup::class);

        $data = $request->validate([
            'department_id' => ['nullable', 'exists:departments,id'],
            'semester_id' => ['required', 'exists:semesters,id'],
            'course' => ['required', 'integer', 'min:1', 'max:6'],
            'group_name' => ['required', 'string', 'max:64'],
            'name_uz' => ['required', 'string', 'max:255'],
            'name_uz_cyrl' => ['nullable', 'string', 'max:255'],
            'name_ru' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'credits' => ['required', 'integer', 'min:1', 'max:15'],
            'hours' => ['required', 'integer', 'min:10', 'max:400'],
            'teacher_id' => ['nullable', 'exists:teachers,id'],
            'is_elective' => ['required', 'boolean'],
        ]);

        $data['name_uz_cyrl'] = $data['name_uz_cyrl'] ?? $data['name_uz'];
        $departmentId = $this->resolveDepartmentId($user, $data['department_id'] ?? null);
        $subject = Subject::create([...$data, 'department_id' => $departmentId]);
        ActivityLogger::log('create', 'subject', $subject->id, null, ['name' => $subject->name_uz], $departmentId);

        return back()->with('success', 'Subject created.');
    }

    public function storeChoiceGroup(Request $request, NotificationService $notifier): RedirectResponse
    {
        $user = $request->user();
        Gate::authorize('manage', SubjectChoiceGroup::class);

        $data = $request->validate([
            'department_id' => ['nullable', 'exists:departments,id'],
            'semester_id' => ['required', 'exists:semesters,id'],
            'course' => ['required', 'integer', 'min:1', 'max:6'],
            'group_name' => ['required', 'string', 'max:64'],
            'title' => ['required', 'string', 'max:255'],
            'subject_a_id' => ['required', 'exists:subjects,id'],
            'subject_b_id' => ['required', 'exists:subjects,id', 'different:subject_a_id'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'allow_change' => ['boolean'],
        ]);

        $departmentId = $this->resolveDepartmentId($user, $data['department_id'] ?? null);
        $group = SubjectChoiceGroup::create([...$data, 'department_id' => $departmentId]);

        $students = Student::with('user')
            ->where('department_id', $departmentId)
            ->where('course', $data['course'])
            ->where('group_name', $data['group_name'])
            ->where('is_active', true)
            ->get();

        foreach ($students as $student) {
            if ($student->user) {
                $notifier->notify(
                    $student->user,
                    'subject_selection_opened',
                    [
                        'uz' => 'Fan tanlash boshlandi',
                        'uz_Cyrl' => 'Фан танлаш бошланди',
                        'ru' => 'Начался выбор дисциплин',
                    ],
                    [
                        'uz' => "{$group->title} bo'yicha tanlov ochildi ({$group->ends_at->format('Y-m-d H:i')} gacha).",
                        'uz_Cyrl' => "{$group->title} бўйича танлов очилди ({$group->ends_at->format('Y-m-d H:i')} гача).",
                        'ru' => "Открыт выбор по \"{$group->title}\" до {$group->ends_at->format('Y-m-d H:i')}.",
                    ],
                    'subject_choice_group',
                    $group->id
                );
            }
        }

        ActivityLogger::log('create', 'subject_choice_group', $group->id, null, ['title' => $group->title], $departmentId);

        return back()->with('success', 'Choice pair created.');
    }

    public function storeStudent(Request $request): RedirectResponse
    {
        $user = $request->user();
        Gate::authorize('manage', SubjectChoiceGroup::class);

        PhoneNormalizer::mergeIntoRequest($request);

        $data = $request->validate([
            'department_id' => ['nullable', 'exists:departments,id'],
            'name' => ['required', 'string', 'max:255'],
            'username' => ['nullable', 'string', 'max:64', 'unique:users,username'],
            'phone' => ['required', 'string', 'regex:/^\+\d{9,15}$/', 'unique:users,phone'],
            'student_code' => ['required', 'string', 'max:64', 'unique:students,student_code'],
            'course' => ['required', 'integer', 'min:1', 'max:6'],
            'group_name' => ['required', 'string', 'max:64'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        $departmentId = $this->resolveDepartmentId($user, $data['department_id'] ?? null);

        DB::transaction(function () use ($data, $departmentId) {
            $newUser = User::create([
                'name' => $data['name'],
                'username' => PhoneNormalizer::resolveUsername($data['username'] ?? null, $data['phone'], $data['name']),
                'phone' => $data['phone'],
                'role' => User::ROLE_STUDENT,
                'department_id' => $departmentId,
                'password' => Hash::make($data['password']),
            ]);

            Student::create([
                'user_id' => $newUser->id,
                'department_id' => $departmentId,
                'student_code' => $data['student_code'],
                'course' => $data['course'],
                'group_name' => $data['group_name'],
                'enrollment_year' => (int) now()->format('Y'),
            ]);
        });

        return back()->with('success', 'Student added.');
    }

    public function importStudents(Request $request, ExcelReportService $excel): RedirectResponse
    {
        $user = $request->user();
        Gate::authorize('manage', SubjectChoiceGroup::class);

        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv'],
            'department_id' => ['nullable', 'exists:departments,id'],
        ]);

        $departmentId = $this->resolveDepartmentId($user, $request->integer('department_id') ?: null);
        $rows = $excel->parseUploadedFile($request->file('file')->getRealPath());

        $created = 0;
        DB::transaction(function () use ($rows, $departmentId, &$created) {
            foreach ($rows as $row) {
                $name = trim((string) ($row['name'] ?? $row['full_name'] ?? ''));
                $code = trim((string) ($row['student_code'] ?? ''));
                $group = trim((string) ($row['group_name'] ?? ''));
                $course = (int) ($row['course'] ?? 1);
                if ($name === '' || $code === '' || $group === '') {
                    continue;
                }
                if (Student::where('student_code', $code)->exists()) {
                    continue;
                }

                $username = strtolower(preg_replace('/[^a-zA-Z0-9_]/', '', $code));
                if (User::where('username', $username)->exists()) {
                    $username .= '_'.rand(10, 99);
                }

                $rawPhone = $row['phone'] ?? $row['telefon'] ?? null;
                $phone = $rawPhone !== null ? PhoneNormalizer::normalize((string) $rawPhone) : null;
                if ($phone !== null && User::where('phone', $phone)->exists()) {
                    $phone = null;
                }

                $newUser = User::create([
                    'name' => $name,
                    'username' => $username,
                    'phone' => $phone,
                    'role' => User::ROLE_STUDENT,
                    'department_id' => $departmentId,
                    'password' => Hash::make($code),
                ]);

                Student::create([
                    'user_id' => $newUser->id,
                    'department_id' => $departmentId,
                    'student_code' => $code,
                    'course' => $course,
                    'group_name' => $group,
                    'enrollment_year' => (int) now()->format('Y'),
                ]);
                $created++;
            }
        });

        return back()->with('success', "Imported {$created} students.");
    }

    public function exportExcel(Request $request, ExcelReportService $excel): StreamedResponse
    {
        $user = $request->user();
        Gate::authorize('manage', SubjectChoiceGroup::class);

        $groupIds = $this->scopeDepartment(SubjectChoiceGroup::query(), $user)->pluck('id');
        $selections = SubjectSelection::with(['student.user', 'choiceGroup', 'selectedSubject'])
            ->whereIn('choice_group_id', $groupIds)
            ->latest('selected_at')
            ->get();

        return $excel->download(
            'Fan tanlovi natijalari',
            ['Talaba F.I.Sh.', 'Talaba kodi', 'Kurs', 'Guruh', 'Tanlov juftligi', 'Tanlangan fan', 'Vaqt'],
            $selections->map(fn ($s) => [
                $s->student?->user?->name ?? '-',
                $s->student?->student_code ?? '-',
                $s->student?->course ?? '-',
                $s->student?->group_name ?? '-',
                $s->choiceGroup?->title ?? '-',
                $s->selectedSubject?->name_uz ?? '-',
                $s->selected_at?->format('Y-m-d H:i') ?? '-',
            ])->all(),
            'fan-tanlovi-natijalari.xlsx'
        );
    }

    /**
     * Student portal view: strictly isolated to own department, course, and group_name.
     */
    public function studentIndex(Request $request): Response
    {
        $user = $request->user();
        $student = $user->student;
        abort_unless($user->isStudent() && $student, 403);

        $mandatorySubjects = Subject::with(['semester', 'teacher.user:id,name'])
            ->where('department_id', $student->department_id)
            ->where('course', $student->course)
            ->where('group_name', $student->group_name)
            ->where('is_elective', false)
            ->get();

        $choiceGroups = SubjectChoiceGroup::with(['semester', 'subjectA.teacher.user:id,name', 'subjectB.teacher.user:id,name'])
            ->where('department_id', $student->department_id)
            ->where('course', $student->course)
            ->where('group_name', $student->group_name)
            ->get()
            ->map(function (SubjectChoiceGroup $group) use ($student) {
                $selection = SubjectSelection::with('selectedSubject')
                    ->where('choice_group_id', $group->id)
                    ->where('student_id', $student->id)
                    ->first();

                return [
                    'id' => $group->id,
                    'title' => $group->title,
                    'semester' => $group->semester,
                    'subject_a' => $group->subjectA,
                    'subject_b' => $group->subjectB,
                    'starts_at' => $group->starts_at,
                    'ends_at' => $group->ends_at,
                    'allow_change' => $group->allow_change,
                    'is_open' => $group->isOpen(),
                    'my_selection' => $selection,
                ];
            });

        return Inertia::render('SubjectSelection/StudentPortal', [
            'student' => $student->load('department'),
            'mandatorySubjects' => $mandatorySubjects,
            'choiceGroups' => $choiceGroups,
        ]);
    }

    /**
     * Student submits or updates a selection with strict backend & transactional guarantees.
     */
    public function vote(Request $request, SubjectChoiceGroup $choiceGroup): RedirectResponse
    {
        $user = $request->user();
        Gate::authorize('vote', $choiceGroup);

        $data = $request->validate([
            'selected_subject_id' => ['required', 'integer'],
        ]);

        $subjectId = (int) $data['selected_subject_id'];
        if (! in_array($subjectId, [$choiceGroup->subject_a_id, $choiceGroup->subject_b_id], true)) {
            abort(422, 'Selected subject does not belong to this choice pair.');
        }

        if (! $choiceGroup->isOpen()) {
            return back()->with('error', 'Tanlov muddati tugagan yoki hali boshlanmagan.');
        }

        $student = $user->student;

        DB::transaction(function () use ($choiceGroup, $student, $subjectId, $user) {
            $existing = SubjectSelection::where('choice_group_id', $choiceGroup->id)
                ->where('student_id', $student->id)
                ->lockForUpdate()
                ->first();

            if ($existing) {
                if (! $choiceGroup->allow_change) {
                    abort(403, 'Changing selection is not allowed for this pair.');
                }
                if ($existing->selected_subject_id === $subjectId) {
                    return;
                }

                $oldSubjectId = $existing->selected_subject_id;
                $existing->update([
                    'selected_subject_id' => $subjectId,
                    'selected_at' => now(),
                ]);

                SubjectSelectionHistory::create([
                    'selection_id' => $existing->id,
                    'choice_group_id' => $choiceGroup->id,
                    'student_id' => $student->id,
                    'old_subject_id' => $oldSubjectId,
                    'new_subject_id' => $subjectId,
                    'changed_by_user_id' => $user->id,
                    'changed_at' => now(),
                ]);
            } else {
                $selection = SubjectSelection::create([
                    'choice_group_id' => $choiceGroup->id,
                    'student_id' => $student->id,
                    'selected_subject_id' => $subjectId,
                    'selected_at' => now(),
                ]);

                SubjectSelectionHistory::create([
                    'selection_id' => $selection->id,
                    'choice_group_id' => $choiceGroup->id,
                    'student_id' => $student->id,
                    'old_subject_id' => null,
                    'new_subject_id' => $subjectId,
                    'changed_by_user_id' => $user->id,
                    'changed_at' => now(),
                ]);
            }
        });

        ActivityLogger::log('subject_vote', 'subject_choice_group', $choiceGroup->id, null, ['selected_subject_id' => $subjectId], $student->department_id);

        return back()->with('success', 'Tanlovingiz saqlandi.');
    }
}
