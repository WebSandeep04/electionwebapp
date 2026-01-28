<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\Respondent;
use App\Models\Form;
use App\Models\Question;
use App\Models\LokSabha;
use App\Models\VidhanSabha;
use App\Models\Block;
use App\Models\Panchayat;
use App\Models\Village;
use App\Models\Booth;
use App\Models\Employee;
use App\Models\Caste;
use App\Models\CasteCategory;
use App\Models\Education;
use Illuminate\Support\Facades\DB;

class AnalysisController extends Controller
{
    /**
     * Get analysis info with Lok Sabha list and categories
     */
    public function analysisInfo(): JsonResponse
    {
        $loksabhas = LokSabha::where('status', '1')->get(['id', 'loksabha_name']);
        $categories = CasteCategory::all(['id', 'name']);
        
        return response()->json([
            'loksabhas' => $loksabhas,
            'categories' => $categories,
            'total_respondents' => Respondent::count(),
            'total_forms' => Form::count(),
        ]);
    }

    /**
     * Get hierarchical location data for filtering
     */
    public function getLocationHierarchy(Request $request): JsonResponse
    {
        $type = $request->input('type');
        $parentId = $request->input('parent_id');
        
        switch ($type) {
            case 'vidhansabha':
                $data = VidhanSabha::where('loksabha_id', $parentId)
                    ->where('vidhan_status', '1')
                    ->get(['id', 'vidhansabha_name']);
                break;
            case 'block':
                $data = Block::where('vidhansabha_id', $parentId)
                    ->where('block_status', '1')
                    ->get(['id', 'block_name']);
                break;
            case 'panchayat':
                $data = Panchayat::where('block_id', $parentId)
                    ->where('panchayat_status', '1')
                    ->get(['id', 'panchayat_name']);
                break;
            case 'village':
                $data = Village::where('panchayat_id', $parentId)
                    ->where('village_status', '1')
                    ->get(['id', 'village_name']);
                break;
            case 'booth':
                $data = Booth::where('village_id', $parentId)
                    ->where('booth_status', '1')
                    ->get(['id', 'booth_name']);
                break;
            default:
                return response()->json(['error' => 'Invalid type'], 400);
        }
        
        return response()->json(['data' => $data]);
    }

    /**
     * Get forms assigned to specific location
     */
    public function getLocationForms(Request $request): JsonResponse
    {
        $filters = $request->only(['loksabha_id', 'vidhansabha_id', 'block_id', 'panchayat_id', 'village_id', 'booth_id']);
        
        $query = Form::query();
        
        // Filter forms by location hierarchy
        if (!empty($filters['booth_id'])) {
            $query->whereHas('formAssigns', function($q) use ($filters) {
                $q->where('booth_id', $filters['booth_id']);
            });
        } elseif (!empty($filters['village_id'])) {
            $query->whereHas('formAssigns', function($q) use ($filters) {
                $q->where('village_id', $filters['village_id']);
            });
        } elseif (!empty($filters['panchayat_id'])) {
            $query->whereHas('formAssigns', function($q) use ($filters) {
                $q->where('panchayat_id', $filters['panchayat_id']);
            });
        } elseif (!empty($filters['block_id'])) {
            $query->whereHas('formAssigns', function($q) use ($filters) {
                $q->where('block_id', $filters['block_id']);
            });
        } elseif (!empty($filters['vidhansabha_id'])) {
            $query->whereHas('formAssigns', function($q) use ($filters) {
                $q->where('vidhansabha_id', $filters['vidhansabha_id']);
            });
        } elseif (!empty($filters['loksabha_id'])) {
            $query->whereHas('formAssigns', function($q) use ($filters) {
                $q->where('loksabha_id', $filters['loksabha_id']);
            });
        }
        
        $forms = $query->with(['questions.options'])->get();
        
        return response()->json(['forms' => $forms]);
    }

    /**
     * Get questions for a specific form
     */
    public function getFormQuestions(Request $request): JsonResponse
    {
        $formId = $request->input('form_id');
        
        $questions = Question::where('form_id', $formId)
            ->with(['options'])
            ->orderBy('question_order')
            ->get();
            
        return response()->json(['questions' => $questions]);
    }

