<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Meeting extends Model
{
    protected $fillable = [
        'department_id',
        'title',
        'meeting_datetime',
        'location',
        'agenda',
        'participants',
        'status',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'meeting_datetime' => 'datetime',
            'agenda' => 'array',
            'participants' => 'array',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function minutes(): HasOne
    {
        return $this->hasOne(MeetingMinute::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class, 'source_meeting_id');
    }
}
