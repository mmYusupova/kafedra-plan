<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class TelegramSetWebhookCommand extends Command
{
    protected $signature = 'telegram:set-webhook {url? : Public HTTPS base URL (e.g. https://kafedra.uz)}';

    protected $description = 'Register Telegram Bot webhook and Mini App menu button';

    public function handle(): int
    {
        $token = (string) config('services.telegram.bot_token');
        if ($token === '') {
            $this->error('TELEGRAM_BOT_TOKEN is not set in .env');

            return self::FAILURE;
        }

        $baseUrl = rtrim((string) ($this->argument('url') ?: config('app.url')), '/');
        if (! str_starts_with($baseUrl, 'https://')) {
            $this->error("Telegram requires an HTTPS URL. Got: {$baseUrl}");

            return self::FAILURE;
        }

        $webhookUrl = "{$baseUrl}/telegram/webhook";
        $secret = (string) config('services.telegram.webhook_secret');

        $webhookResp = Http::post("https://api.telegram.org/bot{$token}/setWebhook", array_filter([
            'url' => $webhookUrl,
            'secret_token' => $secret !== '' ? $secret : null,
        ]));

        $menuResp = Http::post("https://api.telegram.org/bot{$token}/setChatMenuButton", [
            'menu_button' => [
                'type' => 'web_app',
                'text' => 'KafedraProfi',
                'web_app' => ['url' => $baseUrl],
            ],
        ]);

        if ($webhookResp->successful() && $menuResp->successful()) {
            $this->info("Webhook set to: {$webhookUrl}");
            $this->info("Mini App Menu Button set to: {$baseUrl}");

            return self::SUCCESS;
        }

        $this->error('Failed: '.$webhookResp->body().' | '.$menuResp->body());

        return self::FAILURE;
    }
}
