<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AppNotification extends Model
{
    protected $table = 'notifications';

    protected $fillable = [
        'user_id',
        'type',
        'title_uz',
        'title_uz_cyrl',
        'title_ru',
        'body_uz',
        'body_uz_cyrl',
        'body_ru',
        'entity_type',
        'entity_id',
        'is_read',
        'read_at',
        'sent_via_telegram',
    ];

    protected function casts(): array
    {
        return [
            'is_read' => 'boolean',
            'read_at' => 'datetime',
            'sent_via_telegram' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
