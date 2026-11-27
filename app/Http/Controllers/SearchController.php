<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\Document;
use App\Models\DormitoryInspection;
use App\Models\Meeting;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Task;
use App\Models\Teacher;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SearchController extends Controller
{
    use DepartmentScoped;

    public function index(Request $request): Response
    {
        $user = $request->user();
        $q = trim($request->string('q')->toString());

        $results = [
            'teachers' => [],
            'students' => [],
            'tasks' => [],
            'subjects' => [],
            'documents' => [],
            'meetings' => [],
            'inspections' => [],
        ];

        if ($q !== '') {
            $results['teachers'] = $this->scopeDepartment(Teacher::query()->with('user:id,name,email'), $user)
                ->whereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$q}%"))
                ->limit(10)->get();

            if ($user->isStaff()) {
                $results['students'] = $this->scopeDepartment(Student::query()->with('user:id,name'), $user)
                    ->where(fn ($sq) => $sq->where('group_name', 'like', "%{$q}%")
                        ->orWhere('student_code', 'like', "%{$q}%")
                        ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$q}%")))
                    ->limit(10)->get();
            }

            $results['tasks'] = $this->scopeDepartment(Task::query(), $user)
                ->where('title', 'like', "%{$q}%")
                ->limit(10)->get();

            $results['subjects'] = $this->scopeDepartment(Subject::query(), $user)
                ->where(fn ($sq) => $sq->where('name_uz', 'like', "%{$q}%")->orWhere('name_ru', 'like', "%{$q}%"))
                ->limit(10)->get();

            $results['documents'] = $this->scopeDepartment(Document::query(), $user)
                ->where('title', 'like', "%{$q}%")
                ->limit(10)->get();

            $results['meetings'] = $this->scopeDepartment(Meeting::query(), $user)
                ->where('title', 'like', "%{$q}%")
                ->limit(10)->get();

            $results['inspections'] = $this->scopeDepartment(DormitoryInspection::query(), $user)
                ->where('dormitory_name', 'like', "%{$q}%")
                ->limit(10)->get();
        }

        return Inertia::render('Search/Index', [
            'query' => $q,
            'results' => $results,
        ]);
    }
}
