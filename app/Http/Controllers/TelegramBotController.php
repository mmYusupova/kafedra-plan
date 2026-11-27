<?php

namespace App\Http\Controllers;

use App\Services\TelegramBotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TelegramBotController extends Controller
{
    public function webhook(Request $request, TelegramBotService $bot): JsonResponse
    {
        $secret = (string) config('services.telegram.webhook_secret');
        if ($secret !== '' && $request->header('X-Telegram-Bot-Api-Secret-Token') !== $secret) {
            return response()->json(['ok' => false], 403);
        }

        $bot->handleUpdate($request->all());

        return response()->json(['ok' => true]);
    }
}
