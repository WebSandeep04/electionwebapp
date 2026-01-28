<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->unsignedBigInteger('loksabha_id')->nullable()->after('emp_status');
            $table->unsignedBigInteger('vidhansabha_id')->nullable()->after('loksabha_id');
            $table->unsignedBigInteger('block_id')->nullable()->after('vidhansabha_id');
            $table->unsignedBigInteger('panchayat_id')->nullable()->after('block_id');
            $table->unsignedBigInteger('village_choosing_id')->nullable()->after('panchayat_id');
            $table->unsignedBigInteger('village_id')->nullable()->after('village_choosing_id');
            $table->unsignedBigInteger('booth_id')->nullable()->after('village_id');
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn([
                'loksabha_id',
                'vidhansabha_id', 
                'block_id',
                'panchayat_id',
                'village_choosing_id',
                'village_id',
                'booth_id'
            ]);
        });
    }
};
