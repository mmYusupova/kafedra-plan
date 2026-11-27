<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('academic_years', function (Blueprint $table) {
            $table->id();
            $table->string('name', 32)->unique();
            $table->date('start_date');
            $table->date('end_date');
            $table->boolean('is_current')->default(false)->index();
            $table->timestamps();
        });

        Schema::create('semesters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->unsignedTinyInteger('number');
            $table->string('name_uz');
            $table->string('name_uz_cyrl');
            $table->string('name_ru');
            $table->date('start_date');
            $table->date('end_date');
            $table->boolean('is_active')->default(false)->index();
            $table->timestamps();
        });

        Schema::create('subjects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained('departments')->cascadeOnDelete();
            $table->foreignId('semester_id')->constrained('semesters')->cascadeOnDelete();
            $table->unsignedTinyInteger('course')->index();
            $table->string('group_name', 64)->index();
            $table->string('name_uz');
            $table->string('name_uz_cyrl');
            $table->string('name_ru');
            $table->text('description')->nullable();
            $table->unsignedTinyInteger('credits')->default(4);
            $table->unsignedSmallInteger('hours')->default(120);
            $table->foreignId('teacher_id')->nullable()->constrained('teachers')->nullOnDelete();
            $table->boolean('is_elective')->default(false)->index();
            $table->timestamps();
        });

        Schema::create('subject_choice_groups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained('departments')->cascadeOnDelete();
            $table->foreignId('semester_id')->constrained('semesters')->cascadeOnDelete();
            $table->unsignedTinyInteger('course')->index();
            $table->string('group_name', 64)->index();
            $table->string('title');
            $table->foreignId('subject_a_id')->constrained('subjects')->cascadeOnDelete();
            $table->foreignId('subject_b_id')->constrained('subjects')->cascadeOnDelete();
            $table->dateTime('starts_at');
            $table->dateTime('ends_at');
            $table->boolean('allow_change')->default(true);
            $table->timestamps();
        });

        Schema::create('subject_selections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('choice_group_id')->constrained('subject_choice_groups')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('selected_subject_id')->constrained('subjects')->cascadeOnDelete();
            $table->dateTime('selected_at');
            $table->timestamps();

            $table->unique(['choice_group_id', 'student_id'], 'uniq_selection_group_student');
        });

        Schema::create('subject_selection_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('selection_id')->constrained('subject_selections')->cascadeOnDelete();
            $table->foreignId('choice_group_id')->constrained('subject_choice_groups')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('old_subject_id')->nullable()->constrained('subjects')->nullOnDelete();
            $table->foreignId('new_subject_id')->constrained('subjects')->cascadeOnDelete();
            $table->foreignId('changed_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamp('changed_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('subject_selection_histories');
        Schema::dropIfExists('subject_selections');
        Schema::dropIfExists('subject_choice_groups');
        Schema::dropIfExists('subjects');
        Schema::dropIfExists('semesters');
        Schema::dropIfExists('academic_years');
    }
};
