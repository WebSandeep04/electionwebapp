<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\Permission;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // First, seed all permissions
        $this->call(PermissionSeeder::class);

        $roles = [
            [
                'name' => 'admin',
                'display_name' => 'Administrator',
                'description' => 'Full system access with all permissions',
                'is_active' => true,
            ],
            [
                'name' => 'employee',
                'display_name' => 'Employee',
                'description' => 'Employee with access to My Forms, My Teams, My Dashboard, Village Description, and Caste Ratio',
                'is_active' => true,
            ],
        ];

        foreach ($roles as $roleData) {
            Role::firstOrCreate(
                ['name' => $roleData['name']],
                $roleData
            );
        }

        // Assign permissions to roles
        $this->assignRolePermissions();
    }

    private function assignRolePermissions(): void
    {
        $adminRole = Role::where('name', 'admin')->first();
        $employeeRole = Role::where('name', 'employee')->first();

        // Admin gets all permissions
        if ($adminRole) {
            $allPermissions = Permission::all()->pluck('id')->toArray();
            $adminRole->permissions()->sync($allPermissions);
        }

        // Employee permissions - only specific ones as requested
        if ($employeeRole) {
            $employeePermissions = [
                'view_my_dashboard',    // My Dashboard
                'view_my_forms',        // My Forms
                'view_my_team',         // My Teams
                'view_village_description', // Village Description
                'add_village_descriptions', // Add Village Description (no edit/delete)
                'view_caste_ratio',     // Caste Ratio
                'add_cast_ratios',      // Add Caste Ratio (no edit/delete)
                
            // Survey Submission Permissions
            'view_respondents',     // View Respondents (for survey data)
            'add_respondents',      // Add Respondents (submit surveys)
            'manage_respondents',   // Manage Respondents (edit/delete own surveys)
            'view_employee_dashboard', // Employee Dashboard access
            
            // Analysis Permissions (Limited)
            'view_analysis',        // View basic analysis
            ];
            $employeePermissionIds = Permission::whereIn('name', $employeePermissions)->pluck('id')->toArray();
            $employeeRole->permissions()->sync($employeePermissionIds);
        }
    }
}
