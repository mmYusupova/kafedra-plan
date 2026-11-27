<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Student extends Model
{
    protected $attributes = ['is_active' => true];

    protected $fillable = [
        'user_id',
        'department_id',
        'student_code',
        'course',
        'group_name',
        'enrollment_year',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'course' => 'integer',
            'enrollment_year' => 'integer',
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

    public function subjectSelections(): HasMany
    {
        return $this->hasMany(SubjectSelection::class);
    }
}
