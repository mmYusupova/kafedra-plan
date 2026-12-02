<?php

namespace App\Services;

use App\Models\User;
use App\Support\PhoneNormalizer;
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
        $fromId = (int) ($message['from']['id'] ?? $chatId);
        $text = trim((string) ($message['text'] ?? ''));
        $token = (string) config('services.telegram.bot_token');

        if ($token === '') {
            return;
        }

        if (! empty($message['contact'])) {
            $this->handleSharedContact($message['contact'], $chatId, $fromId, $token);

            return;
        }

        if (str_starts_with($text, '/start')) {
            $linked = User::where('telegram_id', $fromId)->first();
            $appUrl = rtrim((string) config('app.url'), '/');

            $greeting = $linked
                ? "Assalomu alaykum, *{$linked->name}*!\nKafedraProfi tizimiga xush kelibsiz."
                : "Assalomu alaykum!\n*KafedraProfi* — Universitet kafedrasini boshqarish tizimiga xush kelibsiz.\n\nIlovani oching va telefon raqamingizni ulashing (parol talab qilinmaydi).";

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

            $this->sendMessage($token, $payload);
        }
    }

    private function handleSharedContact(array $contact, int $chatId, int $fromId, string $token): void
    {
        if ((int) ($contact['user_id'] ?? 0) !== $fromId) {
            $this->sendMessage($token, [
                'chat_id' => $chatId,
                'text' => 'Iltimos, faqat o\'zingizning shaxsiy telefon raqamingizni ulashing.',
            ]);

            return;
        }

        $phone = PhoneNormalizer::normalize((string) ($contact['phone_number'] ?? ''));
        $user = $phone ? User::where('phone', $phone)->where('is_active', true)->first() : null;

        if (! $user) {
            $this->sendMessage($token, [
                'chat_id' => $chatId,
                'text' => 'Ushbu telefon raqami tizimda topilmadi. Administratorga murojaat qiling.',
            ]);

            return;
        }

        $alreadyUsed = User::where('telegram_id', $fromId)->where('id', '!=', $user->id)->exists();
        if ($alreadyUsed) {
            $this->sendMessage($token, [
                'chat_id' => $chatId,
                'text' => 'Bu Telegram akkaunti boshqa foydalanuvchiga bog\'langan.',
            ]);

            return;
        }

        $user->update(['telegram_id' => $fromId]);
        $appUrl = rtrim((string) config('app.url'), '/');

        $payload = [
            'chat_id' => $chatId,
            'text' => "Telefon raqamingiz tasdiqlandi, *{$user->name}*! Endi ilovaga parolsiz kirishingiz mumkin.",
            'parse_mode' => 'Markdown',
        ];

        if (str_starts_with($appUrl, 'https://')) {
            $payload['reply_markup'] = [
                'inline_keyboard' => [
                    [['text' => '📱 KafedraProfi ni ochish', 'web_app' => ['url' => $appUrl]]],
                ],
            ];
        }

        $this->sendMessage($token, $payload);
    }

    private function sendMessage(string $token, array $payload): void
    {
        Http::withOptions(['force_ip_resolve' => 'v4'])
            ->timeout(15)
            ->post("https://api.telegram.org/bot{$token}/sendMessage", $payload);
    }
}
