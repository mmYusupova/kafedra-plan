<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Subject extends Model
{
    protected $fillable = [
        'department_id',
        'semester_id',
        'course',
        'group_name',
        'name_uz',
        'name_uz_cyrl',
        'name_ru',
        'description',
        'credits',
        'hours',
        'teacher_id',
        'is_elective',
    ];

    protected function casts(): array
    {
        return [
            'course' => 'integer',
            'credits' => 'integer',
            'hours' => 'integer',
            'is_elective' => 'boolean',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function semester(): BelongsTo
    {
        return $this->belongsTo(Semester::class);
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }
}
