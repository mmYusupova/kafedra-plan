<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Department;
use App\Models\Semester;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Support\PhoneNormalizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdminController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Index', [
            'departments' => Department::with('head:id,name')->orderBy('name_uz')->get(),
            'users' => User::with('department:id,name_uz,code')->latest()->get(),
            'academicYears' => AcademicYear::with('semesters')->orderByDesc('start_date')->get(),
        ]);
    }

    public function storeDepartment(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name_uz' => ['required', 'string', 'max:255'],
            'name_uz_cyrl' => ['nullable', 'string', 'max:255'],
            'name_ru' => ['required', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:32', 'unique:departments,code'],
            'faculty_name' => ['nullable', 'string', 'max:255'],
        ]);
        $data['name_uz_cyrl'] = $data['name_uz_cyrl'] ?? $data['name_uz'];

        $dept = Department::create($data);
        ActivityLogger::log('create', 'department', $dept->id, null, $data, $dept->id);

        return back()->with('success', 'Department created.');
    }

    public function updateDepartment(Request $request, Department $department): RedirectResponse
    {
        $data = $request->validate([
            'name_uz' => ['required', 'string', 'max:255'],
            'name_uz_cyrl' => ['required', 'string', 'max:255'],
            'name_ru' => ['required', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:32', Rule::unique('departments', 'code')->ignore($department->id)],
            'faculty_name' => ['nullable', 'string', 'max:255'],
            'head_user_id' => ['nullable', 'exists:users,id'],
            'is_active' => ['boolean'],
        ]);

        $department->update($data);
        ActivityLogger::log('update', 'department', $department->id, null, $data, $department->id);

        return back()->with('success', 'Department updated.');
    }

    public function storeUser(Request $request): RedirectResponse
    {
        PhoneNormalizer::mergeIntoRequest($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['nullable', 'string', 'max:64', 'unique:users,username'],
            'email' => ['nullable', 'email', 'unique:users,email'],
            'phone' => ['required', 'string', 'regex:/^\+\d{9,15}$/', 'unique:users,phone'],
            'telegram_id' => ['nullable', 'integer', 'unique:users,telegram_id'],
            'role' => ['required', Rule::in(User::ROLES)],
            'department_id' => ['required', 'exists:departments,id'],
            'preferred_lang' => ['required', Rule::in(['uz', 'ru'])],
            'password' => ['required', 'string', 'min:6'],
            // Optional profile fields
            'position' => ['nullable', 'string', 'max:255'],
            'student_code' => ['nullable', 'string', 'max:64', 'unique:students,student_code'],
            'course' => ['nullable', 'integer', 'min:1', 'max:6'],
            'group_name' => ['nullable', 'string', 'max:64'],
        ]);

        DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'username' => PhoneNormalizer::resolveUsername($data['username'] ?? null, $data['phone'], $data['name']),
                'email' => $data['email'] ?? null,
                'phone' => $data['phone'],
                'telegram_id' => $data['telegram_id'] ?? null,
                'role' => $data['role'],
                'department_id' => $data['department_id'],
                'preferred_lang' => $data['preferred_lang'],
                'password' => Hash::make($data['password']),
            ]);

            if (in_array($data['role'], [User::ROLE_TEACHER, User::ROLE_HEAD], true)) {
                Teacher::create([
                    'user_id' => $user->id,
                    'department_id' => $data['department_id'],
                    'position' => $data['position'] ?? ($data['role'] === User::ROLE_HEAD ? 'Kafedra mudiri' : 'O\'qituvchi'),
                ]);
            } elseif ($data['role'] === User::ROLE_STUDENT) {
                Student::create([
                    'user_id' => $user->id,
                    'department_id' => $data['department_id'],
                    'student_code' => $data['student_code'] ?? ('ST-'.$user->id),
                    'course' => $data['course'] ?? 1,
                    'group_name' => $data['group_name'] ?? 'G-101',
                ]);
            }

            ActivityLogger::log('create', 'user', $user->id, null, ['role' => $user->role], $user->department_id);
        });

        return back()->with('success', 'User created.');
    }

    public function updateUser(Request $request, User $user): RedirectResponse
    {
        PhoneNormalizer::mergeIntoRequest($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'regex:/^\+\d{9,15}$/', Rule::unique('users', 'phone')->ignore($user->id)],
            'telegram_id' => ['nullable', 'integer', Rule::unique('users', 'telegram_id')->ignore($user->id)],
            'role' => ['required', Rule::in(User::ROLES)],
            'department_id' => ['required', 'exists:departments,id'],
            'is_active' => ['boolean'],
        ]);

        $user->update($data);
        ActivityLogger::log('update', 'user', $user->id, null, $data, $user->department_id);

        return back()->with('success', 'User updated.');
    }

    public function storeAcademicYear(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:32', 'unique:academic_years,name'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'is_current' => ['boolean'],
        ]);

        DB::transaction(function () use ($data) {
            if (! empty($data['is_current'])) {
                AcademicYear::query()->update(['is_current' => false]);
            }
            AcademicYear::create($data);
        });

        return back()->with('success', 'Academic year created.');
    }

    public function storeSemester(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'number' => ['required', 'integer', 'min:1', 'max:2'],
            'name_uz' => ['required', 'string', 'max:255'],
            'name_uz_cyrl' => ['nullable', 'string', 'max:255'],
            'name_ru' => ['required', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'is_active' => ['boolean'],
        ]);
        $data['name_uz_cyrl'] = $data['name_uz_cyrl'] ?? $data['name_uz'];

        DB::transaction(function () use ($data) {
            if (! empty($data['is_active'])) {
                Semester::query()->update(['is_active' => false]);
            }
            Semester::create($data);
        });

        return back()->with('success', 'Semester created.');
    }
}