    /**
     * Main analysis function - handles all analysis types
     */
    public function analyzeData(Request $request): JsonResponse
    {
        $analysisType = $request->input('type', 'all');
        $formId = $request->input('form_id');
        $questionId = $request->input('question_id');
        $filters = $request->only(['loksabha_id', 'vidhansabha_id', 'block_id', 'panchayat_id', 'village_id', 'booth_id']);
        $selectedOption = $request->input('answer');
        
        if (!$formId) {
            return response()->json(['error' => 'Form ID is required'], 400);
        }
        
        // If no question selected, return analysis for all questions in the form
        if (!$questionId) {
            $questions = Question::where('form_id', $formId)
                ->orderBy('question_order')
                ->get(['id', 'question_text', 'question_type']);

            if ($questions->isEmpty()) {
                return response()->json([
                    'type' => 'all_questions',
                    'questions' => [],
                    'total_questions' => 0,
                    'total_responses' => 0,
                    'location_info' => $this->getLocationInfo($filters)
                ]);
            }

            $results = [];
            $totalResponses = 0;

            foreach ($questions as $q) {
                switch ($analysisType) {
                    case 'gender':
                        $resp = $this->getGenderAnalysis($formId, $q->id, $filters, $selectedOption ?? null);
                        break;
                    case 'age':
                        $resp = $this->getAgeAnalysis($formId, $q->id, $filters, $selectedOption ?? null);
                        break;
                    case 'caste':
                        $resp = $this->getCasteAnalysis($formId, $q->id, $filters, $selectedOption ?? null);
                        break;
                    case 'education':
                        $resp = $this->getEducationAnalysis($formId, $q->id, $filters, $selectedOption ?? null);
                        break;
                    case 'all':
                    default:
                        $resp = $this->getAllAnalysis($formId, $q->id, $filters, $selectedOption ?? null);
                        break;
                }

                $data = $resp->getData(true);
                $totalResponses += (int) ($data['total_responses'] ?? 0);

                $results[] = [
                    'question' => [
                        'id' => $q->id,
                        'question_text' => $q->question_text,
                        'question_type' => $q->question_type,
                    ],
                    'analysis' => $data,
                ];
            }

            return response()->json([
                'type' => 'all_questions',
                'questions' => $results,
                'total_questions' => count($results),
                'total_responses' => $totalResponses,
                'location_info' => $this->getLocationInfo($filters)
            ]);
        }
        
        switch ($analysisType) {
            case 'all':
                return $this->getAllAnalysis($formId, $questionId, $filters, $selectedOption);
            case 'gender':
                return $this->getGenderAnalysis($formId, $questionId, $filters, $selectedOption);
            case 'age':
                return $this->getAgeAnalysis($formId, $questionId, $filters, $selectedOption);
            case 'caste':
                return $this->getCasteAnalysis($formId, $questionId, $filters, $selectedOption);
            case 'education':
                return $this->getEducationAnalysis($formId, $questionId, $filters, $selectedOption);
            default:
                return response()->json(['error' => 'Invalid analysis type'], 400);
        }
    }

    /**
     * Get overall analysis data
     */
    private function getAllAnalysis($formId, $questionId, $filters, $selectedOption = null): JsonResponse
    {
        $query = Respondent::where('form_id', $formId);
        
        // Apply location filters
        foreach ($filters as $key => $value) {
            if ($value) {
                $query->where($key, $value);
            }
        }
        
        $respondents = $query->get();
        
        if ($respondents->isEmpty()) {
            return response()->json([
                'total_responses' => 0,
                'answers' => [],
                'location_info' => $this->getLocationInfo($filters)
            ]);
        }
        
        $answers = [];
        $totalResponses = 0;
        
        foreach ($respondents as $respondent) {
            $responses = $respondent->form_responses;
            if (isset($responses[$questionId])) {
                $answer = $responses[$questionId];
                // If specific option filter is provided, keep only matching responses
                if ($selectedOption !== null) {
                    if (is_array($answer)) {
                        if (!in_array($selectedOption, $answer, true)) {
                            continue;
                        }
                    } else {
                        if ($answer !== $selectedOption) {
                            continue;
                        }
                    }
                }
                $totalResponses++;
                
                if (is_array($answer)) {
                    // Multiple choice answers
                    foreach ($answer as $option) {
                        if (!isset($answers[$option])) {
                            $answers[$option] = 0;
                        }
                        $answers[$option]++;
                    }
                } else {
                    // Single choice answers
                    if (!isset($answers[$answer])) {
                        $answers[$answer] = 0;
                    }
                    $answers[$answer]++;
                }
            }
        }
        
        // Calculate percentages
        $answerData = [];
        foreach ($answers as $option => $count) {
            $answerData[] = [
                'option' => $option,
                'count' => $count,
                'percentage' => $totalResponses > 0 ? round(($count / $totalResponses) * 100, 2) : 0
            ];
        }
        
        return response()->json([
            'total_responses' => $totalResponses,
            'answers' => $answerData,
            'location_info' => $this->getLocationInfo($filters)
        ]);
    }

