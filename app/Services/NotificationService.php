<?php

namespace App\Services;

use App\Models\AppNotification;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class NotificationService
{
    /**
     * Create an in-app notification and optionally send it via Telegram Bot.
     *
     * @param array{uz: string, uz_Cyrl: string, ru: string} $titles
     * @param array{uz: string, uz_Cyrl: string, ru: string} $bodies
     */
    public function notify(
        User $user,
        string $type,
        array $titles,
        array $bodies,
        ?string $entityType = null,
        ?int $entityId = null,
    ): AppNotification {
        $notification = AppNotification::create([
            'user_id' => $user->id,
            'type' => $type,
            'title_uz' => $titles['uz'],
            'title_uz_cyrl' => $titles['uz_Cyrl'],
            'title_ru' => $titles['ru'],
            'body_uz' => $bodies['uz'],
            'body_uz_cyrl' => $bodies['uz_Cyrl'],
            'body_ru' => $bodies['ru'],
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'sent_via_telegram' => false,
        ]);

        if ($user->telegram_id && config('services.telegram.bot_token')) {
            $lang = in_array($user->preferred_lang, ['uz', 'uz_Cyrl', 'ru'], true)
                ? $user->preferred_lang
                : 'uz';
            $text = "*{$titles[$lang]}*\n{$bodies[$lang]}";

            try {
                $response = Http::withOptions(['force_ip_resolve' => 'v4'])->timeout(8)->post(
                    'https://api.telegram.org/bot'.config('services.telegram.bot_token').'/sendMessage',
                    [
                        'chat_id' => $user->telegram_id,
                        'text' => $text,
                        'parse_mode' => 'Markdown',
                    ]
                );

                if ($response->successful()) {
                    $notification->update(['sent_via_telegram' => true]);
                }
            } catch (\Throwable $e) {
                Log::warning('Telegram notification failed: '.$e->getMessage());
            }
        }

        return $notification;
    }
}
