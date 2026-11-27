<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DormitoryInspection extends Model
{
    protected $fillable = [
        'department_id',
        'academic_year_id',
        'month_number',
        'teacher_1_id',
        'teacher_2_id',
        'inspection_date',
        'dormitory_name',
        'room_info',
        'dormitory_details',
        'results',
        'problems',
        'proposals',
        'photo_paths',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'month_number' => 'integer',
            'inspection_date' => 'date',
            'photo_paths' => 'array',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function teacher1(): BelongsTo
    {
        return $this->belongsTo(Teacher::class, 'teacher_1_id');
    }

    public function teacher2(): BelongsTo
    {
        return $this->belongsTo(Teacher::class, 'teacher_2_id');
    }
}
