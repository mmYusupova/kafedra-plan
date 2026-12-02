<?php

use App\Http\Controllers\AcademicActivityController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\AnnualPlanController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\DormitoryInspectionController;
use App\Http\Controllers\IndependentStudyController;
use App\Http\Controllers\MeetingController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\SubjectSelectionController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\TeacherController;
use App\Http\Controllers\TelegramBotController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => redirect()->route('login'));

Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
Route::post('/login', [AuthController::class, 'login'])->name('login.submit');
Route::post('/auth/telegram', [AuthController::class, 'telegramAuth'])->name('auth.telegram');
Route::post('/auth/telegram-phone', [AuthController::class, 'telegramPhoneAuth'])->name('auth.telegram-phone');
Route::post('/telegram/webhook', [TelegramBotController::class, 'webhook'])->name('telegram.webhook');
Route::post('/locale', [AuthController::class, 'updateLocale'])->name('locale.update');

Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::post('/auth/link-telegram', [AuthController::class, 'linkTelegram'])->name('auth.link-telegram');

    Route::get('/profile', [ProfileController::class, 'show'])->name('profile.show');
    Route::put('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('/profile/password', [ProfileController::class, 'updatePassword'])->name('profile.password');

    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead'])->name('notifications.read');
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');

    // Student-only isolated portal
    Route::middleware('role:student')->prefix('student')->name('student.')->group(function () {
        Route::get('/subject-selection', [SubjectSelectionController::class, 'studentIndex'])->name('subject-selection.index');
        Route::post('/subject-selection/{choiceGroup}/vote', [SubjectSelectionController::class, 'vote'])->name('subject-selection.vote');
    });

    // Staff & Teachers (never student)
    Route::middleware('role:admin,department_head,secretary,teacher')->group(function () {
        Route::get('/search', [SearchController::class, 'index'])->name('search.index');

        Route::get('/teachers', [TeacherController::class, 'index'])->name('teachers.index');
        Route::get('/teachers/{teacher}', [TeacherController::class, 'show'])->name('teachers.show');
        Route::put('/teachers/{teacher}', [TeacherController::class, 'update'])->name('teachers.update');

        Route::get('/annual-plans', [AnnualPlanController::class, 'index'])->name('annual-plans.index');

        Route::get('/tasks', [TaskController::class, 'index'])->name('tasks.index');
        Route::post('/tasks/{task}/submit', [TaskController::class, 'submit'])->name('tasks.submit');
        Route::get('/task-attachments/{attachment}/download', [TaskController::class, 'downloadAttachment'])->name('tasks.attachments.download');

        Route::get('/ttj', [DormitoryInspectionController::class, 'index'])->name('ttj.index');
        Route::put('/ttj/{dormitoryInspection}', [DormitoryInspectionController::class, 'update'])->name('ttj.update');
        Route::post('/ttj/{dormitoryInspection}/photos', [DormitoryInspectionController::class, 'uploadPhotos'])->name('ttj.photos.upload');
        Route::delete('/ttj/{dormitoryInspection}/photo/{index}', [DormitoryInspectionController::class, 'deletePhoto'])->name('ttj.photo.delete');
        Route::get('/ttj/{dormitoryInspection}/photo/{index}', [DormitoryInspectionController::class, 'photo'])->name('ttj.photo');
        Route::get('/ttj/{dormitoryInspection}/pdf', [DormitoryInspectionController::class, 'pdf'])->name('ttj.pdf');

        Route::get('/independent-study', [IndependentStudyController::class, 'index'])->name('independent-study.index');
        Route::post('/independent-study', [IndependentStudyController::class, 'store'])->name('independent-study.store');
        Route::post('/independent-study/{independentStudyReport}/submit', [IndependentStudyController::class, 'submitReport'])->name('independent-study.submit');
        Route::get('/independent-study/{independentStudyReport}/file/{kind}', [IndependentStudyController::class, 'downloadFile'])->name('independent-study.file');
        Route::get('/independent-study/export/pdf', [IndependentStudyController::class, 'exportPdf'])->name('independent-study.pdf');
        Route::get('/independent-study/export/excel', [IndependentStudyController::class, 'exportExcel'])->name('independent-study.excel');

        Route::get('/academic-activities', [AcademicActivityController::class, 'index'])->name('academic-activities.index');
        Route::post('/academic-activities', [AcademicActivityController::class, 'store'])->name('academic-activities.store');
        Route::get('/academic-activities/{academicActivity}/proof', [AcademicActivityController::class, 'downloadProof'])->name('academic-activities.proof');

        Route::get('/meetings', [MeetingController::class, 'index'])->name('meetings.index');
        Route::get('/meetings/{meeting}/pdf', [MeetingController::class, 'pdf'])->name('meetings.pdf');

        Route::get('/documents', [DocumentController::class, 'index'])->name('documents.index');
        Route::post('/documents', [DocumentController::class, 'store'])->name('documents.store');
        Route::get('/documents/{document}/download', [DocumentController::class, 'download'])->name('documents.download');
        Route::delete('/documents/{document}', [DocumentController::class, 'destroy'])->name('documents.destroy');

        Route::get('/reports', [ReportController::class, 'index'])->name('reports.index');
        Route::get('/reports/{type}/pdf', [ReportController::class, 'exportPdf'])->name('reports.pdf');
        Route::get('/reports/{type}/excel', [ReportController::class, 'exportExcel'])->name('reports.excel');
    });

    // Department Staff (Admin, Head, Secretary)
    Route::middleware('role:admin,department_head,secretary')->group(function () {
        Route::post('/teachers', [TeacherController::class, 'store'])->name('teachers.store');
        Route::post('/teachers/{teacher}/toggle-active', [TeacherController::class, 'toggleActive'])->name('teachers.toggle-active');

        Route::post('/annual-plans', [AnnualPlanController::class, 'store'])->name('annual-plans.store');
        Route::put('/annual-plans/{annualPlan}', [AnnualPlanController::class, 'update'])->name('annual-plans.update');
        Route::delete('/annual-plans/{annualPlan}', [AnnualPlanController::class, 'destroy'])->name('annual-plans.destroy');

        Route::post('/ttj', [DormitoryInspectionController::class, 'store'])->name('ttj.store');

        Route::post('/meetings', [MeetingController::class, 'store'])->name('meetings.store');
        Route::post('/meetings/{meeting}/minutes', [MeetingController::class, 'saveMinutes'])->name('meetings.minutes');
        Route::post('/meetings/{meeting}/decision-task', [MeetingController::class, 'createTaskFromDecision'])->name('meetings.decision-task');

        Route::get('/subject-selection/manage', [SubjectSelectionController::class, 'manageIndex'])->name('subject-selection.manage');
        Route::post('/subject-selection/subjects', [SubjectSelectionController::class, 'storeSubject'])->name('subject-selection.subjects.store');
        Route::post('/subject-selection/choice-groups', [SubjectSelectionController::class, 'storeChoiceGroup'])->name('subject-selection.choice-groups.store');
        Route::post('/subject-selection/students', [SubjectSelectionController::class, 'storeStudent'])->name('subject-selection.students.store');
        Route::post('/subject-selection/students/import', [SubjectSelectionController::class, 'importStudents'])->name('subject-selection.students.import');
        Route::get('/subject-selection/export/excel', [SubjectSelectionController::class, 'exportExcel'])->name('subject-selection.excel');
    });

    // Head & Admin only (Task creation/approval, Independent study approval)
    Route::middleware('role:admin,department_head')->group(function () {
        Route::post('/tasks', [TaskController::class, 'store'])->name('tasks.store');
        Route::post('/tasks/{task}/review', [TaskController::class, 'review'])->name('tasks.review');
        Route::post('/independent-study/{independentStudyReport}/review', [IndependentStudyController::class, 'review'])->name('independent-study.review');
    });

    // Admin only
    Route::middleware('role:admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/', [AdminController::class, 'index'])->name('index');
        Route::post('/departments', [AdminController::class, 'storeDepartment'])->name('departments.store');
        Route::put('/departments/{department}', [AdminController::class, 'updateDepartment'])->name('departments.update');
        Route::post('/users', [AdminController::class, 'storeUser'])->name('users.store');
        Route::put('/users/{user}', [AdminController::class, 'updateUser'])->name('users.update');
        Route::post('/academic-years', [AdminController::class, 'storeAcademicYear'])->name('academic-years.store');
        Route::post('/semesters', [AdminController::class, 'storeSemester'])->name('semesters.store');
    });
});
