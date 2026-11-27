<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\AcademicYear;
use App\Models\DormitoryInspection;
use App\Models\Teacher;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\NotificationService;
use App\Services\PdfReportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class DormitoryInspectionController extends Controller
{
    use DepartmentScoped;

    public function index(Request $request): Response
    {
        $user = $request->user();

        $query = $this->scopeDepartment(
            DormitoryInspection::query()->with(['teacher1.user:id,name', 'teacher2.user:id,name', 'academicYear:id,name']),
            $user
        );

        if ($month = $request->integer('month_number')) {
            $query->where('month_number', $month);
        }
        if ($status = $request->string('status')->toString()) {
            $query->where('status', $status);
        }

        return Inertia::render('DormitoryInspections/Index', [
            'inspections' => $query->orderBy('month_number')->orderBy('inspection_date')->get(),
            'teachers' => $this->scopeDepartment(Teacher::query()->with('user:id,name')->where('is_active', true), $user)->get(),
            'academicYears' => AcademicYear::orderByDesc('start_date')->get(),
            'filters' => $request->only(['month_number', 'status']),
        ]);
    }

    public function store(Request $request, NotificationService $notifier): RedirectResponse
    {
        $user = $request->user();
        if (! $user->isStaff()) {
            abort(403);
        }

        $data = $request->validate([
            'department_id' => ['nullable', 'exists:departments,id'],
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'month_number' => ['required', 'integer', 'min:1', 'max:12'],
            'teacher_1_id' => ['required', 'exists:teachers,id'],
            'teacher_2_id' => ['required', 'exists:teachers,id', 'different:teacher_1_id'],
            'inspection_date' => ['required', 'date'],
            'dormitory_name' => ['required', 'string', 'max:255'],
            'room_info' => ['nullable', 'string', 'max:255'],
            'dormitory_details' => ['nullable', 'string'],
        ]);

        $departmentId = $this->resolveDepartmentId($user, $data['department_id'] ?? null);
        $inspection = DormitoryInspection::create([
            ...$data,
            'department_id' => $departmentId,
            'status' => 'planned',
        ]);

        foreach ([$data['teacher_1_id'], $data['teacher_2_id']] as $tid) {
            $teacher = Teacher::with('user')->find($tid);
            if ($teacher?->user) {
                $notifier->notify(
                    $teacher->user,
                    'ttj_scheduled',
                    [
                        'uz' => 'TTJ tekshiruvi belgilandi',
                        'uz_Cyrl' => 'ТТЖ текшируви белгиланди',
                        'ru' => 'Назначена проверка общежития (TTJ)',
                    ],
                    [
                        'uz' => "{$inspection->inspection_date->format('Y-m-d')} kuni {$inspection->dormitory_name} tekshiruviga mas'ul etib belgilandingiz.",
                        'uz_Cyrl' => "{$inspection->inspection_date->format('Y-m-d')} куни {$inspection->dormitory_name} текширувига масъул этиб белгиландингиз.",
                        'ru' => "Вы назначены ответственным за проверку {$inspection->dormitory_name} ({$inspection->inspection_date->format('Y-m-d')}).",
                    ],
                    'dormitory_inspection',
                    $inspection->id
                );
            }
        }

        ActivityLogger::log('create', 'dormitory_inspection', $inspection->id, null, ['month' => $inspection->month_number], $departmentId);

        return back()->with('success', 'TTJ inspection scheduled.');
    }

    public function update(Request $request, DormitoryInspection $dormitoryInspection): RedirectResponse
    {
        $user = $request->user();
        $this->authorizeInspectionEdit($user, $dormitoryInspection);

        $data = $request->validate([
            'room_info' => ['nullable', 'string', 'max:255'],
            'dormitory_details' => ['nullable', 'string'],
            'results' => ['nullable', 'string'],
            'problems' => ['nullable', 'string'],
            'proposals' => ['nullable', 'string'],
            'status' => ['required', Rule::in(['planned', 'in_progress', 'completed', 'overdue'])],
            'photos' => ['nullable', 'array'],
            'photos.*' => ['file', 'mimes:jpg,jpeg,png,webp,gif', 'max:15360'],
        ]);

        $paths = $dormitoryInspection->photo_paths ?? [];
        if ($request->hasFile('photos')) {
            foreach ($request->file('photos') as $photo) {
                $paths[] = $photo->store("ttj/{$dormitoryInspection->id}", 'local');
            }
        }

        $dormitoryInspection->update([
            'room_info' => $data['room_info'] ?? $dormitoryInspection->room_info,
            'dormitory_details' => $data['dormitory_details'] ?? $dormitoryInspection->dormitory_details,
            'results' => $data['results'] ?? $dormitoryInspection->results,
            'problems' => $data['problems'] ?? $dormitoryInspection->problems,
            'proposals' => $data['proposals'] ?? $dormitoryInspection->proposals,
            'status' => $data['status'],
            'photo_paths' => $paths,
        ]);

        ActivityLogger::log('update', 'dormitory_inspection', $dormitoryInspection->id, null, ['status' => $data['status']], $dormitoryInspection->department_id);

        return back()->with('success', 'TTJ inspection updated.');
    }

    public function uploadPhotos(Request $request, DormitoryInspection $dormitoryInspection): RedirectResponse
    {
        $this->authorizeInspectionEdit($request->user(), $dormitoryInspection);

        $request->validate([
            'photos' => ['required', 'array', 'min:1'],
            'photos.*' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,gif', 'max:15360'],
        ]);

        $paths = $dormitoryInspection->photo_paths ?? [];
        foreach ($request->file('photos', []) as $photo) {
            $paths[] = $photo->store("ttj/{$dormitoryInspection->id}", 'local');
        }

        $dormitoryInspection->update([
            'photo_paths' => $paths,
            'status' => $dormitoryInspection->status === 'planned' ? 'in_progress' : $dormitoryInspection->status,
        ]);

        ActivityLogger::log('upload_photos', 'dormitory_inspection', $dormitoryInspection->id, null, [
            'photos_count' => count($paths),
        ], $dormitoryInspection->department_id);

        return back()->with('success', 'TTJ photos uploaded.');
    }

    public function deletePhoto(Request $request, DormitoryInspection $dormitoryInspection, int $index): RedirectResponse
    {
        $this->authorizeInspectionEdit($request->user(), $dormitoryInspection);

        $paths = $dormitoryInspection->photo_paths ?? [];
        abort_unless(isset($paths[$index]), 404);

        Storage::disk('local')->delete($paths[$index]);
        array_splice($paths, $index, 1);

        $dormitoryInspection->update(['photo_paths' => array_values($paths)]);
        ActivityLogger::log('delete_photo', 'dormitory_inspection', $dormitoryInspection->id, null, null, $dormitoryInspection->department_id);

        return back()->with('success', 'Photo deleted.');
    }

    public function photo(Request $request, DormitoryInspection $dormitoryInspection, int $index): BinaryFileResponse
    {
        $this->ensureSameDepartment($request->user(), $dormitoryInspection->department_id);
        if ($request->user()->isStudent()) {
            abort(403);
        }

        $paths = $dormitoryInspection->photo_paths ?? [];
        abort_unless(isset($paths[$index]), 404);

        $fullPath = Storage::disk('local')->path($paths[$index]);
        abort_unless(is_file($fullPath), 404);

        return response()->file($fullPath, ['Cache-Control' => 'no-store']);
    }

    public function pdf(Request $request, DormitoryInspection $dormitoryInspection, PdfReportService $pdf): HttpResponse
    {
        $this->ensureSameDepartment($request->user(), $dormitoryInspection->department_id);
        if ($request->user()->isStudent()) {
            abort(403);
        }

        $dormitoryInspection->load(['department', 'academicYear', 'teacher1.user', 'teacher2.user']);
        $images = collect($dormitoryInspection->photo_paths ?? [])
            ->map(fn (string $path) => $pdf->imageToDataUri($path))
            ->filter()
            ->values()
            ->all();

        return $pdf->renderView('pdf.ttj_inspection', [
            'inspection' => $dormitoryInspection,
            'images' => $images,
        ], "ttj-inspection-{$dormitoryInspection->id}.pdf");
    }

    private function authorizeInspectionEdit(User $user, DormitoryInspection $inspection): void
    {
        $this->ensureSameDepartment($user, $inspection->department_id);

        $isAssignedTeacher = $user->teacher && in_array(
            $user->teacher->id,
            [$inspection->teacher_1_id, $inspection->teacher_2_id],
            true
        );

        if (! $user->isStaff() && ! $isAssignedTeacher) {
            abort(403);
        }
    }
}
