<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\Task;
use App\Models\TaskAttachment;
use App\Models\Teacher;
use App\Services\ActivityLogger;
use App\Services\NotificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class TaskController extends Controller
{
    use DepartmentScoped;

    public function index(Request $request): Response
    {
        $user = $request->user();

        $query = $this->scopeDepartment(
            Task::query()->with(['assignees.user:id,name', 'attachments', 'creator:id,name']),
            $user
        );

        if ($user->isTeacher() && $user->teacher) {
            $teacherId = $user->teacher->id;
            $query->whereHas('assignees', fn ($q) => $q->where('teachers.id', $teacherId));
        }

        if ($status = $request->string('status')->toString()) {
            if ($status === Task::STATUS_OVERDUE) {
                $query->where(function ($q) {
                    $q->where('status', Task::STATUS_OVERDUE)
                        ->orWhere(fn ($sub) => $sub->where('status', '!=', Task::STATUS_COMPLETED)->where('due_date', '<', now()));
                });
            } else {
                $query->where('status', $status);
            }
        }

        if ($search = $request->string('search')->toString()) {
            $query->where(fn ($q) => $q->where('title', 'like', "%{$search}%")->orWhere('description', 'like', "%{$search}%"));
        }

        return Inertia::render('Tasks/Index', [
            'tasks' => $query->latest()->get(),
            'teachers' => $this->scopeDepartment(Teacher::query()->with('user:id,name')->where('is_active', true), $user)->get(),
            'filters' => $request->only(['status', 'search']),
        ]);
    }

    public function store(Request $request, NotificationService $notifier): RedirectResponse
    {
        Gate::authorize('create', Task::class);
        $user = $request->user();

        $data = $request->validate([
            'department_id' => ['nullable', 'exists:departments,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'due_date' => ['required', 'date'],
            'priority' => ['required', Rule::in(['low', 'medium', 'high', 'urgent'])],
            'assignee_ids' => ['required', 'array', 'min:1'],
            'assignee_ids.*' => ['exists:teachers,id'],
            'attachments.*' => ['nullable', 'file', 'max:10240'],
        ]);

        $departmentId = $this->resolveDepartmentId($user, $data['department_id'] ?? null);

        $task = DB::transaction(function () use ($request, $user, $data, $departmentId) {
            $task = Task::create([
                'department_id' => $departmentId,
                'created_by' => $user->id,
                'title' => $data['title'],
                'description' => $data['description'] ?? null,
                'due_date' => $data['due_date'],
                'priority' => $data['priority'],
                'status' => Task::STATUS_IN_PROGRESS,
            ]);

            $task->assignees()->sync($data['assignee_ids']);

            if ($request->hasFile('attachments')) {
                foreach ($request->file('attachments') as $file) {
                    $path = $file->store("tasks/{$task->id}", 'local');
                    TaskAttachment::create([
                        'task_id' => $task->id,
                        'uploaded_by' => $user->id,
                        'kind' => 'brief',
                        'file_name' => $file->getClientOriginalName(),
                        'file_path' => $path,
                        'mime_type' => $file->getMimeType(),
                        'file_size' => $file->getSize(),
                    ]);
                }
            }

            return $task;
        });

        $teachers = Teacher::with('user')->whereIn('id', $data['assignee_ids'])->get();
        foreach ($teachers as $teacher) {
            if ($teacher->user) {
                $notifier->notify(
                    $teacher->user,
                    'task_assigned',
                    [
                        'uz' => 'Yangi vazifa berildi',
                        'uz_Cyrl' => 'Янги вазифа берилди',
                        'ru' => 'Назначена новая задача',
                    ],
                    [
                        'uz' => "Sizga \"{$task->title}\" vazifasi biriktirildi.",
                        'uz_Cyrl' => "Сизга \"{$task->title}\" вазифаси бириктирилди.",
                        'ru' => "Вам назначена задача \"{$task->title}\".",
                    ],
                    'task',
                    $task->id
                );
            }
        }

        ActivityLogger::log('create', 'task', $task->id, null, ['title' => $task->title], $departmentId);

        return back()->with('success', 'Task assigned.');
    }

    public function submit(Request $request, Task $task, NotificationService $notifier): RedirectResponse
    {
        Gate::authorize('submit', $task);
        $user = $request->user();

        $data = $request->validate([
            'submission_note' => ['required', 'string'],
            'evidence.*' => ['nullable', 'file', 'max:10240'],
        ]);

        DB::transaction(function () use ($request, $task, $user, $data) {
            $task->update([
                'submission_note' => $data['submission_note'],
                'status' => Task::STATUS_IN_REVIEW,
            ]);

            if ($request->hasFile('evidence')) {
                foreach ($request->file('evidence') as $file) {
                    $path = $file->store("tasks/{$task->id}", 'local');
                    TaskAttachment::create([
                        'task_id' => $task->id,
                        'uploaded_by' => $user->id,
                        'kind' => 'evidence',
                        'file_name' => $file->getClientOriginalName(),
                        'file_path' => $path,
                        'mime_type' => $file->getMimeType(),
                        'file_size' => $file->getSize(),
                    ]);
                }
            }
        });

        if ($task->creator) {
            $notifier->notify(
                $task->creator,
                'task_submitted',
                [
                    'uz' => 'Vazifa tekshiruvga yuborildi',
                    'uz_Cyrl' => 'Вазифа текширувга юборилди',
                    'ru' => 'Задача отправлена на проверку',
                ],
                [
                    'uz' => "{$user->name} \"{$task->title}\" vazifasi natijasini yubordi.",
                    'uz_Cyrl' => "{$user->name} \"{$task->title}\" вазифаси натижасини юборди.",
                    'ru' => "{$user->name} отправил(а) результат по задаче \"{$task->title}\".",
                ],
                'task',
                $task->id
            );
        }

        ActivityLogger::log('submit', 'task', $task->id, null, ['status' => Task::STATUS_IN_REVIEW], $task->department_id);

        return back()->with('success', 'Task submitted for review.');
    }

    public function review(Request $request, Task $task, NotificationService $notifier): RedirectResponse
    {
        Gate::authorize('review', $task);

        $data = $request->validate([
            'action' => ['required', Rule::in(['approve', 'return'])],
            'review_comment' => ['nullable', 'string'],
        ]);

        $isApprove = $data['action'] === 'approve';
        $newStatus = $isApprove ? Task::STATUS_COMPLETED : Task::STATUS_RETURNED;

        $task->update([
            'status' => $newStatus,
            'review_comment' => $data['review_comment'] ?? null,
            'completed_at' => $isApprove ? now() : null,
        ]);

        foreach ($task->assignees()->with('user')->get() as $teacher) {
            if ($teacher->user) {
                $notifier->notify(
                    $teacher->user,
                    $isApprove ? 'task_approved' : 'task_returned',
                    [
                        'uz' => $isApprove ? 'Vazifa qabul qilindi' : 'Vazifa tuzatishga qaytarildi',
                        'uz_Cyrl' => $isApprove ? 'Вазифа қабул қилинди' : 'Вазифа тузатишга қайтарилди',
                        'ru' => $isApprove ? 'Задача принята' : 'Задача возвращена на доработку',
                    ],
                    [
                        'uz' => "\"{$task->title}\" holati: {$newStatus}.",
                        'uz_Cyrl' => "\"{$task->title}\" ҳолати: {$newStatus}.",
                        'ru' => "Статус задачи \"{$task->title}\": {$newStatus}.",
                    ],
                    'task',
                    $task->id
                );
            }
        }

        ActivityLogger::log('review', 'task', $task->id, null, ['status' => $newStatus], $task->department_id);

        return back()->with('success', 'Task reviewed.');
    }

    public function downloadAttachment(Request $request, TaskAttachment $attachment): BinaryFileResponse
    {
        Gate::authorize('view', $attachment->task);

        $fullPath = Storage::disk('local')->path($attachment->file_path);
        abort_unless(is_file($fullPath), 404);

        return response()->download($fullPath, $attachment->file_name);
    }
}
