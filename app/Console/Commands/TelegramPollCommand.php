<?php

namespace App\Console\Commands;

use App\Services\TelegramBotService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class TelegramPollCommand extends Command
{
    protected $signature = 'telegram:poll';

    protected $description = 'Poll Telegram Bot updates locally for development';

    public function handle(TelegramBotService $bot): int
    {
        $token = (string) config('services.telegram.bot_token');
        if ($token === '') {
            $this->error('TELEGRAM_BOT_TOKEN is missing.');

            return self::FAILURE;
        }

        $httpOptions = ['force_ip_resolve' => 'v4'];

        try {
            Http::withOptions($httpOptions)->timeout(15)->post("https://api.telegram.org/bot{$token}/deleteWebhook");

            $appUrl = rtrim((string) config('app.url'), '/');
            if (str_starts_with($appUrl, 'https://')) {
                Http::withOptions($httpOptions)->timeout(15)->post("https://api.telegram.org/bot{$token}/setChatMenuButton", [
                    'menu_button' => [
                        'type' => 'web_app',
                        'text' => 'KafedraProfi',
                        'web_app' => ['url' => $appUrl],
                    ],
                ]);
                $this->info("Mini App URL: {$appUrl}");
            }
        } catch (\Throwable $e) {
            $this->warn('Startup setup warning: '.$e->getMessage());
        }

        $this->info('Listening for @'.config('services.telegram.bot_username').' updates...');
        $offset = 0;

        while (true) {
            try {
                $resp = Http::withOptions($httpOptions)->timeout(35)->get("https://api.telegram.org/bot{$token}/getUpdates", [
                    'offset' => $offset,
                    'timeout' => 25,
                ]);

                if ($resp->successful()) {
                    foreach ($resp->json('result', []) as $update) {
                        $offset = $update['update_id'] + 1;
                        $bot->handleUpdate($update);
                    }
                }
            } catch (\Throwable $e) {
                $this->warn('Poll error: '.$e->getMessage());
                sleep(2);
            }
        }
    }
}
