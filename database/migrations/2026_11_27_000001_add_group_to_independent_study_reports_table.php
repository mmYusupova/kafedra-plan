<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('independent_study_reports', function (Blueprint $table) {
            $table->unsignedTinyInteger('course')->nullable()->after('teacher_id');
            $table->string('group_name', 64)->nullable()->index()->after('course');
        });
    }

    public function down(): void
    {
        Schema::table('independent_study_reports', function (Blueprint $table) {
            $table->dropIndex(['group_name']);
            $table->dropColumn(['course', 'group_name']);
        });
    }
};
