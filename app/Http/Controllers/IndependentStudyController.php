<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\IndependentStudyReport;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use App\Services\ActivityLogger;
use App\Services\ExcelReportService;
use App\Services\PdfReportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response as HttpResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class IndependentStudyController extends Controller
{
    use DepartmentScoped;

    public function index(Request $request): Response
    {
        $user = $request->user();

        $query = $this->scopeDepartment(
            IndependentStudyReport::query()->with(['teacher.user:id,name']),
            $user
        );

        if ($user->isTeacher() && $user->teacher) {
            $query->where('teacher_id', $user->teacher->id);
        }

        if ($status = $request->string('status')->toString()) {
            $query->where('status', $status);
        }

        if ($group = $request->string('group_name')->toString()) {
            $query->where('group_name', $group);
        }

        $reports = $query->orderByDesc('study_date')->get();

        $weeklyCount = $this->scopeDepartment(IndependentStudyReport::query(), $user)
            ->where('study_date', '>=', now()->startOfWeek()->toDateString())
            ->count();
        $monthlyCount = $this->scopeDepartment(IndependentStudyReport::query(), $user)
            ->where('study_date', '>=', now()->startOfMonth()->toDateString())
            ->count();

        $groups = $this->scopeDepartment(Student::query(), $user)
            ->select('group_name')
            ->distinct()
            ->pluck('group_name')
            ->merge($this->scopeDepartment(Subject::query(), $user)->select('group_name')->distinct()->pluck('group_name'))
            ->merge($this->scopeDepartment(IndependentStudyReport::query(), $user)->whereNotNull('group_name')->select('group_name')->distinct()->pluck('group_name'))
            ->filter()
            ->unique()
            ->sort()
            ->values();

        return Inertia::render('IndependentStudy/Index', [
            'reports' => $reports,
            'stats' => [
                'weeklyCount' => $weeklyCount,
                'monthlyCount' => $monthlyCount,
                'approvedCount' => $reports->where('status', 'approved')->count(),
            ],
            'teachers' => $this->scopeDepartment(Teacher::query()->with('user:id,name')->where('is_active', true), $user)->get(),
            'groups' => $groups,
            'filters' => $request->only(['status', 'group_name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'department_id' => ['nullable', 'exists:departments,id'],
            'teacher_id' => ['nullable', 'exists:teachers,id'],
            'course' => ['nullable', 'integer', 'min:1', 'max:6'],
            'group_name' => ['required', 'string', 'max:64'],
            'study_date' => ['required', 'date'],
            'teacher_plan' => ['required', 'string'],
            'student_assignments' => ['nullable', 'string'],
            'assignment_file' => ['nullable', 'file', 'max:10240'],
        ]);

        $departmentId = $this->resolveDepartmentId($user, $data['department_id'] ?? null);
        $teacherId = $user->isTeacher() && $user->teacher
            ? $user->teacher->id
            : (int) ($data['teacher_id'] ?? 0);

        abort_unless($teacherId > 0, 422, 'Teacher is required.');

        $assignmentPath = $request->hasFile('assignment_file')
            ? $request->file('assignment_file')->store("independent_study/{$departmentId}", 'local')
            : null;

        $report = IndependentStudyReport::create([
            'department_id' => $departmentId,
            'teacher_id' => $teacherId,
            'course' => $data['course'] ?? null,
            'group_name' => trim($data['group_name']),
            'study_date' => $data['study_date'],
            'teacher_plan' => $data['teacher_plan'],
            'student_assignments' => $data['student_assignments'] ?? null,
            'assignment_file_path' => $assignmentPath,
            'status' => 'planned',
        ]);

        ActivityLogger::log('create', 'independent_study_report', $report->id, null, [
            'study_date' => $data['study_date'],
            'group_name' => $report->group_name,
        ], $departmentId);

        return back()->with('success', 'Independent study plan saved.');
    }

    public function submitReport(Request $request, IndependentStudyReport $independentStudyReport): RedirectResponse
    {
        $user = $request->user();
        $this->ensureSameDepartment($user, $independentStudyReport->department_id);

        if ($user->isTeacher() && $user->teacher?->id !== $independentStudyReport->teacher_id) {
            abort(403);
        }

        $data = $request->validate([
            'activity_report' => ['required', 'string'],
            'proof_file' => ['nullable', 'file', 'max:10240'],
        ]);

        $proofPath = $independentStudyReport->proof_file_path;
        if ($request->hasFile('proof_file')) {
            $proofPath = $request->file('proof_file')->store("independent_study/{$independentStudyReport->department_id}", 'local');
        }

        $independentStudyReport->update([
            'activity_report' => $data['activity_report'],
            'proof_file_path' => $proofPath,
            'status' => 'submitted',
        ]);

        ActivityLogger::log('submit', 'independent_study_report', $independentStudyReport->id);

        return back()->with('success', 'Independent study report submitted.');
    }

    public function review(Request $request, IndependentStudyReport $independentStudyReport): RedirectResponse
    {
        $user = $request->user();
        $this->ensureSameDepartment($user, $independentStudyReport->department_id);
        if (! ($user->isAdmin() || $user->isHead())) {
            abort(403);
        }

        $data = $request->validate([
            'status' => ['required', Rule::in(['approved', 'rejected'])],
            'head_comment' => ['nullable', 'string'],
        ]);

        $independentStudyReport->update($data);
        ActivityLogger::log('review', 'independent_study_report', $independentStudyReport->id, null, $data);

        return back()->with('success', 'Report reviewed.');
    }

    public function downloadFile(Request $request, IndependentStudyReport $independentStudyReport, string $kind): BinaryFileResponse
    {
        $this->ensureSameDepartment($request->user(), $independentStudyReport->department_id);
        $path = $kind === 'assignment' ? $independentStudyReport->assignment_file_path : $independentStudyReport->proof_file_path;
        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return response()->download(Storage::disk('local')->path($path));
    }

    public function exportPdf(Request $request, PdfReportService $pdf): HttpResponse
    {
        $reports = $this->scopeDepartment(IndependentStudyReport::query()->with(['teacher.user', 'department']), $request->user())
            ->when($request->string('group_name')->toString(), fn ($q, $g) => $q->where('group_name', $g))
            ->orderByDesc('study_date')
            ->get();

        return $pdf->renderView('pdf.generic_table', [
            'title' => 'Mustaqil ta\'lim kuni hisoboti',
            'headers' => ['Sana', 'Guruh', 'O\'qituvchi', 'Reja', 'Hisobot', 'Status'],
            'rows' => $reports->map(fn ($r) => [
                $r->study_date->format('Y-m-d'),
                $r->group_name ?? '-',
                $r->teacher?->user?->name ?? '-',
                $r->teacher_plan,
                $r->activity_report ?? '-',
                $r->status,
            ])->all(),
        ], 'mustaqil-talim-hisoboti.pdf');
    }

    public function exportExcel(Request $request, ExcelReportService $excel): StreamedResponse
    {
        $reports = $this->scopeDepartment(IndependentStudyReport::query()->with(['teacher.user']), $request->user())
            ->when($request->string('group_name')->toString(), fn ($q, $g) => $q->where('group_name', $g))
            ->orderByDesc('study_date')
            ->get();

        return $excel->download(
            'Mustaqil talim',
            ['Sana', 'Guruh', 'O\'qituvchi', 'Reja', 'Topshiriqlar', 'Hisobot', 'Status'],
            $reports->map(fn ($r) => [
                $r->study_date->format('Y-m-d'),
                $r->group_name ?? '-',
                $r->teacher?->user?->name ?? '-',
                $r->teacher_plan,
                $r->student_assignments ?? '-',
                $r->activity_report ?? '-',
                $r->status,
            ])->all(),
            'mustaqil-talim-hisoboti.xlsx'
        );
    }
}
