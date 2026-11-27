<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\AcademicActivity;
use App\Models\AnnualPlan;
use App\Models\Department;
use App\Models\DormitoryInspection;
use App\Models\IndependentStudyReport;
use App\Models\Meeting;
use App\Models\SubjectSelection;
use App\Models\Task;
use App\Models\Teacher;
use App\Services\ExcelReportService;
use App\Services\PdfReportService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    use DepartmentScoped;

    public const TYPES = [
        'teachers_activity',
        'tasks_completion',
        'annual_plan',
        'dormitory_inspections',
        'independent_study',
        'subject_selections',
        'academic_activities',
        'meeting_decisions',
    ];

    public function index(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('Reports/Index', [
            'reportTypes' => self::TYPES,
            'departments' => $user->isAdmin() ? Department::all() : [$user->department],
            'teachers' => $this->scopeDepartment(Teacher::query()->with('user:id,name'), $user)->get(),
        ]);
    }

    public function exportPdf(Request $request, string $type, PdfReportService $pdf): HttpResponse
    {
        $dataset = $this->buildDataset($request, $type);

        return $pdf->renderView('pdf.generic_table', [
            'title' => $dataset['title'],
            'headers' => $dataset['headers'],
            'rows' => $dataset['rows'],
        ], "{$type}-report.pdf");
    }

    public function exportExcel(Request $request, string $type, ExcelReportService $excel): StreamedResponse
    {
        $dataset = $this->buildDataset($request, $type);

        return $excel->download($dataset['title'], $dataset['headers'], $dataset['rows'], "{$type}-report.xlsx");
    }

    /**
     * Build unified report dataset from real database records with shared filters.
     *
     * @return array{title: string, headers: string[], rows: array<int, array<int, mixed>>}
     */
    private function buildDataset(Request $request, string $type): array
    {
        abort_unless(in_array($type, self::TYPES, true), 404);
        $user = $request->user();
        $deptId = $user->isAdmin() ? $request->integer('department_id') : $user->department_id;
        $teacherId = $request->integer('teacher_id');
        $status = $request->string('status')->toString();
        $from = $request->string('date_from')->toString();
        $to = $request->string('date_to')->toString();

        return match ($type) {
            'teachers_activity' => [
                'title' => 'O\'qituvchilar faoliyati hisoboti',
                'headers' => ['F.I.Sh.', 'Lavozimi', 'Ilmiy daraja', 'Vazifalar', 'Ilmiy ishlar', 'Holati'],
                'rows' => Teacher::with(['user', 'tasks', 'academicActivities'])
                    ->when($deptId, fn ($q) => $q->where('department_id', $deptId))
                    ->when($teacherId, fn ($q) => $q->where('id', $teacherId))
                    ->get()
                    ->map(fn ($t) => [
                        $t->user?->name ?? '-',
                        $t->position,
                        $t->academic_degree ?? '-',
                        $t->tasks->count(),
                        $t->academicActivities->count(),
                        $t->is_active ? 'Faol' : 'Faol emas',
                    ])->all(),
            ],
            'tasks_completion' => [
                'title' => 'Vazifalar bajarilishi hisoboti',
                'headers' => ['Vazifa', 'Ijrochilar', 'Muhimlik', 'Muddat', 'Status'],
                'rows' => Task::with(['assignees.user'])
                    ->when($deptId, fn ($q) => $q->where('department_id', $deptId))
                    ->when($status, fn ($q) => $q->where('status', $status))
                    ->when($from, fn ($q) => $q->whereDate('due_date', '>=', $from))
                    ->when($to, fn ($q) => $q->whereDate('due_date', '<=', $to))
                    ->when($teacherId, fn ($q) => $q->whereHas('assignees', fn ($aq) => $aq->where('teachers.id', $teacherId)))
                    ->get()
                    ->map(fn ($t) => [
                        $t->title,
                        $t->assignees->map(fn ($a) => $a->user?->name)->filter()->implode(', '),
                        $t->priority,
                        $t->due_date->format('Y-m-d'),
                        $t->status,
                    ])->all(),
            ],
            'annual_plan' => [
                'title' => 'Yillik reja ijrosi hisoboti',
                'headers' => ['Ish nomi', 'Mas\'ul', 'Turi', 'Boshlanish', 'Tugash', 'Status'],
                'rows' => AnnualPlan::with('responsibleTeacher.user')
                    ->when($deptId, fn ($q) => $q->where('department_id', $deptId))
                    ->when($teacherId, fn ($q) => $q->where('responsible_teacher_id', $teacherId))
                    ->when($status, fn ($q) => $q->where('status', $status))
                    ->get()
                    ->map(fn ($p) => [
                        $p->title,
                        $p->responsibleTeacher?->user?->name ?? '-',
                        $p->work_type,
                        $p->start_date->format('Y-m-d'),
                        $p->end_date->format('Y-m-d'),
                        $p->status,
                    ])->all(),
            ],
            'dormitory_inspections' => [
                'title' => 'TTJ tekshiruvlari hisoboti',
                'headers' => ['Oy', 'Sana', 'TTJ', '1-Ustoz', '2-Ustoz', 'Status'],
                'rows' => DormitoryInspection::with(['teacher1.user', 'teacher2.user'])
                    ->when($deptId, fn ($q) => $q->where('department_id', $deptId))
                    ->when($status, fn ($q) => $q->where('status', $status))
                    ->get()
                    ->map(fn ($i) => [
                        $i->month_number,
                        $i->inspection_date->format('Y-m-d'),
                        $i->dormitory_name,
                        $i->teacher1?->user?->name ?? '-',
                        $i->teacher2?->user?->name ?? '-',
                        $i->status,
                    ])->all(),
            ],
            'independent_study' => [
                'title' => 'Mustaqil ta\'lim kuni hisoboti',
                'headers' => ['Sana', 'Guruh', 'O\'qituvchi', 'Reja', 'Status'],
                'rows' => IndependentStudyReport::with('teacher.user')
                    ->when($deptId, fn ($q) => $q->where('department_id', $deptId))
                    ->when($teacherId, fn ($q) => $q->where('teacher_id', $teacherId))
                    ->when($status, fn ($q) => $q->where('status', $status))
                    ->get()
                    ->map(fn ($r) => [
                        $r->study_date->format('Y-m-d'),
                        $r->group_name ?? '-',
                        $r->teacher?->user?->name ?? '-',
                        $r->teacher_plan,
                        $r->status,
                    ])->all(),
            ],
            'subject_selections' => [
                'title' => 'Talabalarning fan tanlovi hisoboti',
                'headers' => ['Talaba', 'Kod', 'Guruh', 'Juftlik', 'Tanlangan fan', 'Vaqt'],
                'rows' => SubjectSelection::with(['student.user', 'choiceGroup', 'selectedSubject'])
                    ->when($deptId, fn ($q) => $q->whereHas('choiceGroup', fn ($cg) => $cg->where('department_id', $deptId)))
                    ->get()
                    ->map(fn ($s) => [
                        $s->student?->user?->name ?? '-',
                        $s->student?->student_code ?? '-',
                        $s->student?->group_name ?? '-',
                        $s->choiceGroup?->title ?? '-',
                        $s->selectedSubject?->name_uz ?? '-',
                        $s->selected_at?->format('Y-m-d H:i') ?? '-',
                    ])->all(),
            ],
            'academic_activities' => [
                'title' => 'Ilmiy va metodik faoliyat hisoboti',
                'headers' => ['Sana', 'O\'qituvchi', 'Turi', 'Sarlavha'],
                'rows' => AcademicActivity::with('teacher.user')
                    ->when($deptId, fn ($q) => $q->where('department_id', $deptId))
                    ->when($teacherId, fn ($q) => $q->where('teacher_id', $teacherId))
                    ->get()
                    ->map(fn ($a) => [
                        $a->activity_date->format('Y-m-d'),
                        $a->teacher?->user?->name ?? '-',
                        $a->activity_type,
                        $a->title,
                    ])->all(),
            ],
            'meeting_decisions' => [
                'title' => 'Yig\'ilish qarorlarining ijrosi hisoboti',
                'headers' => ['Yig\'ilish', 'Sana', 'Qarorlar soni', 'Bog\'langan vazifalar'],
                'rows' => Meeting::with(['minutes', 'tasks'])
                    ->when($deptId, fn ($q) => $q->where('department_id', $deptId))
                    ->get()
                    ->map(fn ($m) => [
                        $m->title,
                        $m->meeting_datetime->format('Y-m-d H:i'),
                        count($m->minutes?->decisions ?? []),
                        $m->tasks->count(),
                    ])->all(),
            ],
        };
    }
}
