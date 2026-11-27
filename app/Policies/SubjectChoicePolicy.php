<?php

namespace App\Policies;

use App\Models\SubjectChoiceGroup;
use App\Models\User;

class SubjectChoicePolicy
{
    public function vote(User $user, SubjectChoiceGroup $group): bool
    {
        if (! $user->isStudent() || ! $user->student) {
            return false;
        }

        $student = $user->student;

        return $student->is_active
            && $student->department_id === $group->department_id
            && $student->course === $group->course
            && $student->group_name === $group->group_name;
    }

    public function manage(User $user, ?int $departmentId = null): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->isStaff() && ($departmentId === null || $user->department_id === $departmentId);
    }
}
