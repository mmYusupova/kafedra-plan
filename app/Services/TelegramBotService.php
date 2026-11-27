<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Http;

class TelegramBotService
{
    public function handleUpdate(array $update): void
    {
        $message = $update['message'] ?? null;
        if (! $message || empty($message['chat']['id'])) {
            return;
        }

        $chatId = (int) $message['chat']['id'];
        $text = trim((string) ($message['text'] ?? ''));
        $token = (string) config('services.telegram.bot_token');

        if ($token === '') {
            return;
        }

        if (str_starts_with($text, '/start')) {
            $linked = User::where('telegram_id', $chatId)->first();
            $appUrl = rtrim((string) config('app.url'), '/');

            $greeting = $linked
                ? "Assalomu alaykum, *{$linked->name}*!\nKafedraProfi tizimiga xush kelibsiz."
                : "Assalomu alaykum!\n*KafedraProfi* — Universitet kafedrasini boshqarish tizimiga xush kelibsiz.\n\nTizimga kirish uchun quyidagi tugmani bosing (birinchi kirishda login/parol bilan hisobingiz bog'lanadi).";

            $payload = [
                'chat_id' => $chatId,
                'text' => $greeting,
                'parse_mode' => 'Markdown',
            ];

            if (str_starts_with($appUrl, 'https://')) {
                $payload['reply_markup'] = [
                    'inline_keyboard' => [
                        [
                            [
                                'text' => '📱 KafedraProfi ni ochish',
                                'web_app' => ['url' => $appUrl],
                            ],
                        ],
                    ],
                ];
            }

            Http::withOptions(['force_ip_resolve' => 'v4'])
                ->timeout(15)
                ->post("https://api.telegram.org/bot{$token}/sendMessage", $payload);
        }
    }
}
