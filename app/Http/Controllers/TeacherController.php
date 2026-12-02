<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\Department;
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

class TeacherController extends Controller
{
    use DepartmentScoped;

    public function index(Request $request): Response
    {
        $user = $request->user();

        $query = $this->scopeDepartment(Teacher::query()->with(['user', 'department']), $user);

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('position', 'like', "%{$search}%")
                    ->orWhere('specialization', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            });
        }

        if ($request->filled('status')) {
            $query->where('is_active', $request->string('status')->toString() === 'active');
        }

        if ($position = $request->string('position')->toString()) {
            $query->where('position', $position);
        }

        return Inertia::render('Teachers/Index', [
            'teachers' => $query->latest()->get(),
            'departments' => $user->isAdmin() ? Department::all() : [$user->department],
            'filters' => $request->only(['search', 'status', 'position']),
        ]);
    }

    public function show(Request $request, Teacher $teacher): Response
    {
        $this->ensureSameDepartment($request->user(), $teacher->department_id);

        $teacher->load([
            'user',
            'department',
            'subjects.semester',
            'tasks' => fn ($q) => $q->latest(),
            'annualPlans' => fn ($q) => $q->latest(),
            'independentStudyReports' => fn ($q) => $q->latest(),
            'academicActivities' => fn ($q) => $q->latest(),
        ]);

        return Inertia::render('Teachers/Show', [
            'teacher' => $teacher,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        if (! $user->isStaff()) {
            abort(403);
        }

        PhoneNormalizer::mergeIntoRequest($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['nullable', 'string', 'max:64', 'unique:users,username'],
            'email' => ['nullable', 'email', 'unique:users,email'],
            'phone' => ['required', 'string', 'regex:/^\+\d{9,15}$/', 'unique:users,phone'],
            'department_id' => ['nullable', 'exists:departments,id'],
            'position' => ['required', 'string', 'max:255'],
            'academic_degree' => ['nullable', 'string', 'max:128'],
            'academic_title' => ['nullable', 'string', 'max:128'],
            'specialization' => ['nullable', 'string', 'max:255'],
            'hired_at' => ['nullable', 'date'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        $departmentId = $this->resolveDepartmentId($user, $data['department_id'] ?? null);

        DB::transaction(function () use ($data, $departmentId) {
            $newUser = User::create([
                'name' => $data['name'],
                'username' => PhoneNormalizer::resolveUsername($data['username'] ?? null, $data['phone'], $data['name']),
                'email' => $data['email'] ?? null,
                'phone' => $data['phone'],
                'role' => User::ROLE_TEACHER,
                'department_id' => $departmentId,
                'password' => Hash::make($data['password']),
            ]);

            $teacher = Teacher::create([
                'user_id' => $newUser->id,
                'department_id' => $departmentId,
                'position' => $data['position'],
                'academic_degree' => $data['academic_degree'] ?? null,
                'academic_title' => $data['academic_title'] ?? null,
                'specialization' => $data['specialization'] ?? null,
                'hired_at' => $data['hired_at'] ?? null,
            ]);

            ActivityLogger::log('create', 'teacher', $teacher->id, null, ['name' => $newUser->name], $departmentId);
        });

        return back()->with('success', 'Teacher created.');
    }

    public function update(Request $request, Teacher $teacher): RedirectResponse
    {
        $user = $request->user();
        $this->ensureSameDepartment($user, $teacher->department_id);
        if (! $user->isStaff() && $teacher->user_id !== $user->id) {
            abort(403);
        }

        PhoneNormalizer::mergeIntoRequest($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', Rule::unique('users', 'email')->ignore($teacher->user_id)],
            'phone' => ['nullable', 'string', 'regex:/^\+\d{9,15}$/', Rule::unique('users', 'phone')->ignore($teacher->user_id)],
            'position' => ['required', 'string', 'max:255'],
            'academic_degree' => ['nullable', 'string', 'max:128'],
            'academic_title' => ['nullable', 'string', 'max:128'],
            'specialization' => ['nullable', 'string', 'max:255'],
            'hired_at' => ['nullable', 'date'],
        ]);

        DB::transaction(function () use ($teacher, $data) {
            $teacher->user->update([
                'name' => $data['name'],
                'email' => $data['email'] ?? null,
                'phone' => $data['phone'] ?? null,
            ]);

            $teacher->update([
                'position' => $data['position'],
                'academic_degree' => $data['academic_degree'] ?? null,
                'academic_title' => $data['academic_title'] ?? null,
                'specialization' => $data['specialization'] ?? null,
                'hired_at' => $data['hired_at'] ?? null,
            ]);
        });

        ActivityLogger::log('update', 'teacher', $teacher->id, null, $data, $teacher->department_id);

        return back()->with('success', 'Teacher updated.');
    }

    public function toggleActive(Request $request, Teacher $teacher): RedirectResponse
    {
        $user = $request->user();
        $this->ensureSameDepartment($user, $teacher->department_id);
        if (! $user->isStaff()) {
            abort(403);
        }

        $newState = ! $teacher->is_active;
        $teacher->update(['is_active' => $newState]);
        $teacher->user->update(['is_active' => $newState]);

        ActivityLogger::log('toggle_active', 'teacher', $teacher->id, null, ['is_active' => $newState], $teacher->department_id);

        return back()->with('success', 'Teacher status updated.');
    }
}
