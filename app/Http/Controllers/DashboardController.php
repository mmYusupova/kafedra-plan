<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\ActivityLog;
use App\Models\AnnualPlan;
use App\Models\AppNotification;
use App\Models\DormitoryInspection;
use App\Models\IndependentStudyReport;
use App\Models\Meeting;
use App\Models\Student;
use App\Models\SubjectChoiceGroup;
use App\Models\SubjectSelection;
use App\Models\Task;
use App\Models\Teacher;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    use DepartmentScoped;

    public function index(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user->isStudent()) {
            return redirect()->route('student.subject-selection.index');
        }

        $teachersCount = $this->scopeDepartment(Teacher::query()->where('is_active', true), $user)->count();

        $taskQuery = $this->scopeDepartment(Task::query(), $user);
        if ($user->isTeacher() && $user->teacher) {
            $teacherId = $user->teacher->id;
            $taskQuery->whereHas('assignees', fn ($q) => $q->where('teachers.id', $teacherId));
        }

        $totalTasks = (clone $taskQuery)->count();
        $completedTasks = (clone $taskQuery)->where('status', Task::STATUS_COMPLETED)->count();
        $overdueTasks = (clone $taskQuery)->where(function ($q) {
            $q->where('status', Task::STATUS_OVERDUE)
                ->orWhere(fn ($sub) => $sub->where('status', '!=', Task::STATUS_COMPLETED)->where('due_date', '<', now()));
        })->count();

        $planQuery = $this->scopeDepartment(AnnualPlan::query(), $user);
        $totalPlans = (clone $planQuery)->count();
        $completedPlans = (clone $planQuery)->where('status', 'completed')->count();
        $annualPlanProgress = $totalPlans > 0 ? (int) round(($completedPlans / $totalPlans) * 100) : 0;

        $ttjQuery = $this->scopeDepartment(DormitoryInspection::query(), $user);
        $ttjCompleted = (clone $ttjQuery)->where('status', 'completed')->count();
        $ttjTotal = (clone $ttjQuery)->count();

        $studyQuery = $this->scopeDepartment(IndependentStudyReport::query(), $user);
        $studyApproved = (clone $studyQuery)->where('status', 'approved')->count();
        $studyTotal = (clone $studyQuery)->count();

        $choiceGroupsCount = $this->scopeDepartment(SubjectChoiceGroup::query(), $user)->count();
        $studentsCount = $this->scopeDepartment(Student::query()->where('is_active', true), $user)->count();
        $votedStudentsCount = SubjectSelection::whereIn(
            'choice_group_id',
            $this->scopeDepartment(SubjectChoiceGroup::query(), $user)->pluck('id')
        )->distinct('student_id')->count('student_id');

        $upcomingMeetings = $this->scopeDepartment(Meeting::query(), $user)
            ->where('status', 'scheduled')
            ->where('meeting_datetime', '>=', now())
            ->orderBy('meeting_datetime')
            ->limit(4)
            ->get(['id', 'title', 'meeting_datetime', 'location']);

        $upcomingTtj = $this->scopeDepartment(DormitoryInspection::query(), $user)
            ->with(['teacher1.user:id,name', 'teacher2.user:id,name'])
            ->whereIn('status', ['planned', 'in_progress'])
            ->where('inspection_date', '>=', now()->toDateString())
            ->orderBy('inspection_date')
            ->limit(4)
            ->get();

        $recentActivities = $user->isAdmin()
            ? $this->scopeDepartment(ActivityLog::query(), $user)
                ->with('user:id,name,role')
                ->latest()
                ->limit(8)
                ->get()
            : [];

        $recentNotifications = AppNotification::where('user_id', $user->id)
            ->latest()
            ->limit(6)
            ->get();

        return Inertia::render('Dashboard/Index', [
            'stats' => [
                'teachersCount' => $teachersCount,
                'totalTasks' => $totalTasks,
                'completedTasks' => $completedTasks,
                'overdueTasks' => $overdueTasks,
                'annualPlanProgress' => $annualPlanProgress,
                'totalPlans' => $totalPlans,
                'completedPlans' => $completedPlans,
                'ttjCompleted' => $ttjCompleted,
                'ttjTotal' => $ttjTotal,
                'studyApproved' => $studyApproved,
                'studyTotal' => $studyTotal,
                'studentsCount' => $studentsCount,
                'votedStudentsCount' => $votedStudentsCount,
                'choiceGroupsCount' => $choiceGroupsCount,
            ],
            'upcomingMeetings' => $upcomingMeetings,
            'upcomingTtj' => $upcomingTtj,
            'recentActivities' => $recentActivities,
            'recentNotifications' => $recentNotifications,
        ]);
    }
}
