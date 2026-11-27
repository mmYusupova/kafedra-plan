<?php

namespace App\Policies;

use App\Models\Task;
use App\Models\User;

class TaskPolicy
{
    public function view(User $user, Task $task): bool
    {
        if ($user->isAdmin()) {
            return true;
        }
        if ($user->isStudent() || $user->department_id !== $task->department_id) {
            return false;
        }
        if ($user->isStaff()) {
            return true;
        }

        return $task->assignees()->where('teachers.user_id', $user->id)->exists();
    }

    public function create(User $user): bool
    {
        return $user->isAdmin() || $user->isHead();
    }

    public function submit(User $user, Task $task): bool
    {
        if ($user->isStudent() || $user->department_id !== $task->department_id) {
            return false;
        }

        if ($user->isAdmin() || $user->isHead()) {
            return true;
        }

        return $task->assignees()->where('teachers.user_id', $user->id)->exists();
    }

    public function review(User $user, Task $task): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->isHead() && $user->department_id === $task->department_id;
    }
}
