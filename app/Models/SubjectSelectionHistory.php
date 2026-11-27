<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SubjectSelectionHistory extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'selection_id',
        'choice_group_id',
        'student_id',
        'old_subject_id',
        'new_subject_id',
        'changed_by_user_id',
        'changed_at',
    ];

    protected function casts(): array
    {
        return ['changed_at' => 'datetime'];
    }

    public function selection(): BelongsTo
    {
        return $this->belongsTo(SubjectSelection::class, 'selection_id');
    }

    public function choiceGroup(): BelongsTo
    {
        return $this->belongsTo(SubjectChoiceGroup::class, 'choice_group_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function oldSubject(): BelongsTo
    {
        return $this->belongsTo(Subject::class, 'old_subject_id');
    }

    public function newSubject(): BelongsTo
    {
        return $this->belongsTo(Subject::class, 'new_subject_id');
    }

    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by_user_id');
    }
}
