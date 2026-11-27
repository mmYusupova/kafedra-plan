<?php

namespace App\Http\Middleware;

use App\Models\AppNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user()?->loadMissing(['department', 'teacher', 'student']);
        $rawLocale = $user?->preferred_lang ?? $request->session()->get('locale', 'uz');
        $locale = in_array($rawLocale, ['uz', 'ru'], true) ? $rawLocale : 'uz';
        App::setLocale($locale);

        return [
            ...parent::share($request),
            'locale' => $locale,
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'username' => $user->username,
                    'phone' => $user->phone,
                    'role' => $user->role,
                    'department_id' => $user->department_id,
                    'preferred_lang' => $user->preferred_lang,
                    'telegram_id' => $user->telegram_id,
                    'department' => $user->department,
                    'teacher' => $user->teacher,
                    'student' => $user->student,
                ] : null,
            ],
            'unreadNotificationsCount' => $user
                ? AppNotification::where('user_id', $user->id)->where('is_read', false)->count()
                : 0,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
