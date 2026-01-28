<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('employees', 'village_choosing') && !Schema::hasColumn('employees', 'village_choosing_id')) {
            Schema::table('employees', function (Blueprint $table) {
                $table->renameColumn('village_choosing', 'village_choosing_id');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('employees', 'village_choosing_id') && !Schema::hasColumn('employees', 'village_choosing')) {
            Schema::table('employees', function (Blueprint $table) {
                $table->renameColumn('village_choosing_id', 'village_choosing');
            });
        }
    }
};
