<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('respondents', function (Blueprint $table) {
            $table->id();
            
            // Basic Details
            $table->string('name');
            $table->string('father_name')->nullable();
            $table->string('phone', 15)->index();
            $table->string('email')->nullable();
            $table->enum('gender', ['male', 'female', 'other'])->default('male');
            $table->date('date_of_birth')->nullable();
            $table->integer('age')->nullable();
            $table->text('address')->nullable();
            
            // Caste & Education
            $table->foreignId('caste_category_id')->nullable()->constrained('caste_categories')->nullOnDelete();
            $table->foreignId('caste_id')->nullable()->constrained('castes')->nullOnDelete();
            $table->foreignId('education_id')->nullable()->constrained('educations')->nullOnDelete();
            
            // Location Hierarchy
            $table->foreignId('loksabha_id')->nullable()->constrained('lok_sabhas')->nullOnDelete();
            $table->foreignId('vidhansabha_id')->nullable()->constrained('vidhan_sabhas')->nullOnDelete();
            $table->foreignId('block_id')->nullable()->constrained('blocks')->nullOnDelete();
            $table->foreignId('panchayat_choosing_id')->nullable()->constrained('panchayat_choosings')->nullOnDelete();
            $table->foreignId('panchayat_id')->nullable()->constrained('panchayats')->nullOnDelete();
            $table->foreignId('village_choosing_id')->nullable()->constrained('village_choosings')->nullOnDelete();
            $table->foreignId('village_id')->nullable()->constrained('villages')->nullOnDelete();
            $table->foreignId('booth_id')->nullable()->constrained('booths')->nullOnDelete();
            
            // Survey/Form Data (stored as JSON)
            $table->foreignId('form_id')->nullable()->constrained('forms')->nullOnDelete();
            $table->json('form_responses')->nullable(); // Stores all questions and answers
            
            // Employee who collected this data
            $table->foreignId('employee_id')->nullable()->constrained('employees')->nullOnDelete();
            
            // Status & Metadata
            $table->enum('status', ['pending', 'verified', 'rejected'])->default('pending');
            $table->text('notes')->nullable();
            
            $table->timestamps();
            
            // Indexes for faster queries
            $table->index(['loksabha_id', 'vidhansabha_id']);
            $table->index(['block_id', 'panchayat_id']);
            $table->index(['village_id', 'booth_id']);
            $table->index('employee_id');
            $table->index('status');
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('respondents');
    }
};

