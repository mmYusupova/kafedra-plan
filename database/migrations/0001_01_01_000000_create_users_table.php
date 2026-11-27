<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('name_uz');
            $table->string('name_uz_cyrl');
            $table->string('name_ru');
            $table->string('code', 32)->unique();
            $table->string('faculty_name')->nullable();
            $table->unsignedBigInteger('head_user_id')->nullable()->index();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('telegram_id')->nullable()->unique();
            $table->string('username')->nullable()->unique();
            $table->string('name'); // full_name alias used by Laravel auth
            $table->string('email')->nullable()->unique();
            $table->string('phone', 32)->nullable();
            $table->string('role', 32)->default('teacher')->index(); // admin, department_head, secretary, teacher, student
            $table->foreignId('department_id')->nullable()->constrained('departments')->nullOnDelete();
            $table->string('preferred_lang', 12)->default('uz'); // uz, uz_Cyrl, ru
            $table->boolean('is_active')->default(true)->index();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
        Schema::dropIfExists('departments');
    }
};
