<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Teacher extends Model
{
    protected $attributes = ['is_active' => true];

    protected $fillable = [
        'user_id',
        'department_id',
        'position',
        'academic_degree',
        'academic_title',
        'specialization',
        'hired_at',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'hired_at' => 'date',
            'is_active' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function subjects(): HasMany
    {
        return $this->hasMany(Subject::class);
    }

    public function tasks(): BelongsToMany
    {
        return $this->belongsToMany(Task::class, 'task_assignees')->withTimestamps();
    }

    public function annualPlans(): HasMany
    {
        return $this->hasMany(AnnualPlan::class, 'responsible_teacher_id');
    }

    public function independentStudyReports(): HasMany
    {
        return $this->hasMany(IndependentStudyReport::class);
    }

    public function academicActivities(): HasMany
    {
        return $this->hasMany(AcademicActivity::class);
    }
}
