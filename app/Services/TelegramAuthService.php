<?php

namespace App\Services;

use RuntimeException;

class TelegramAuthService
{
    /**
     * Validate Telegram Mini App initData using HMAC-SHA256.
     *
     * @return array{telegram_id: int, username: ?string, first_name: ?string, last_name: ?string, auth_date: int}
     */
    public function verifyInitData(string $initData): array
    {
        $botToken = (string) config('services.telegram.bot_token');
        if ($botToken === '') {
            throw new RuntimeException('Telegram bot token is not configured.');
        }

        parse_str($initData, $params);
        if (empty($params['hash'])) {
            throw new RuntimeException('Missing Telegram initData hash.');
        }

        $receivedHash = (string) $params['hash'];
        unset($params['hash']);
        ksort($params);

        $dataCheckString = collect($params)
            ->map(fn ($value, $key) => "{$key}={$value}")
            ->implode("\n");

        $secretKey = hash_hmac('sha256', $botToken, 'WebAppData', true);
        $calculatedHash = bin2hex(hash_hmac('sha256', $dataCheckString, $secretKey, true));

        if (! hash_equals($calculatedHash, $receivedHash)) {
            throw new RuntimeException('Invalid Telegram initData signature.');
        }

        $authDate = (int) ($params['auth_date'] ?? 0);
        if ($authDate > 0 && (time() - $authDate) > 86400) {
            throw new RuntimeException('Telegram initData expired.');
        }

        $tgUser = json_decode((string) ($params['user'] ?? '{}'), true);
        if (empty($tgUser['id'])) {
            throw new RuntimeException('Telegram user payload missing.');
        }

        return [
            'telegram_id' => (int) $tgUser['id'],
            'username' => $tgUser['username'] ?? null,
            'first_name' => $tgUser['first_name'] ?? null,
            'last_name' => $tgUser['last_name'] ?? null,
            'auth_date' => $authDate,
        ];
    }
}
