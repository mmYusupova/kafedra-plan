<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PhoneNormalizer
{
    public static function normalize(?string $raw): ?string
    {
        if ($raw === null) {
            return null;
        }

        $digits = preg_replace('/\D+/', '', trim($raw)) ?? '';
        if ($digits === '') {
            return null;
        }

        if (strlen($digits) === 9) {
            $digits = '998'.$digits;
        }

        return '+'.$digits;
    }

    public static function looksLikePhone(string $raw): bool
    {
        if (str_contains($raw, '@')) {
            return false;
        }

        $digits = preg_replace('/\D+/', '', $raw) ?? '';

        return strlen($digits) >= 9 && preg_match('/^[\+\d\s\-\(\)]+$/', trim($raw)) === 1;
    }

    /**
     * Normalize a phone field on the incoming request before validation runs.
     */
    public static function mergeIntoRequest(Request $request, string $field = 'phone'): void
    {
        if ($request->has($field)) {
            $request->merge([
                $field => self::normalize($request->input($field)),
            ]);
        }
    }

    /**
     * Return a trimmed preferred username or generate a unique fallback from phone/name.
     */
    public static function resolveUsername(?string $preferred, ?string $phone, string $name): string
    {
        $trimmed = trim((string) $preferred);
        if ($trimmed !== '') {
            return $trimmed;
        }

        $digits = preg_replace('/\D+/', '', (string) $phone) ?? '';
        $base = $digits !== ''
            ? 'u_'.$digits
            : Str::slug($name, '_');

        $base = substr($base !== '' ? $base : 'user', 0, 56);
        $candidate = $base;
        $counter = 1;

        while (User::where('username', $candidate)->exists()) {
            $candidate = $base.'_'.$counter;
            $counter++;
        }

        return $candidate;
    }
}
