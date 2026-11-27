<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('annual_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained('departments')->cascadeOnDelete();
            $table->string('title');
            $table->foreignId('responsible_teacher_id')->constrained('teachers')->cascadeOnDelete();
            $table->date('start_date')->index();
            $table->date('end_date')->index();
            $table->string('work_type', 64)->index();
            $table->text('expected_result')->nullable();
            $table->string('status', 32)->default('planned')->index(); // planned, in_progress, completed, cancelled
            $table->text('notes')->nullable();
            $table->json('document_ids')->nullable();
            $table->timestamps();
        });

        Schema::create('meetings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained('departments')->cascadeOnDelete();
            $table->string('title');
            $table->dateTime('meeting_datetime')->index();
            $table->string('location')->nullable();
            $table->json('agenda')->nullable();
            $table->json('participants')->nullable();
            $table->string('status', 32)->default('scheduled')->index(); // scheduled, completed, cancelled
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->timestamps();
        });

        Schema::create('meeting_minutes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('meeting_id')->unique()->constrained('meetings')->cascadeOnDelete();
            $table->longText('minutes_text')->nullable();
            $table->json('decisions')->nullable(); // [{id, decision, responsible_teacher_id, due_date, linked_task_id}]
            $table->string('pdf_path')->nullable();
            $table->foreignId('signed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained('departments')->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->dateTime('due_date')->index();
            $table->string('priority', 24)->default('medium')->index(); // low, medium, high, urgent
            $table->string('status', 24)->default('in_progress')->index(); // in_progress, in_review, completed, overdue, returned
            $table->text('submission_note')->nullable();
            $table->text('review_comment')->nullable();
            $table->dateTime('completed_at')->nullable();
            $table->foreignId('source_meeting_id')->nullable()->constrained('meetings')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('task_assignees', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained('tasks')->cascadeOnDelete();
            $table->foreignId('teacher_id')->constrained('teachers')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['task_id', 'teacher_id']);
        });

        Schema::create('task_attachments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained('tasks')->cascadeOnDelete();
            $table->foreignId('uploaded_by')->constrained('users')->cascadeOnDelete();
            $table->string('kind', 24)->default('brief'); // brief, evidence
            $table->string('file_name');
            $table->string('file_path');
            $table->string('mime_type', 128)->nullable();
            $table->unsignedBigInteger('file_size')->default(0);
            $table->timestamps();
        });

        Schema::create('dormitory_inspections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained('departments')->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->unsignedTinyInteger('month_number')->index(); // 1..12
            $table->foreignId('teacher_1_id')->constrained('teachers')->cascadeOnDelete();
            $table->foreignId('teacher_2_id')->constrained('teachers')->cascadeOnDelete();
            $table->date('inspection_date')->index();
            $table->string('dormitory_name');
            $table->string('room_info')->nullable();
            $table->text('dormitory_details')->nullable();
            $table->text('results')->nullable();
            $table->text('problems')->nullable();
            $table->text('proposals')->nullable();
            $table->json('photo_paths')->nullable();
            $table->string('status', 24)->default('planned')->index(); // planned, in_progress, completed, overdue
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dormitory_inspections');
        Schema::dropIfExists('task_attachments');
        Schema::dropIfExists('task_assignees');
        Schema::dropIfExists('tasks');
        Schema::dropIfExists('meeting_minutes');
        Schema::dropIfExists('meetings');
        Schema::dropIfExists('annual_plans');
    }
};
