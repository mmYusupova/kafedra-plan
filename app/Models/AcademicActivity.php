<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AcademicActivity extends Model
{
    public const TYPES = [
        'open_lesson',
        'scientific_article',
        'conference',
        'methodical_work',
        'textbook',
        'student_research',
        'professional_dev',
        'other',
    ];

    protected $fillable = [
        'department_id',
        'teacher_id',
        'activity_date',
        'activity_type',
        'title',
        'summary',
        'proof_file_path',
    ];

    protected function casts(): array
    {
        return ['activity_date' => 'date'];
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
