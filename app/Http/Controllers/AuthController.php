<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\TelegramAuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    public function showLogin(): Response|RedirectResponse
    {
        if (Auth::check()) {
            return redirect()->intended($this->homeRouteFor(Auth::user()));
        }

        return Inertia::render('Auth/Login', [
            'telegramBotUsername' => config('services.telegram.bot_username'),
        ]);
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'login' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $field = filter_var($credentials['login'], FILTER_VALIDATE_EMAIL) ? 'email' : 'username';

        if (! Auth::attempt([$field => $credentials['login'], 'password' => $credentials['password'], 'is_active' => true], true)) {
            return back()->withErrors([
                'login' => __('Login yoki parol noto\'g\'ri.'),
            ]);
        }

        $request->session()->regenerate();
        ActivityLogger::log('login', 'user', Auth::id());

        return redirect()->intended($this->homeRouteFor(Auth::user()));
    }

    public function telegramAuth(Request $request, TelegramAuthService $telegramAuth): JsonResponse
    {
        $data = $request->validate([
            'initData' => ['required', 'string'],
        ]);

        try {
            $tgPayload = $telegramAuth->verifyInitData($data['initData']);
        } catch (\Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 401);
        }

        $user = User::where('telegram_id', $tgPayload['telegram_id'])
            ->where('is_active', true)
            ->first();

        if (! $user) {
            return response()->json([
                'message' => 'Telegram account is not linked to any active user.',
                'unlinked' => true,
                'telegram_id' => $tgPayload['telegram_id'],
            ], 404);
        }

        Auth::login($user, true);
        $request->session()->regenerate();
        ActivityLogger::log('telegram_login', 'user', $user->id);

        return response()->json([
            'ok' => true,
            'redirect' => $this->homeRouteFor($user),
        ]);
    }

    public function linkTelegram(Request $request, TelegramAuthService $telegramAuth): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate(['initData' => ['required', 'string']]);

        try {
            $tgPayload = $telegramAuth->verifyInitData($data['initData']);
        } catch (\Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 401);
        }

        $existing = User::where('telegram_id', $tgPayload['telegram_id'])
            ->where('id', '!=', $user->id)
            ->exists();

        if ($existing) {
            return response()->json(['message' => 'This Telegram account is already linked to another user.'], 422);
        }

        $user->update(['telegram_id' => $tgPayload['telegram_id']]);
        ActivityLogger::log('link_telegram', 'user', $user->id, null, ['telegram_id' => $tgPayload['telegram_id']]);

        return response()->json(['ok' => true]);
    }

    public function updateLocale(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'locale' => ['required', Rule::in(['uz', 'ru'])],
        ]);

        $request->session()->put('locale', $validated['locale']);
        if ($request->user()) {
            $request->user()->update(['preferred_lang' => $validated['locale']]);
        }

        return back();
    }

    public function logout(Request $request): RedirectResponse
    {
        ActivityLogger::log('logout', 'user', Auth::id());
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }

    private function homeRouteFor(User $user): string
    {
        return $user->isStudent()
            ? route('student.subject-selection.index')
            : route('dashboard');
    }
}
