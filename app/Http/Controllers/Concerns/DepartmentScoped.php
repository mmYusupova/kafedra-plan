<?php

namespace App\Http\Controllers\Concerns;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

trait DepartmentScoped
{
    protected function scopeDepartment(Builder $query, User $user, string $column = 'department_id'): Builder
    {
        if (! $user->isAdmin()) {
            $query->where($column, $user->department_id);
        }

        return $query;
    }

    protected function resolveDepartmentId(User $user, ?int $requestedDepartmentId): int
    {
        if ($user->isAdmin() && $requestedDepartmentId) {
            return $requestedDepartmentId;
        }

        return (int) $user->department_id;
    }

    protected function ensureSameDepartment(User $user, ?int $departmentId): void
    {
        if (! $user->isAdmin() && $user->department_id !== $departmentId) {
            abort(403, 'Cross-department access denied.');
        }
    }
}
