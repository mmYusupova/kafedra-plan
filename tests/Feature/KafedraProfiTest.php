<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Department;
use App\Models\DormitoryInspection;
use App\Models\Meeting;
use App\Models\MeetingMinute;
use App\Models\Semester;
use App\Models\Student;
use App\Models\Subject;
use App\Models\SubjectChoiceGroup;
use App\Models\SubjectSelection;
use App\Models\SubjectSelectionHistory;
use App\Models\Task;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class KafedraProfiTest extends TestCase
{
    use RefreshDatabase;

    private function seedCore(): array
    {
        $deptA = Department::create([
            'name_uz' => 'Dasturiy injiniring',
            'name_uz_cyrl' => 'Дастурий инжиниринг',
            'name_ru' => 'Программная инженерия',
            'code' => 'SE-A',
        ]);

        $deptB = Department::create([
            'name_uz' => 'Kiberxavfsizlik',
            'name_uz_cyrl' => 'Киберхавфсизлик',
            'name_ru' => 'Кибербезопасность',
            'code' => 'CS-B',
        ]);

        $head = User::create([
            'name' => 'Mudir A',
            'username' => 'mudir_a',
            'role' => User::ROLE_HEAD,
            'department_id' => $deptA->id,
            'password' => Hash::make('password'),
        ]);

        $teacherUser1 = User::create([
            'name' => 'Ustoz 1',
            'username' => 'ustoz_1',
            'role' => User::ROLE_TEACHER,
            'department_id' => $deptA->id,
            'telegram_id' => 123456789,
            'password' => Hash::make('password'),
        ]);
        $teacher1 = Teacher::create(['user_id' => $teacherUser1->id, 'department_id' => $deptA->id, 'position' => 'Dotsent']);

        $teacherUser2 = User::create([
            'name' => 'Ustoz 2',
            'username' => 'ustoz_2',
            'role' => User::ROLE_TEACHER,
            'department_id' => $deptA->id,
            'password' => Hash::make('password'),
        ]);
        $teacher2 = Teacher::create(['user_id' => $teacherUser2->id, 'department_id' => $deptA->id, 'position' => 'Assistent']);

        $teacherUserB = User::create([
            'name' => 'Ustoz B',
            'username' => 'ustoz_b',
            'role' => User::ROLE_TEACHER,
            'department_id' => $deptB->id,
            'password' => Hash::make('password'),
        ]);
        $teacherB = Teacher::create(['user_id' => $teacherUserB->id, 'department_id' => $deptB->id, 'position' => 'Dotsent']);

        $studentUser1 = User::create([
            'name' => 'Talaba 1',
            'username' => 'talaba_1',
            'role' => User::ROLE_STUDENT,
            'department_id' => $deptA->id,
            'password' => Hash::make('password'),
        ]);
        $student1 = Student::create([
            'user_id' => $studentUser1->id,
            'department_id' => $deptA->id,
            'student_code' => 'ST-001',
            'course' => 3,
            'group_name' => 'DI-301',
        ]);

        $studentUserOther = User::create([
            'name' => 'Talaba 2',
            'username' => 'talaba_2',
            'role' => User::ROLE_STUDENT,
            'department_id' => $deptA->id,
            'password' => Hash::make('password'),
        ]);
        Student::create([
            'user_id' => $studentUserOther->id,
            'department_id' => $deptA->id,
            'student_code' => 'ST-002',
            'course' => 3,
            'group_name' => 'DI-302',
        ]);

        return compact('deptA', 'deptB', 'head', 'teacherUser1', 'teacher1', 'teacherUser2', 'teacher2', 'teacherB', 'studentUser1', 'student1', 'studentUserOther');
    }

    public function test_student_is_isolated_from_staff_modules(): void
    {
        $ctx = $this->seedCore();

        $this->actingAs($ctx['studentUser1'])->get('/dashboard')->assertRedirect('/student/subject-selection');
        $this->actingAs($ctx['studentUser1'])->get('/teachers')->assertForbidden();
        $this->actingAs($ctx['studentUser1'])->get('/tasks')->assertForbidden();
        $this->actingAs($ctx['studentUser1'])->get('/ttj')->assertForbidden();
        $this->actingAs($ctx['studentUser1'])->get('/subject-selection/manage')->assertForbidden();
        $this->actingAs($ctx['studentUser1'])->get('/admin')->assertForbidden();
        $this->actingAs($ctx['studentUser1'])->get('/student/subject-selection')->assertOk();
    }

    public function test_task_workflow_enforces_roles_and_department_isolation(): void
    {
        $ctx = $this->seedCore();

        // Teacher cannot create task
        $this->actingAs($ctx['teacherUser1'])->post('/tasks', [
            'title' => 'Unauthorized',
            'due_date' => now()->addDays(2)->toDateTimeString(),
            'priority' => 'medium',
            'assignee_ids' => [$ctx['teacher1']->id],
        ])->assertForbidden();

        // Head creates task
        $this->actingAs($ctx['head'])->post('/tasks', [
            'title' => 'Sillabus tayyorlash',
            'due_date' => now()->addDays(2)->toDateTimeString(),
            'priority' => 'high',
            'assignee_ids' => [$ctx['teacher1']->id],
        ])->assertRedirect();

        $task = Task::firstOrFail();
        $this->assertEquals(Task::STATUS_IN_PROGRESS, $task->status);

        // Teacher submits evidence -> in_review
        $this->actingAs($ctx['teacherUser1'])->post("/tasks/{$task->id}/submit", [
            'submission_note' => 'Tayyorlandi',
        ])->assertRedirect();
        $this->assertEquals(Task::STATUS_IN_REVIEW, $task->fresh()->status);

        // Teacher cannot approve own task
        $this->actingAs($ctx['teacherUser1'])->post("/tasks/{$task->id}/review", [
            'action' => 'approve',
        ])->assertForbidden();

        // Head approves -> completed
        $this->actingAs($ctx['head'])->post("/tasks/{$task->id}/review", [
            'action' => 'approve',
            'review_comment' => 'Yaxshi',
        ])->assertRedirect();
        $this->assertEquals(Task::STATUS_COMPLETED, $task->fresh()->status);

        // Head cannot view another department's teacher
        $this->actingAs($ctx['head'])->get("/teachers/{$ctx['teacherB']->id}")->assertForbidden();
    }

    public function test_student_subject_selection_enforces_group_pair_and_history(): void
    {
        $ctx = $this->seedCore();

        $year = AcademicYear::create(['name' => '2026-2027', 'start_date' => '2026-09-01', 'end_date' => '2027-06-30', 'is_current' => true]);
        $sem = Semester::create([
            'academic_year_id' => $year->id,
            'number' => 1,
            'name_uz' => 'Kuzgi',
            'name_uz_cyrl' => 'Кузги',
            'name_ru' => 'Осенний',
            'start_date' => '2026-09-01',
            'end_date' => '2027-01-25',
            'is_active' => true,
        ]);

        $subA = Subject::create([
            'department_id' => $ctx['deptA']->id,
            'semester_id' => $sem->id,
            'course' => 3,
            'group_name' => 'DI-301',
            'name_uz' => 'Cloud',
            'name_uz_cyrl' => 'Cloud',
            'name_ru' => 'Cloud',
            'is_elective' => true,
        ]);
        $subB = Subject::create([
            'department_id' => $ctx['deptA']->id,
            'semester_id' => $sem->id,
            'course' => 3,
            'group_name' => 'DI-301',
            'name_uz' => 'Data',
            'name_uz_cyrl' => 'Data',
            'name_ru' => 'Data',
            'is_elective' => true,
        ]);

        $group = SubjectChoiceGroup::create([
            'department_id' => $ctx['deptA']->id,
            'semester_id' => $sem->id,
            'course' => 3,
            'group_name' => 'DI-301',
            'title' => 'Pair 1',
            'subject_a_id' => $subA->id,
            'subject_b_id' => $subB->id,
            'starts_at' => now()->subHour(),
            'ends_at' => now()->addDay(),
            'allow_change' => true,
        ]);

        // Student from DI-302 cannot vote in DI-301 pair
        $this->actingAs($ctx['studentUserOther'])->post("/student/subject-selection/{$group->id}/vote", [
            'selected_subject_id' => $subA->id,
        ])->assertForbidden();

        // DI-301 student votes for subA then changes to subB
        $this->actingAs($ctx['studentUser1'])->post("/student/subject-selection/{$group->id}/vote", [
            'selected_subject_id' => $subA->id,
        ])->assertRedirect();

        $this->actingAs($ctx['studentUser1'])->post("/student/subject-selection/{$group->id}/vote", [
            'selected_subject_id' => $subB->id,
        ])->assertRedirect();

        $this->assertEquals(1, SubjectSelection::count());
        $this->assertEquals($subB->id, SubjectSelection::first()->selected_subject_id);
        $this->assertEquals(2, SubjectSelectionHistory::count());
    }

    public function test_ttj_two_distinct_teachers_and_meeting_decision_to_task_and_reports(): void
    {
        $ctx = $this->seedCore();
        $year = AcademicYear::create(['name' => '2026-2027', 'start_date' => '2026-09-01', 'end_date' => '2027-06-30', 'is_current' => true]);

        // Same teacher twice must fail
        $this->actingAs($ctx['head'])->post('/ttj', [
            'academic_year_id' => $year->id,
            'month_number' => 11,
            'teacher_1_id' => $ctx['teacher1']->id,
            'teacher_2_id' => $ctx['teacher1']->id,
            'inspection_date' => now()->toDateString(),
            'dormitory_name' => 'TTJ-1',
        ])->assertSessionHasErrors('teacher_2_id');

        // Two distinct teachers succeeds & PDF downloads
        $this->actingAs($ctx['head'])->post('/ttj', [
            'academic_year_id' => $year->id,
            'month_number' => 11,
            'teacher_1_id' => $ctx['teacher1']->id,
            'teacher_2_id' => $ctx['teacher2']->id,
            'inspection_date' => now()->toDateString(),
            'dormitory_name' => 'TTJ-1',
        ])->assertRedirect();

        $inspection = DormitoryInspection::firstOrFail();
        $this->actingAs($ctx['head'])->get("/ttj/{$inspection->id}/pdf")
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');

        // Meeting decision -> task creation
        $meeting = Meeting::create([
            'department_id' => $ctx['deptA']->id,
            'title' => 'Yigilish #1',
            'meeting_datetime' => now(),
            'created_by' => $ctx['head']->id,
        ]);
        MeetingMinute::create([
            'meeting_id' => $meeting->id,
            'minutes_text' => 'Matn',
            'decisions' => [
                ['id' => 1, 'decision' => 'Hisobot tayyorlash', 'responsible_teacher_id' => $ctx['teacher1']->id, 'due_date' => now()->addDays(5)->toDateString(), 'linked_task_id' => null],
            ],
        ]);

        $this->actingAs($ctx['head'])->post("/meetings/{$meeting->id}/decision-task", ['decision_index' => 0])->assertRedirect();
        $this->assertDatabaseHas('tasks', ['source_meeting_id' => $meeting->id, 'title' => 'Hisobot tayyorlash']);

        // Excel & PDF report checks
        $this->actingAs($ctx['head'])->get('/reports/tasks_completion/pdf')->assertOk()->assertHeader('Content-Type', 'application/pdf');
        $this->actingAs($ctx['head'])->get('/reports/tasks_completion/excel')->assertOk();
    }

    public function test_telegram_init_data_hmac_authentication(): void
    {
        $ctx = $this->seedCore();
        config(['services.telegram.bot_token' => 'test_bot_token_123']);

        $userJson = json_encode(['id' => $ctx['teacherUser1']->telegram_id, 'username' => 'ustoz_1', 'first_name' => 'Ustoz']);
        $params = [
            'auth_date' => (string) time(),
            'query_id' => 'AAHdF6IQAAAAAN0XohDhrOrc',
            'user' => $userJson,
        ];
        ksort($params);
        $checkString = collect($params)->map(fn ($v, $k) => "{$k}={$v}")->implode("\n");
        $secretKey = hash_hmac('sha256', 'test_bot_token_123', 'WebAppData', true);
        $params['hash'] = bin2hex(hash_hmac('sha256', $checkString, $secretKey, true));
        $initData = http_build_query($params);

        $this->postJson('/auth/telegram', ['initData' => $initData])
            ->assertOk()
            ->assertJson(['ok' => true]);

        $this->assertAuthenticatedAs($ctx['teacherUser1']);

        // Invalid signature must return 401
        $this->postJson('/auth/telegram', ['initData' => $initData.'tampered'])
            ->assertUnauthorized();
    }

    public function test_telegram_bot_webhook_start_command(): void
    {
        \Illuminate\Support\Facades\Http::fake();
        config([
            'services.telegram.bot_token' => 'test_bot_token_123',
            'services.telegram.webhook_secret' => 'sec_123',
        ]);

        // Wrong secret rejected
        $this->postJson('/telegram/webhook', ['message' => ['chat' => ['id' => 111], 'text' => '/start']])
            ->assertForbidden();

        // Valid secret responds and sends Mini App web_app button
        $this->withHeaders(['X-Telegram-Bot-Api-Secret-Token' => 'sec_123'])
            ->postJson('/telegram/webhook', ['message' => ['chat' => ['id' => 111], 'text' => '/start']])
            ->assertOk()
            ->assertJson(['ok' => true]);

        \Illuminate\Support\Facades\Http::assertSent(fn ($req) => str_contains($req->url(), 'sendMessage')
            && $req['chat_id'] === 111);
    }

    public function test_deadline_check_command_marks_overdue_and_avoids_duplicate_notifications(): void
    {
        $ctx = $this->seedCore();

        $overdue = Task::create([
            'department_id' => $ctx['deptA']->id,
            'created_by' => $ctx['head']->id,
            'title' => 'Kecha tugagan',
            'due_date' => now()->subHours(2),
            'priority' => 'high',
            'status' => Task::STATUS_IN_PROGRESS,
        ]);
        $overdue->assignees()->attach([$ctx['teacher1']->id]);

        $dueSoon = Task::create([
            'department_id' => $ctx['deptA']->id,
            'created_by' => $ctx['head']->id,
            'title' => 'Ertaga tugaydi',
            'due_date' => now()->addHours(12),
            'priority' => 'medium',
            'status' => Task::STATUS_IN_PROGRESS,
        ]);
        $dueSoon->assignees()->attach([$ctx['teacher2']->id]);

        $this->artisan('kafedra:check-deadlines')->assertExitCode(0);
        $this->artisan('kafedra:check-deadlines')->assertExitCode(0);

        $this->assertEquals(Task::STATUS_OVERDUE, $overdue->fresh()->status);
        $this->assertDatabaseCount('notifications', 2);
    }

    public function test_all_admin_and_staff_pages_render_without_errors(): void
    {
        $ctx = $this->seedCore();
        $admin = User::create([
            'name' => 'Admin Test',
            'username' => 'admin_test',
            'role' => User::ROLE_ADMIN,
            'department_id' => $ctx['deptA']->id,
            'password' => Hash::make('password'),
        ]);

        foreach ([
            '/dashboard',
            '/teachers',
            "/teachers/{$ctx['teacher1']->id}",
            '/annual-plans',
            '/tasks',
            '/ttj',
            '/independent-study',
            '/subject-selection/manage',
            '/academic-activities',
            '/meetings',
            '/reports',
            '/documents',
            '/notifications',
            '/search?q=Ustoz',
            '/admin',
        ] as $route) {
            $this->actingAs($admin)->get($route)->assertOk();
        }
    }

    public function test_independent_study_supports_groups_and_only_uz_ru_locales(): void
    {
        $ctx = $this->seedCore();

        // Only uz and ru locales allowed (uz_Cyrl removed)
        $this->actingAs($ctx['teacherUser1'])->post('/locale', ['locale' => 'ru'])->assertRedirect();
        $this->assertEquals('ru', $ctx['teacherUser1']->fresh()->preferred_lang);
        $this->actingAs($ctx['teacherUser1'])->post('/locale', ['locale' => 'uz_Cyrl'])->assertSessionHasErrors('locale');

        // Independent study per group
        $this->actingAs($ctx['teacherUser1'])->post('/independent-study', [
            'course' => 3,
            'group_name' => 'DI-301',
            'study_date' => now()->toDateString(),
            'teacher_plan' => 'DI-301 mustaqil ish rejasi',
        ])->assertRedirect();

        $this->actingAs($ctx['teacherUser1'])->post('/independent-study', [
            'course' => 3,
            'group_name' => 'DI-302',
            'study_date' => now()->toDateString(),
            'teacher_plan' => 'DI-302 mustaqil ish rejasi',
        ])->assertRedirect();

        $this->assertDatabaseHas('independent_study_reports', ['group_name' => 'DI-301', 'course' => 3]);
        $this->assertDatabaseHas('independent_study_reports', ['group_name' => 'DI-302', 'course' => 3]);
        $this->actingAs($ctx['teacherUser1'])->get('/independent-study?group_name=DI-301')->assertOk();
        $this->actingAs($ctx['teacherUser1'])->get('/independent-study/export/pdf?group_name=DI-301')->assertOk();
        $this->actingAs($ctx['teacherUser1'])->get('/independent-study/export/excel?group_name=DI-301')->assertOk();
    }

    public function test_assigned_teacher_can_upload_view_delete_ttj_photos_and_unassigned_teacher_is_forbidden(): void
    {
        \Illuminate\Support\Facades\Storage::fake('local');
        $ctx = $this->seedCore();

        $teacherUser3 = User::create([
            'name' => 'Ustoz 3',
            'username' => 'ustoz_3',
            'role' => User::ROLE_TEACHER,
            'department_id' => $ctx['deptA']->id,
            'password' => Hash::make('password'),
        ]);
        Teacher::create(['user_id' => $teacherUser3->id, 'department_id' => $ctx['deptA']->id, 'position' => 'Assistent']);

        $year = AcademicYear::create(['name' => '2026-2027', 'start_date' => '2026-09-01', 'end_date' => '2027-06-30', 'is_current' => true]);
        $inspection = DormitoryInspection::create([
            'department_id' => $ctx['deptA']->id,
            'academic_year_id' => $year->id,
            'month_number' => 11,
            'teacher_1_id' => $ctx['teacher1']->id,
            'teacher_2_id' => $ctx['teacher2']->id,
            'inspection_date' => now()->toDateString(),
            'dormitory_name' => 'TTJ-2',
            'status' => 'planned',
        ]);

        $photo1 = \Illuminate\Http\UploadedFile::fake()->image('room1.jpg', 400, 300);
        $photo2 = \Illuminate\Http\UploadedFile::fake()->image('room2.png', 400, 300);

        // Unassigned teacher in same department cannot upload photos
        $this->actingAs($teacherUser3)->post("/ttj/{$inspection->id}/photos", [
            'photos' => [$photo1],
        ])->assertForbidden();

        // Assigned teacher uploads photos directly via POST /ttj/{id}/photos
        $this->actingAs($ctx['teacherUser1'])->post("/ttj/{$inspection->id}/photos", [
            'photos' => [$photo1, $photo2],
        ])->assertRedirect();

        $inspection->refresh();
        $this->assertCount(2, $inspection->photo_paths);
        $this->assertEquals('in_progress', $inspection->status);

        // View photo and generate PDF containing embedded photos
        $this->actingAs($ctx['teacherUser1'])->get("/ttj/{$inspection->id}/photo/0")->assertOk();
        $this->actingAs($ctx['teacherUser1'])->get("/ttj/{$inspection->id}/pdf")->assertOk()->assertHeader('Content-Type', 'application/pdf');

        // Assigned teacher updates inspection details + adds 1 more photo via PUT
        $photo3 = \Illuminate\Http\UploadedFile::fake()->image('corridor.jpg', 400, 300);
        $this->actingAs($ctx['teacherUser2'])->put("/ttj/{$inspection->id}", [
            'results' => 'Hammasi yaxshi',
            'problems' => 'Yoq',
            'proposals' => 'Yangi lampalar',
            'status' => 'completed',
            'photos' => [$photo3],
        ])->assertRedirect();
        $this->assertCount(3, $inspection->fresh()->photo_paths);

        // Delete 1 photo
        $this->actingAs($ctx['teacherUser1'])->delete("/ttj/{$inspection->id}/photo/0")->assertRedirect();
        $this->assertCount(2, $inspection->fresh()->photo_paths);
    }

    public function test_all_roles_can_view_and_update_profile_and_password(): void
    {
        $ctx = $this->seedCore();

        // Student and teacher can both open /profile and update info
        $this->actingAs($ctx['studentUser1'])->get('/profile')->assertOk();
        $this->actingAs($ctx['teacherUser1'])->get('/profile')->assertOk();

        $this->actingAs($ctx['teacherUser1'])->put('/profile', [
            'name' => 'Ustoz Yangilangan',
            'email' => 'ustoz1@test.uz',
            'phone' => '+998901234567',
            'preferred_lang' => 'ru',
            'position' => 'Professor',
        ])->assertRedirect();

        $this->assertEquals('Ustoz Yangilangan', $ctx['teacherUser1']->fresh()->name);
        $this->assertEquals('Professor', $ctx['teacher1']->fresh()->position);

        // Password change
        $this->actingAs($ctx['studentUser1'])->put('/profile/password', [
            'current_password' => 'password',
            'password' => 'newpass123',
            'password_confirmation' => 'newpass123',
        ])->assertRedirect();

        $this->assertTrue(Hash::check('newpass123', $ctx['studentUser1']->fresh()->password));
    }

    private function signTelegramPayload(array $params, string $botToken = 'test_bot_token_123'): string
    {
        ksort($params);
        $checkString = collect($params)->map(fn ($v, $k) => "{$k}={$v}")->implode("\n");
        $secretKey = hash_hmac('sha256', $botToken, 'WebAppData', true);
        $params['hash'] = bin2hex(hash_hmac('sha256', $checkString, $secretKey, true));

        return http_build_query($params);
    }

    public function test_phone_and_password_login_normalizes_number_formats(): void
    {
        $ctx = $this->seedCore();

        $user = User::create([
            'name' => 'Phone User',
            'username' => 'phone_user',
            'phone' => '+998901234567',
            'role' => User::ROLE_TEACHER,
            'department_id' => $ctx['deptA']->id,
            'password' => Hash::make('secret123'),
        ]);

        foreach (['901234567', '+998 90 123-45-67', '998901234567'] as $variant) {
            $this->post('/login', [
                'login' => $variant,
                'password' => 'secret123',
            ])->assertRedirect('/dashboard');
            $this->assertAuthenticatedAs($user);
            $this->post('/logout');
            $this->assertGuest();
        }

        $this->post('/login', [
            'login' => '+998901234567',
            'password' => 'wrongpass',
        ])->assertSessionHasErrors('login');
        $this->assertGuest();
    }

    public function test_admin_can_create_user_with_phone_only_without_username(): void
    {
        $ctx = $this->seedCore();
        $admin = User::create([
            'name' => 'Sys Admin',
            'username' => 'sysadmin_test',
            'phone' => '+998909990001',
            'role' => User::ROLE_ADMIN,
            'department_id' => $ctx['deptA']->id,
            'password' => Hash::make('password'),
        ]);

        $this->actingAs($admin)->post('/admin/users', [
            'name' => 'Yangi Ustoz',
            'phone' => '90 555 44 33',
            'role' => User::ROLE_TEACHER,
            'department_id' => $ctx['deptA']->id,
            'preferred_lang' => 'uz',
            'password' => 'pass1234',
        ])->assertRedirect();

        $created = User::where('phone', '+998905554433')->first();
        $this->assertNotNull($created);
        $this->assertNotEmpty($created->username);
        $this->assertDatabaseHas('teachers', ['user_id' => $created->id]);
    }

    public function test_telegram_mini_app_share_phone_links_and_logs_in_without_password(): void
    {
        $ctx = $this->seedCore();
        config(['services.telegram.bot_token' => 'test_bot_token_123']);

        $user = User::create([
            'name' => 'TMA Phone User',
            'username' => 'tma_phone_user',
            'phone' => '+998907778899',
            'telegram_id' => null,
            'role' => User::ROLE_TEACHER,
            'department_id' => $ctx['deptA']->id,
            'password' => Hash::make('password'),
        ]);

        $initData = $this->signTelegramPayload([
            'auth_date' => (string) time(),
            'query_id' => 'AAHdF6IQAAAAAN0XohDhrOrc',
            'user' => json_encode(['id' => 999001, 'first_name' => 'TMA']),
        ]);

        // Mismatched contact.user_id must be rejected
        $foreignContact = $this->signTelegramPayload([
            'auth_date' => (string) time(),
            'contact' => json_encode(['phone_number' => '998907778899', 'user_id' => 999002]),
        ]);
        $this->postJson('/auth/telegram-phone', [
            'initData' => $initData,
            'contactResponse' => $foreignContact,
        ])->assertUnauthorized();
        $this->assertNull($user->fresh()->telegram_id);

        // Unknown phone returns 404
        $unknownContact = $this->signTelegramPayload([
            'auth_date' => (string) time(),
            'contact' => json_encode(['phone_number' => '998900000000', 'user_id' => 999001]),
        ]);
        $this->postJson('/auth/telegram-phone', [
            'initData' => $initData,
            'contactResponse' => $unknownContact,
        ])->assertNotFound();

        // Own verified contact links telegram_id and authenticates session
        $ownContact = $this->signTelegramPayload([
            'auth_date' => (string) time(),
            'contact' => json_encode(['phone_number' => '998907778899', 'user_id' => 999001]),
        ]);
        $this->postJson('/auth/telegram-phone', [
            'initData' => $initData,
            'contactResponse' => $ownContact,
        ])->assertOk()->assertJson(['ok' => true]);

        $this->assertAuthenticatedAs($user);
        $this->assertSame(999001, $user->fresh()->telegram_id);
    }

    public function test_telegram_bot_contact_webhook_links_user_and_rejects_other_users_contact(): void
    {
        $ctx = $this->seedCore();
        \Illuminate\Support\Facades\Http::fake();
        config([
            'services.telegram.bot_token' => 'test_bot_token_123',
            'services.telegram.webhook_secret' => 'sec_123',
        ]);

        $user = User::create([
            'name' => 'Bot Contact User',
            'username' => 'bot_contact_user',
            'phone' => '+998903332211',
            'telegram_id' => null,
            'role' => User::ROLE_STUDENT,
            'department_id' => $ctx['deptA']->id,
            'password' => Hash::make('password'),
        ]);

        // Someone else's shared contact must not link
        $this->withHeaders(['X-Telegram-Bot-Api-Secret-Token' => 'sec_123'])
            ->postJson('/telegram/webhook', [
                'message' => [
                    'chat' => ['id' => 888111],
                    'from' => ['id' => 888111],
                    'contact' => [
                        'phone_number' => '+998903332211',
                        'user_id' => 888222,
                    ],
                ],
            ])->assertOk();
        $this->assertNull($user->fresh()->telegram_id);

        // User's own contact links account
        $this->withHeaders(['X-Telegram-Bot-Api-Secret-Token' => 'sec_123'])
            ->postJson('/telegram/webhook', [
                'message' => [
                    'chat' => ['id' => 888111],
                    'from' => ['id' => 888111],
                    'contact' => [
                        'phone_number' => '998903332211',
                        'user_id' => 888111,
                    ],
                ],
            ])->assertOk();
        $this->assertSame(888111, $user->fresh()->telegram_id);
    }

    public function test_dashboard_recent_activities_are_only_visible_to_admin(): void
    {
        $ctx = $this->seedCore();

        $admin = User::create([
            'name' => 'Sys Admin',
            'username' => 'sysadmin_dash',
            'phone' => '+998909990002',
            'role' => User::ROLE_ADMIN,
            'department_id' => $ctx['deptA']->id,
            'password' => Hash::make('password'),
        ]);

        \App\Services\ActivityLogger::log('telegram_login', 'user', $admin->id, null, null, $ctx['deptA']->id);

        // Admin sees recentActivities
        $this->actingAs($admin)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard/Index')
                ->where('recentActivities', fn ($items) => count($items) > 0)
            );

        // Head (mudir) and teacher (ustoz) must NOT see recentActivities
        foreach ([$ctx['head'], $ctx['teacherUser1']] as $nonAdmin) {
            $this->actingAs($nonAdmin)->get('/dashboard')
                ->assertOk()
                ->assertInertia(fn ($page) => $page
                    ->component('Dashboard/Index')
                    ->where('recentActivities', fn ($items) => count($items) === 0)
                );
        }
    }
}
