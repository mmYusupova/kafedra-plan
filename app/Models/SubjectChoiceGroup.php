<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SubjectChoiceGroup extends Model
{
    protected $fillable = [
        'department_id',
        'semester_id',
        'course',
        'group_name',
        'title',
        'subject_a_id',
        'subject_b_id',
        'starts_at',
        'ends_at',
        'allow_change',
    ];

    protected function casts(): array
    {
        return [
            'course' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'allow_change' => 'boolean',
        ];
    }

    public function isOpen(): bool
    {
        return now()->between($this->starts_at, $this->ends_at);
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function semester(): BelongsTo
    {
        return $this->belongsTo(Semester::class);
    }

    public function subjectA(): BelongsTo
    {
        return $this->belongsTo(Subject::class, 'subject_a_id');
    }

    public function subjectB(): BelongsTo
    {
        return $this->belongsTo(Subject::class, 'subject_b_id');
    }

    public function selections(): HasMany
    {
        return $this->hasMany(SubjectSelection::class, 'choice_group_id');
    }
}
