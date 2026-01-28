<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('form_assign_employee', function (Blueprint $table) {
            $table->id('assign_id');
            $table->unsignedBigInteger('employee_id');
            $table->unsignedBigInteger('form_id');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('form_assign_employee');
    }
};


