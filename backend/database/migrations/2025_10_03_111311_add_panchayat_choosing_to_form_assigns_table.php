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
        Schema::table('form_assigns', function (Blueprint $table) {
            $table->unsignedBigInteger('panchayat_choosing')->nullable()->after('panchayat_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('form_assigns', function (Blueprint $table) {
            $table->dropColumn('panchayat_choosing');
        });
    }
};