    /**
     * Get gender-wise analysis
     */
    private function getGenderAnalysis($formId, $questionId, $filters, $selectedOption = null): JsonResponse
    {
        $query = Respondent::where('form_id', $formId);
        
        foreach ($filters as $key => $value) {
            if ($value) {
                $query->where($key, $value);
            }
        }
        
        $respondents = $query->get();
        
        $genderData = [];
        $totalResponses = 0;
        
        foreach ($respondents as $respondent) {
            $responses = $respondent->form_responses;
            if (isset($responses[$questionId])) {
                $answer = $responses[$questionId];
                $gender = $respondent->gender ?? 'Unknown';
                if ($selectedOption !== null) {
                    if (is_array($answer)) {
                        if (!in_array($selectedOption, $answer, true)) {
                            continue;
                        }
                    } else {
                        if ($answer !== $selectedOption) {
                            continue;
                        }
                    }
                }
                $totalResponses++;
                
                if (!isset($genderData[$gender])) {
                    $genderData[$gender] = [];
                }
                
                if (is_array($answer)) {
                    foreach ($answer as $option) {
                        if (!isset($genderData[$gender][$option])) {
                            $genderData[$gender][$option] = 0;
                        }
                        $genderData[$gender][$option]++;
                    }
                } else {
                    if (!isset($genderData[$gender][$answer])) {
                        $genderData[$gender][$answer] = 0;
                    }
                    $genderData[$gender][$answer]++;
                }
            }
        }
        
        return response()->json([
            'total_responses' => $totalResponses,
            'gender_data' => $genderData,
            'location_info' => $this->getLocationInfo($filters)
        ]);
    }

    /**
     * Get age-wise analysis
     */
    private function getAgeAnalysis($formId, $questionId, $filters, $selectedOption = null): JsonResponse
    {
        $query = Respondent::where('form_id', $formId);
        
        foreach ($filters as $key => $value) {
            if ($value) {
                $query->where($key, $value);
            }
        }
        
        $respondents = $query->get();
        
        $ageGroups = [
            '18-25' => [],
            '26-35' => [],
            '36-50' => [],
            '51-60' => [],
            '60+' => []
        ];
        
        $totalResponses = 0;
        
        foreach ($respondents as $respondent) {
            $responses = $respondent->form_responses;
            if (isset($responses[$questionId])) {
                $answer = $responses[$questionId];
                $age = $respondent->age ?? 0;
                if ($selectedOption !== null) {
                    if (is_array($answer)) {
                        if (!in_array($selectedOption, $answer, true)) {
                            continue;
                        }
                    } else {
                        if ($answer !== $selectedOption) {
                            continue;
                        }
                    }
                }
                $totalResponses++;
                
                $ageGroup = $this->getAgeGroup($age);
                
                if (is_array($answer)) {
                    foreach ($answer as $option) {
                        if (!isset($ageGroups[$ageGroup][$option])) {
                            $ageGroups[$ageGroup][$option] = 0;
                        }
                        $ageGroups[$ageGroup][$option]++;
                    }
                } else {
                    if (!isset($ageGroups[$ageGroup][$answer])) {
                        $ageGroups[$ageGroup][$answer] = 0;
                    }
                    $ageGroups[$ageGroup][$answer]++;
                }
            }
        }
        
        return response()->json([
            'total_responses' => $totalResponses,
            'age_groups' => $ageGroups,
            'location_info' => $this->getLocationInfo($filters)
        ]);
    }

    /**
     * Get caste-wise analysis
     */
    private function getCasteAnalysis($formId, $questionId, $filters, $selectedOption = null): JsonResponse
    {
        $query = Respondent::where('form_id', $formId)
            ->with(['caste']);
        
        foreach ($filters as $key => $value) {
            if ($value) {
                $query->where($key, $value);
            }
        }
        
        $respondents = $query->get();
        
        $casteData = [];
        $totalResponses = 0;
        
        foreach ($respondents as $respondent) {
            $responses = $respondent->form_responses;
            if (isset($responses[$questionId])) {
                $answer = $responses[$questionId];
                $casteName = $respondent->caste?->caste_name ?? 'Unknown';
                if ($selectedOption !== null) {
                    if (is_array($answer)) {
                        if (!in_array($selectedOption, $answer, true)) {
                            continue;
                        }
                    } else {
                        if ($answer !== $selectedOption) {
                            continue;
                        }
                    }
                }
                $totalResponses++;
                
                if (!isset($casteData[$casteName])) {
                    $casteData[$casteName] = [];
                }
                
                if (is_array($answer)) {
                    foreach ($answer as $option) {
                        if (!isset($casteData[$casteName][$option])) {
                            $casteData[$casteName][$option] = 0;
                        }
                        $casteData[$casteName][$option]++;
                    }
                } else {
                    if (!isset($casteData[$casteName][$answer])) {
                        $casteData[$casteName][$answer] = 0;
                    }
                    $casteData[$casteName][$answer]++;
                }
            }
        }
        
        return response()->json([
            'total_responses' => $totalResponses,
            'caste_data' => $casteData,
            'location_info' => $this->getLocationInfo($filters)
        ]);
    }

