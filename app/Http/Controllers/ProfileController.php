<?php

namespace App\Http\Controllers;

use App\Services\ActivityLogger;
use App\Support\PhoneNormalizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function show(Request $request): Response
    {
        $user = $request->user()->load(['department', 'teacher', 'student']);

        return Inertia::render('Profile/Index', [
            'profile' => $user,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();

        PhoneNormalizer::mergeIntoRequest($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'regex:/^\+\d{9,15}$/', Rule::unique('users', 'phone')->ignore($user->id)],
            'preferred_lang' => ['required', Rule::in(['uz', 'ru'])],
            'position' => ['nullable', 'string', 'max:255'],
            'academic_degree' => ['nullable', 'string', 'max:128'],
            'academic_title' => ['nullable', 'string', 'max:128'],
            'specialization' => ['nullable', 'string', 'max:255'],
        ]);

        $user->update([
            'name' => $data['name'],
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'preferred_lang' => $data['preferred_lang'],
        ]);

        $request->session()->put('locale', $data['preferred_lang']);

        if ($user->teacher) {
            $user->teacher->update([
                'position' => $data['position'] ?? $user->teacher->position,
                'academic_degree' => $data['academic_degree'] ?? $user->teacher->academic_degree,
                'academic_title' => $data['academic_title'] ?? $user->teacher->academic_title,
                'specialization' => $data['specialization'] ?? $user->teacher->specialization,
            ]);
        }

        ActivityLogger::log('update_profile', 'user', $user->id);

        return back()->with('success', 'Profile updated.');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $request->user()->update([
            'password' => Hash::make($data['password']),
        ]);

        ActivityLogger::log('update_password', 'user', $request->user()->id);

        return back()->with('success', 'Password updated.');
    }
}
