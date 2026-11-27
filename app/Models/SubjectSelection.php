<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SubjectSelection extends Model
{
    protected $fillable = [
        'choice_group_id',
        'student_id',
        'selected_subject_id',
        'selected_at',
    ];

    protected function casts(): array
    {
        return ['selected_at' => 'datetime'];
    }

    public function choiceGroup(): BelongsTo
    {
        return $this->belongsTo(SubjectChoiceGroup::class, 'choice_group_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function selectedSubject(): BelongsTo
    {
        return $this->belongsTo(Subject::class, 'selected_subject_id');
    }

    public function histories(): HasMany
    {
        return $this->hasMany(SubjectSelectionHistory::class, 'selection_id');
    }
}
