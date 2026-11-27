<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IndependentStudyReport extends Model
{
    protected $fillable = [
        'department_id',
        'teacher_id',
        'course',
        'group_name',
        'study_date',
        'teacher_plan',
        'student_assignments',
        'assignment_file_path',
        'activity_report',
        'proof_file_path',
        'status',
        'head_comment',
    ];

    protected function casts(): array
    {
        return [
            'course' => 'integer',
            'study_date' => 'date',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }
}
