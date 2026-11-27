<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AnnualPlan extends Model
{
    protected $fillable = [
        'department_id',
        'title',
        'responsible_teacher_id',
        'start_date',
        'end_date',
        'work_type',
        'expected_result',
        'status',
        'notes',
        'document_ids',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
            'document_ids' => 'array',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function responsibleTeacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class, 'responsible_teacher_id');
    }
}
