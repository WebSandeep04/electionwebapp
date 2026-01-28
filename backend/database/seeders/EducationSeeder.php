<?php

namespace Database\Seeders;

use App\Models\Education;
use Illuminate\Database\Seeder;

class EducationSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $educations = [
            ['education_name' => 'Illiterate'],
            ['education_name' => 'Primary (1-5)'],
            ['education_name' => 'Middle (6-8)'],
            ['education_name' => 'Secondary (9-10)'],
            ['education_name' => 'Higher Secondary (11-12)'],
            ['education_name' => 'Graduate'],
            ['education_name' => 'Post Graduate'],
            ['education_name' => 'Doctorate'],
            ['education_name' => 'Technical/Diploma'],
            ['education_name' => 'Professional Degree'],
        ];

        foreach ($educations as $educationData) {
            Education::firstOrCreate(
                ['education_name' => $educationData['education_name']],
                $educationData
            );
        }

        $this->command->info('Education levels seeded successfully!');
        $this->command->info('Created ' . count($educations) . ' education levels');
    }
}
