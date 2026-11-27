<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\Meeting;
use App\Models\MeetingMinute;
use App\Models\Task;
use App\Models\Teacher;
use App\Services\ActivityLogger;
use App\Services\NotificationService;
use App\Services\PdfReportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class MeetingController extends Controller
{
    use DepartmentScoped;

    public function index(Request $request): Response
    {
        $user = $request->user();

        $meetings = $this->scopeDepartment(
            Meeting::query()->with(['minutes', 'creator:id,name', 'tasks']),
            $user
        )->orderByDesc('meeting_datetime')->get();

        return Inertia::render('Meetings/Index', [
            'meetings' => $meetings,
            'teachers' => $this->scopeDepartment(Teacher::query()->with('user:id,name')->where('is_active', true), $user)->get(),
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
            'title' => ['required', 'string', 'max:255'],
            'meeting_datetime' => ['required', 'date'],
            'location' => ['nullable', 'string', 'max:255'],
            'agenda' => ['nullable', 'array'],
            'participants' => ['nullable', 'array'],
        ]);

        $departmentId = $this->resolveDepartmentId($user, $data['department_id'] ?? null);

        $meeting = DB::transaction(function () use ($data, $user, $departmentId) {
            $meeting = Meeting::create([
                'department_id' => $departmentId,
                'title' => $data['title'],
                'meeting_datetime' => $data['meeting_datetime'],
                'location' => $data['location'] ?? null,
                'agenda' => $data['agenda'] ?? [],
                'participants' => $data['participants'] ?? [],
                'status' => 'scheduled',
                'created_by' => $user->id,
            ]);

            MeetingMinute::create([
                'meeting_id' => $meeting->id,
                'minutes_text' => '',
                'decisions' => [],
            ]);

            return $meeting;
        });

        $teachers = Teacher::with('user')->where('department_id', $departmentId)->where('is_active', true)->get();
        foreach ($teachers as $teacher) {
            if ($teacher->user) {
                $notifier->notify(
                    $teacher->user,
                    'meeting_scheduled',
                    [
                        'uz' => 'Kafedra yig\'ilishi belgilandi',
                        'uz_Cyrl' => 'Кафедра йиғилиши белгиланди',
                        'ru' => 'Назначено заседание кафедры',
                    ],
                    [
                        'uz' => "\"{$meeting->title}\" ({$meeting->meeting_datetime->format('Y-m-d H:i')}).",
                        'uz_Cyrl' => "\"{$meeting->title}\" ({$meeting->meeting_datetime->format('Y-m-d H:i')}).",
                        'ru' => "\"{$meeting->title}\" ({$meeting->meeting_datetime->format('Y-m-d H:i')}).",
                    ],
                    'meeting',
                    $meeting->id
                );
            }
        }

        ActivityLogger::log('create', 'meeting', $meeting->id, null, ['title' => $meeting->title], $departmentId);

        return back()->with('success', 'Meeting scheduled.');
    }

    public function saveMinutes(Request $request, Meeting $meeting): RedirectResponse
    {
        $user = $request->user();
        $this->ensureSameDepartment($user, $meeting->department_id);
        if (! $user->isStaff()) {
            abort(403);
        }

        $data = $request->validate([
            'status' => ['required', Rule::in(['scheduled', 'completed', 'cancelled'])],
            'minutes_text' => ['nullable', 'string'],
            'decisions' => ['nullable', 'array'],
            'decisions.*.decision' => ['required', 'string'],
            'decisions.*.responsible_teacher_id' => ['nullable', 'integer', 'exists:teachers,id'],
            'decisions.*.due_date' => ['nullable', 'date'],
        ]);

        $meeting->update(['status' => $data['status']]);

        $minute = $meeting->minutes()->firstOrCreate(['meeting_id' => $meeting->id]);
        $existingDecisions = collect($minute->decisions ?? [])->keyBy('id');

        $normalized = collect($data['decisions'] ?? [])->values()->map(function ($d, $idx) use ($existingDecisions) {
            $id = $d['id'] ?? ($idx + 1);
            $prev = $existingDecisions->get($id);

            return [
                'id' => $id,
                'decision' => $d['decision'],
                'responsible_teacher_id' => $d['responsible_teacher_id'] ?? null,
                'due_date' => $d['due_date'] ?? null,
                'linked_task_id' => $d['linked_task_id'] ?? ($prev['linked_task_id'] ?? null),
            ];
        })->all();

        $minute->update([
            'minutes_text' => $data['minutes_text'] ?? '',
            'decisions' => $normalized,
            'signed_by' => $user->id,
        ]);

        ActivityLogger::log('update_minutes', 'meeting', $meeting->id, null, null, $meeting->department_id);

        return back()->with('success', 'Meeting minutes saved.');
    }

    public function createTaskFromDecision(Request $request, Meeting $meeting, NotificationService $notifier): RedirectResponse
    {
        $user = $request->user();
        $this->ensureSameDepartment($user, $meeting->department_id);
        if (! ($user->isAdmin() || $user->isHead() || $user->isSecretary())) {
            abort(403);
        }

        $data = $request->validate([
            'decision_index' => ['required', 'integer', 'min:0'],
        ]);

        $minute = $meeting->minutes;
        abort_unless($minute, 404);
        $decisions = $minute->decisions ?? [];
        abort_unless(isset($decisions[$data['decision_index']]), 404);

        $item = $decisions[$data['decision_index']];
        if (! empty($item['linked_task_id'])) {
            return back()->with('error', 'Ushbu qaror bo\'yicha vazifa allaqachon yaratilgan.');
        }

        $teacherId = $item['responsible_teacher_id'] ?? null;
        abort_unless($teacherId, 422, 'Mas\'ul o\'qituvchi tanlanmagan.');

        $task = DB::transaction(function () use ($meeting, $user, $item, $teacherId, &$decisions, $data, $minute) {
            $task = Task::create([
                'department_id' => $meeting->department_id,
                'created_by' => $user->id,
                'title' => mb_substr($item['decision'], 0, 120),
                'description' => "Yig'ilish qarori ({$meeting->title}): {$item['decision']}",
                'due_date' => $item['due_date'] ?? now()->addDays(7),
                'priority' => 'high',
                'status' => Task::STATUS_IN_PROGRESS,
                'source_meeting_id' => $meeting->id,
            ]);

            $task->assignees()->attach([$teacherId]);
            $decisions[$data['decision_index']]['linked_task_id'] = $task->id;
            $minute->update(['decisions' => $decisions]);

            return $task;
        });

        $teacher = Teacher::with('user')->find($teacherId);
        if ($teacher?->user) {
            $notifier->notify(
                $teacher->user,
                'task_assigned',
                [
                    'uz' => 'Yig\'ilish qaroridan vazifa berildi',
                    'uz_Cyrl' => 'Йиғилиш қароридан вазифа берилди',
                    'ru' => 'Создана задача из решения заседания',
                ],
                [
                    'uz' => $task->title,
                    'uz_Cyrl' => $task->title,
                    'ru' => $task->title,
                ],
                'task',
                $task->id
            );
        }

        return back()->with('success', 'Task created from meeting decision.');
    }

    public function pdf(Request $request, Meeting $meeting, PdfReportService $pdf): HttpResponse
    {
        $this->ensureSameDepartment($request->user(), $meeting->department_id);
        $meeting->load(['department', 'minutes', 'creator']);

        return $pdf->renderView('pdf.meeting_minutes', [
            'meeting' => $meeting,
            'teachersById' => Teacher::with('user:id,name')->where('department_id', $meeting->department_id)->get()->keyBy('id'),
        ], "bayonnoma-{$meeting->id}.pdf");
    }
}
