<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\AcademicActivity;
use App\Models\Teacher;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AcademicActivityController extends Controller
{
    use DepartmentScoped;

    public function index(Request $request): Response
    {
        $user = $request->user();
        $query = $this->scopeDepartment(AcademicActivity::query()->with('teacher.user:id,name'), $user);

        if ($user->isTeacher() && $user->teacher) {
            $query->where('teacher_id', $user->teacher->id);
        }
        if ($type = $request->string('activity_type')->toString()) {
            $query->where('activity_type', $type);
        }
        if ($teacherId = $request->integer('teacher_id')) {
            $query->where('teacher_id', $teacherId);
        }

        return Inertia::render('AcademicActivities/Index', [
            'activities' => $query->orderByDesc('activity_date')->get(),
            'teachers' => $this->scopeDepartment(Teacher::query()->with('user:id,name')->where('is_active', true), $user)->get(),
            'activityTypes' => AcademicActivity::TYPES,
            'filters' => $request->only(['activity_type', 'teacher_id']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'department_id' => ['nullable', 'exists:departments,id'],
            'teacher_id' => ['nullable', 'exists:teachers,id'],
            'activity_date' => ['required', 'date'],
            'activity_type' => ['required', Rule::in(AcademicActivity::TYPES)],
            'title' => ['required', 'string', 'max:255'],
            'summary' => ['nullable', 'string'],
            'proof_file' => ['nullable', 'file', 'max:10240'],
        ]);

        $departmentId = $this->resolveDepartmentId($user, $data['department_id'] ?? null);
        $teacherId = $user->isTeacher() && $user->teacher
            ? $user->teacher->id
            : (int) ($data['teacher_id'] ?? 0);

        abort_unless($teacherId > 0, 422, 'Teacher is required.');

        $path = $request->hasFile('proof_file')
            ? $request->file('proof_file')->store("academic_activities/{$departmentId}", 'local')
            : null;

        $activity = AcademicActivity::create([
            'department_id' => $departmentId,
            'teacher_id' => $teacherId,
            'activity_date' => $data['activity_date'],
            'activity_type' => $data['activity_type'],
            'title' => $data['title'],
            'summary' => $data['summary'] ?? null,
            'proof_file_path' => $path,
        ]);

        ActivityLogger::log('create', 'academic_activity', $activity->id, null, ['type' => $activity->activity_type], $departmentId);

        return back()->with('success', 'Academic activity recorded.');
    }

    public function downloadProof(Request $request, AcademicActivity $academicActivity): BinaryFileResponse
    {
        $this->ensureSameDepartment($request->user(), $academicActivity->department_id);
        abort_unless($academicActivity->proof_file_path && Storage::disk('local')->exists($academicActivity->proof_file_path), 404);

        return response()->download(Storage::disk('local')->path($academicActivity->proof_file_path));
    }
}
