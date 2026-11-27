<?php

namespace App\Console\Commands;

use App\Models\AppNotification;
use App\Models\DormitoryInspection;
use App\Models\Student;
use App\Models\SubjectChoiceGroup;
use App\Models\Task;
use App\Services\NotificationService;
use Illuminate\Console\Command;

class CheckDeadlinesCommand extends Command
{
    protected $signature = 'kafedra:check-deadlines';

    protected $description = 'Mark overdue tasks/inspections and send upcoming deadline notifications';

    public function handle(NotificationService $notifier): int
    {
        // 1. Overdue tasks
        $overdueTasks = Task::with('assignees.user')
            ->whereIn('status', [Task::STATUS_IN_PROGRESS, Task::STATUS_RETURNED])
            ->where('due_date', '<', now())
            ->get();

        foreach ($overdueTasks as $task) {
            $task->update(['status' => Task::STATUS_OVERDUE]);
            foreach ($task->assignees as $teacher) {
                if ($teacher->user && ! $this->alreadyNotified($teacher->user->id, 'task_overdue', 'task', $task->id)) {
                    $notifier->notify(
                        $teacher->user,
                        'task_overdue',
                        [
                            'uz' => "Vazifa muddati o'tdi",
                            'uz_Cyrl' => 'Вазифа муддати ўтди',
                            'ru' => 'Срок задачи истёк',
                        ],
                        [
                            'uz' => "\"{$task->title}\" vazifasi muddati tugadi.",
                            'uz_Cyrl' => "\"{$task->title}\" вазифаси муддати тугади.",
                            'ru' => "Истёк срок выполнения задачи \"{$task->title}\".",
                        ],
                        'task',
                        $task->id
                    );
                }
            }
        }

        // 2. Tasks approaching deadline (next 24 hours)
        $dueSoonTasks = Task::with('assignees.user')
            ->whereIn('status', [Task::STATUS_IN_PROGRESS, Task::STATUS_RETURNED])
            ->whereBetween('due_date', [now(), now()->addDay()])
            ->get();

        foreach ($dueSoonTasks as $task) {
            foreach ($task->assignees as $teacher) {
                if ($teacher->user && ! $this->alreadyNotified($teacher->user->id, 'task_due_soon', 'task', $task->id)) {
                    $notifier->notify(
                        $teacher->user,
                        'task_due_soon',
                        [
                            'uz' => 'Vazifa muddati yaqinlashmoqda',
                            'uz_Cyrl' => 'Вазифа муддати яқинлашмоқда',
                            'ru' => 'Приближается срок задачи',
                        ],
                        [
                            'uz' => "\"{$task->title}\" vazifasi muddati 24 soat ichida tugaydi.",
                            'uz_Cyrl' => "\"{$task->title}\" вазифаси муддати 24 соат ичида тугайди.",
                            'ru' => "Срок задачи \"{$task->title}\" истекает в течение 24 часов.",
                        ],
                        'task',
                        $task->id
                    );
                }
            }
        }

        // 3. Upcoming TTJ inspections (tomorrow)
        $upcomingTtj = DormitoryInspection::with(['teacher1.user', 'teacher2.user'])
            ->where('status', 'planned')
            ->whereDate('inspection_date', '=', now()->addDay()->toDateString())
            ->get();

        foreach ($upcomingTtj as $inspection) {
            foreach ([$inspection->teacher1?->user, $inspection->teacher2?->user] as $u) {
                if ($u && ! $this->alreadyNotified($u->id, 'ttj_upcoming', 'dormitory_inspection', $inspection->id)) {
                    $notifier->notify(
                        $u,
                        'ttj_upcoming',
                        [
                            'uz' => 'Ertaga TTJ tekshiruvi',
                            'uz_Cyrl' => 'Эртага ТТЖ текшируви',
                            'ru' => 'Завтра проверка общежития',
                        ],
                        [
                            'uz' => "Ertaga {$inspection->dormitory_name} tekshiruvi rejalashtirilgan.",
                            'uz_Cyrl' => "Эртага {$inspection->dormitory_name} текшируви режалаштирилган.",
                            'ru' => "На завтра запланирована проверка {$inspection->dormitory_name}.",
                        ],
                        'dormitory_inspection',
                        $inspection->id
                    );
                }
            }
        }

        // 4. Subject choice pairs closing within 24 hours (notify students who haven't voted yet)
        $closingGroups = SubjectChoiceGroup::whereBetween('ends_at', [now(), now()->addDay()])->get();
        foreach ($closingGroups as $group) {
            $students = Student::with('user')
                ->where('department_id', $group->department_id)
                ->where('course', $group->course)
                ->where('group_name', $group->group_name)
                ->where('is_active', true)
                ->whereDoesntHave('subjectSelections', fn ($q) => $q->where('choice_group_id', $group->id))
                ->get();

            foreach ($students as $student) {
                if ($student->user && ! $this->alreadyNotified($student->user->id, 'subject_selection_closing', 'subject_choice_group', $group->id)) {
                    $notifier->notify(
                        $student->user,
                        'subject_selection_closing',
                        [
                            'uz' => 'Fan tanlash muddati tugamoqda',
                            'uz_Cyrl' => 'Фан танлаш муддати тугамоқда',
                            'ru' => 'Заканчивается срок выбора дисциплин',
                        ],
                        [
                            'uz' => "\"{$group->title}\" bo'yicha fan tanlash tez orada yopiladi.",
                            'uz_Cyrl' => "\"{$group->title}\" бўйича фан танлаш тез орада ёпилади.",
                            'ru' => "Выбор по \"{$group->title}\" скоро закроется.",
                        ],
                        'subject_choice_group',
                        $group->id
                    );
                }
            }
        }

        $this->info('Deadlines checked.');

        return self::SUCCESS;
    }

    private function alreadyNotified(int $userId, string $type, string $entityType, int $entityId): bool
    {
        return AppNotification::where('user_id', $userId)
            ->where('type', $type)
            ->where('entity_type', $entityType)
            ->where('entity_id', $entityId)
            ->exists();
    }
}
