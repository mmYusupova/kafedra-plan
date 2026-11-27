<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\AnnualPlan;
use App\Models\Teacher;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AnnualPlanController extends Controller
{
    use DepartmentScoped;

    public function index(Request $request): Response
    {
        $user = $request->user();

        $query = $this->scopeDepartment(
            AnnualPlan::query()->with(['responsibleTeacher.user:id,name', 'department:id,name_uz']),
            $user
        );

        if ($teacherId = $request->integer('teacher_id')) {
            $query->where('responsible_teacher_id', $teacherId);
        }
        if ($status = $request->string('status')->toString()) {
            $query->where('status', $status);
        }
        if ($dateFrom = $request->string('date_from')->toString()) {
            $query->where('end_date', '>=', $dateFrom);
        }
        if ($dateTo = $request->string('date_to')->toString()) {
            $query->where('start_date', '<=', $dateTo);
        }

        return Inertia::render('AnnualPlans/Index', [
            'plans' => $query->orderBy('start_date')->get(),
            'teachers' => $this->scopeDepartment(Teacher::query()->with('user:id,name')->where('is_active', true), $user)->get(),
            'filters' => $request->only(['teacher_id', 'status', 'date_from', 'date_to']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        if (! $user->isStaff()) {
            abort(403);
        }

        $data = $request->validate([
            'department_id' => ['nullable', 'exists:departments,id'],
            'title' => ['required', 'string', 'max:255'],
            'responsible_teacher_id' => ['required', 'exists:teachers,id'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'work_type' => ['required', 'string', 'max:64'],
            'expected_result' => ['nullable', 'string'],
            'status' => ['required', Rule::in(['planned', 'in_progress', 'completed', 'cancelled'])],
            'notes' => ['nullable', 'string'],
        ]);

        $departmentId = $this->resolveDepartmentId($user, $data['department_id'] ?? null);
        $plan = AnnualPlan::create([...$data, 'department_id' => $departmentId]);

        ActivityLogger::log('create', 'annual_plan', $plan->id, null, ['title' => $plan->title], $departmentId);

        return back()->with('success', 'Annual plan item created.');
    }

    public function update(Request $request, AnnualPlan $annualPlan): RedirectResponse
    {
        $user = $request->user();
        $this->ensureSameDepartment($user, $annualPlan->department_id);
        if (! $user->isStaff()) {
            abort(403);
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'responsible_teacher_id' => ['required', 'exists:teachers,id'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'work_type' => ['required', 'string', 'max:64'],
            'expected_result' => ['nullable', 'string'],
            'status' => ['required', Rule::in(['planned', 'in_progress', 'completed', 'cancelled'])],
            'notes' => ['nullable', 'string'],
        ]);

        $annualPlan->update($data);
        ActivityLogger::log('update', 'annual_plan', $annualPlan->id, null, $data, $annualPlan->department_id);

        return back()->with('success', 'Annual plan updated.');
    }

    public function destroy(Request $request, AnnualPlan $annualPlan): RedirectResponse
    {
        $user = $request->user();
        $this->ensureSameDepartment($user, $annualPlan->department_id);
        if (! $user->isStaff()) {
            abort(403);
        }

        $annualPlan->delete();

        return back()->with('success', 'Annual plan deleted.');
    }
}