    /**
     * Get education-wise analysis
     */
    private function getEducationAnalysis($formId, $questionId, $filters, $selectedOption = null): JsonResponse
    {
        $query = Respondent::where('form_id', $formId)
            ->with(['education']);
        
        foreach ($filters as $key => $value) {
            if ($value) {
                $query->where($key, $value);
            }
        }
        
        $respondents = $query->get();
        
        $educationData = [];
        $totalResponses = 0;
        
        foreach ($respondents as $respondent) {
            $responses = $respondent->form_responses;
            if (isset($responses[$questionId])) {
                $answer = $responses[$questionId];
                $educationName = $respondent->education?->education_name ?? 'Unknown';
                if ($selectedOption !== null) {
                    if (is_array($answer)) {
                        if (!in_array($selectedOption, $answer, true)) {
                            continue;
                        }
                    } else {
                        if ($answer !== $selectedOption) {
                            continue;
                        }
                    }
                }
                $totalResponses++;
                
                if (!isset($educationData[$educationName])) {
                    $educationData[$educationName] = [];
                }
                
                if (is_array($answer)) {
                    foreach ($answer as $option) {
                        if (!isset($educationData[$educationName][$option])) {
                            $educationData[$educationName][$option] = 0;
                        }
                        $educationData[$educationName][$option]++;
                    }
                } else {
                    if (!isset($educationData[$educationName][$answer])) {
                        $educationData[$educationName][$answer] = 0;
                    }
                    $educationData[$educationName][$answer]++;
                }
            }
        }
        
        return response()->json([
            'total_responses' => $totalResponses,
            'education_data' => $educationData,
            'location_info' => $this->getLocationInfo($filters)
        ]);
    }

    /**
     * Helper function to get age group
     */
    private function getAgeGroup($age): string
    {
        if ($age >= 18 && $age <= 25) return '18-25';
        if ($age >= 26 && $age <= 35) return '26-35';
        if ($age >= 36 && $age <= 50) return '36-50';
        if ($age >= 51 && $age <= 60) return '51-60';
        return '60+';
    }

    /**
     * Get location information for display
     */
    private function getLocationInfo($filters): array
    {
        $locationInfo = [];
        
        if (!empty($filters['loksabha_id'])) {
            $loksabha = LokSabha::find($filters['loksabha_id']);
            $locationInfo['loksabha'] = $loksabha?->loksabha_name;
        }
        
        if (!empty($filters['vidhansabha_id'])) {
            $vidhansabha = VidhanSabha::find($filters['vidhansabha_id']);
            $locationInfo['vidhansabha'] = $vidhansabha?->vidhansabha_name;
        }
        
        if (!empty($filters['block_id'])) {
            $block = Block::find($filters['block_id']);
            $locationInfo['block'] = $block?->block_name;
        }
        
        if (!empty($filters['panchayat_id'])) {
            $panchayat = Panchayat::find($filters['panchayat_id']);
            $locationInfo['panchayat'] = $panchayat?->panchayat_name;
        }
        
        if (!empty($filters['village_id'])) {
            $village = Village::find($filters['village_id']);
            $locationInfo['village'] = $village?->village_name;
        }
        
        if (!empty($filters['booth_id'])) {
            $booth = Booth::find($filters['booth_id']);
            $locationInfo['booth'] = $booth?->booth_name;
        }
        
        return $locationInfo;
    }

    /**
     * Get dashboard statistics
     */
    public function getDashboardStats(): JsonResponse
    {
        $stats = [
            'total_employees' => Employee::count(),
            'total_loksabhas' => LokSabha::where('status', '1')->count(),
            'total_vidhansabhas' => VidhanSabha::where('vidhan_status', '1')->count(),
            'total_blocks' => Block::where('block_status', '1')->count(),
            'total_panchayats' => Panchayat::where('panchayat_status', '1')->count(),
            'total_villages' => Village::where('village_status', '1')->count(),
            'total_booths' => Booth::where('booth_status', '1')->count(),
            'total_forms' => Form::count(),
            'total_respondents' => Respondent::count(),
            'today_responses' => Respondent::whereDate('created_at', today())->count(),
        ];

        // Employee performance data
        $employeeStats = Employee::with(['booth'])
            ->select('employees.*')
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('employee_id', 'employees.id')
                    ->whereDate('created_at', today()),
                'today_count'
            )
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('employee_id', 'employees.id'),
                'total_count'
            )
            ->orderBy('today_count', 'desc')
            ->limit(10)
            ->get();

        return response()->json([
            'stats' => $stats,
            'employee_performance' => $employeeStats
        ]);
    }
}
