<?php

namespace Database\Seeders;

use App\Models\AcademicActivity;
use App\Models\AcademicYear;
use App\Models\AnnualPlan;
use App\Models\AppNotification;
use App\Models\Department;
use App\Models\DormitoryInspection;
use App\Models\IndependentStudyReport;
use App\Models\Meeting;
use App\Models\MeetingMinute;
use App\Models\Semester;
use App\Models\Student;
use App\Models\Subject;
use App\Models\SubjectChoiceGroup;
use App\Models\Task;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $department = Department::create([
            'name_uz' => 'Dasturiy injiniring kafedrasi',
            'name_uz_cyrl' => 'Дастурий инжиниринг кафедраси',
            'name_ru' => 'Кафедра программной инженерии',
            'code' => 'SE-01',
            'faculty_name' => 'Axborot texnologiyalari fakulteti',
        ]);

        $admin = User::create([
            'name' => 'Tizim Administratori',
            'username' => 'admin',
            'email' => 'admin@kafedraprofi.uz',
            'phone' => '+998901110001',
            'role' => User::ROLE_ADMIN,
            'department_id' => $department->id,
            'preferred_lang' => 'uz',
            'password' => Hash::make('password'),
        ]);

        $headUser = User::create([
            'name' => 'Prof. Alisher Karimov',
            'username' => 'mudir',
            'email' => 'mudir@kafedraprofi.uz',
            'phone' => '+998901110002',
            'role' => User::ROLE_HEAD,
            'department_id' => $department->id,
            'preferred_lang' => 'uz',
            'password' => Hash::make('password'),
        ]);

        $department->update(['head_user_id' => $headUser->id]);

        $secretary = User::create([
            'name' => 'Dilnoza Rahimova',
            'username' => 'kotib',
            'email' => 'kotib@kafedraprofi.uz',
            'phone' => '+998901110003',
            'role' => User::ROLE_SECRETARY,
            'department_id' => $department->id,
            'preferred_lang' => 'uz',
            'password' => Hash::make('password'),
        ]);

        $teacherUser1 = User::create([
            'name' => 'Jamshidbek Tursunov',
            'username' => 'teacher1',
            'email' => 'teacher1@kafedraprofi.uz',
            'phone' => '+998901110004',
            'role' => User::ROLE_TEACHER,
            'department_id' => $department->id,
            'preferred_lang' => 'uz',
            'password' => Hash::make('password'),
        ]);

        $teacherUser2 = User::create([
            'name' => 'Malika Umarova',
            'username' => 'teacher2',
            'email' => 'teacher2@kafedraprofi.uz',
            'phone' => '+998901110005',
            'role' => User::ROLE_TEACHER,
            'department_id' => $department->id,
            'preferred_lang' => 'uz',
            'password' => Hash::make('password'),
        ]);

        $teacher1 = Teacher::create([
            'user_id' => $teacherUser1->id,
            'department_id' => $department->id,
            'position' => 'Katta o\'qituvchi',
            'academic_degree' => 'PhD',
            'academic_title' => 'Dotsent v.b.',
            'specialization' => 'Web va Mobil tizimlar arxitekturasi',
            'hired_at' => '2022-09-01',
        ]);

        $teacher2 = Teacher::create([
            'user_id' => $teacherUser2->id,
            'department_id' => $department->id,
            'position' => 'Dotsent',
            'academic_degree' => 'PhD',
            'academic_title' => 'Dotsent',
            'specialization' => 'Sun\'iy intellekt va ma\'lumotlar bazasi',
            'hired_at' => '2020-09-01',
        ]);

        $studentUser1 = User::create([
            'name' => 'Sardorbek Rustamov',
            'username' => 'student1',
            'email' => 'student1@kafedraprofi.uz',
            'phone' => '+998901110006',
            'role' => User::ROLE_STUDENT,
            'department_id' => $department->id,
            'preferred_lang' => 'uz',
            'password' => Hash::make('password'),
        ]);

        $student1 = Student::create([
            'user_id' => $studentUser1->id,
            'department_id' => $department->id,
            'student_code' => 'SE24-001',
            'course' => 3,
            'group_name' => 'DI-301',
            'enrollment_year' => 2024,
        ]);

        $year = AcademicYear::create([
            'name' => '2026-2027',
            'start_date' => '2026-09-02',
            'end_date' => '2027-06-30',
            'is_current' => true,
        ]);

        $semester = Semester::create([
            'academic_year_id' => $year->id,
            'number' => 1,
            'name_uz' => 'Kuzgi semestr',
            'name_uz_cyrl' => 'Кузги семестр',
            'name_ru' => 'Осенний семестр',
            'start_date' => '2026-09-02',
            'end_date' => '2027-01-25',
            'is_active' => true,
        ]);

        Subject::create([
            'department_id' => $department->id,
            'semester_id' => $semester->id,
            'course' => 3,
            'group_name' => 'DI-301',
            'name_uz' => 'Dasturiy ta\'minot arxitekturasi',
            'name_uz_cyrl' => 'Дастурий таъминот архитектураси',
            'name_ru' => 'Архитектура программного обеспечения',
            'description' => 'Majburiy asosiy fan: mikroservis va monolit arxitekturalar.',
            'credits' => 6,
            'hours' => 180,
            'teacher_id' => $teacher1->id,
            'is_elective' => false,
        ]);

        $elecA = Subject::create([
            'department_id' => $department->id,
            'semester_id' => $semester->id,
            'course' => 3,
            'group_name' => 'DI-301',
            'name_uz' => 'Bulutli texnologiyalar va DevOps',
            'name_uz_cyrl' => 'Булутли технологиялар ва DevOps',
            'name_ru' => 'Облачные технологии и DevOps',
            'description' => 'Linux, Nginx, CI/CD va bulut infratuzilmasi.',
            'credits' => 4,
            'hours' => 120,
            'teacher_id' => $teacher1->id,
            'is_elective' => true,
        ]);

        $elecB = Subject::create([
            'department_id' => $department->id,
            'semester_id' => $semester->id,
            'course' => 3,
            'group_name' => 'DI-301',
            'name_uz' => 'Ma\'lumotlar muhandisligi (Data Engineering)',
            'name_uz_cyrl' => 'Маълумотлар муҳандислиги',
            'name_ru' => 'Инженерия данных',
            'description' => 'ETL jarayonlari, katta hajmli ma\'lumotlar omborlari.',
            'credits' => 4,
            'hours' => 120,
            'teacher_id' => $teacher2->id,
            'is_elective' => true,
        ]);

        SubjectChoiceGroup::create([
            'department_id' => $department->id,
            'semester_id' => $semester->id,
            'course' => 3,
            'group_name' => 'DI-301',
            'title' => '3-kurs DI-301 Tanlov fani #1',
            'subject_a_id' => $elecA->id,
            'subject_b_id' => $elecB->id,
            'starts_at' => now()->subDays(2),
            'ends_at' => now()->addDays(14),
            'allow_change' => true,
        ]);

        AnnualPlan::create([
            'department_id' => $department->id,
            'title' => 'O\'quv-uslubiy majmualarni yangilash',
            'responsible_teacher_id' => $teacher1->id,
            'start_date' => now()->startOfMonth(),
            'end_date' => now()->addDays(20),
            'work_type' => 'methodical',
            'expected_result' => 'Barcha fanlar bo\'yicha sillabuslar tasdiqlanishi',
            'status' => 'in_progress',
        ]);

        $task = Task::create([
            'department_id' => $department->id,
            'created_by' => $headUser->id,
            'title' => '3-kurs fan dasturlarini tekshirish',
            'description' => 'Kuzgi semestr tanlov fanlari annotatsiyalarini tayyorlash va yuklash.',
            'due_date' => now()->addDays(5),
            'priority' => 'high',
            'status' => Task::STATUS_IN_PROGRESS,
        ]);
        $task->assignees()->attach([$teacher1->id, $teacher2->id]);

        DormitoryInspection::create([
            'department_id' => $department->id,
            'academic_year_id' => $year->id,
            'month_number' => (int) now()->format('n'),
            'teacher_1_id' => $teacher1->id,
            'teacher_2_id' => $teacher2->id,
            'inspection_date' => now()->addDays(3)->toDateString(),
            'dormitory_name' => '2-son Talabalar turar joyi',
            'room_info' => '3-qavat, 301-315 xonalar',
            'dormitory_details' => 'Isitish va sanitariya holati rejaviy tekshiruvi',
            'status' => 'planned',
        ]);

        IndependentStudyReport::create([
            'department_id' => $department->id,
            'teacher_id' => $teacher1->id,
            'course' => 3,
            'group_name' => 'DI-301',
            'study_date' => now()->toDateString(),
            'teacher_plan' => 'Talabalar bilan loyiha arxitekturasi bo\'yicha maslahat',
            'student_assignments' => 'ER diagramma va API spetsifikatsiyasini topshirish',
            'status' => 'planned',
        ]);

        AcademicActivity::create([
            'department_id' => $department->id,
            'teacher_id' => $teacher2->id,
            'activity_date' => now()->subDays(3)->toDateString(),
            'activity_type' => 'scientific_article',
            'title' => 'Optimizing Distributed Queries in Academic Systems',
            'summary' => 'Xalqaro ilmiy jurnalda chop etilgan maqola.',
        ]);

        $meeting = Meeting::create([
            'department_id' => $department->id,
            'title' => 'Kafedraning navbatdagi 4-sonli yig\'ilishi',
            'meeting_datetime' => now()->addDays(2)->setTime(14, 0),
            'location' => 'B-bino, 405-xona',
            'agenda' => ['Tanlov fanlari holati', 'TTJ tekshiruvi jadvali', 'Mustaqil ta\'lim kuni tahlili'],
            'participants' => [$headUser->name, $secretary->name, $teacherUser1->name, $teacherUser2->name],
            'status' => 'scheduled',
            'created_by' => $headUser->id,
        ]);

        MeetingMinute::create([
            'meeting_id' => $meeting->id,
            'minutes_text' => 'Yig\'ilish kun tartibidagi masalalar muhokama qilindi.',
            'decisions' => [
                [
                    'id' => 1,
                    'decision' => 'DI-301 guruhi uchun tanlov fanlari jarayonini nazorat qilish',
                    'responsible_teacher_id' => $teacher1->id,
                    'due_date' => now()->addDays(7)->toDateString(),
                    'linked_task_id' => null,
                ],
            ],
        ]);

        AppNotification::create([
            'user_id' => $teacherUser1->id,
            'type' => 'task_assigned',
            'title_uz' => 'Yangi vazifa biriktirildi',
            'title_uz_cyrl' => 'Янги вазифа бириктирилди',
            'title_ru' => 'Назначена новая задача',
            'body_uz' => 'Sizga "3-kurs fan dasturlarini tekshirish" vazifasi berildi.',
            'body_uz_cyrl' => 'Сизга "3-курс фан дастурларини текшириш" вазифаси берилди.',
            'body_ru' => 'Вам назначена задача "Проверка программ 3 курса".',
            'entity_type' => 'task',
            'entity_id' => $task->id,
        ]);
    }
}
