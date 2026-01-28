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
use App\Models\Caste;
use App\Models\Education;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ExportController extends Controller
{
    /**
     * Build a simple CSV from array rows
     */
    private function buildCsv(array $rows): string
    {
        if (empty($rows)) {
            return "";
        }
        $fh = fopen('php://temp', 'r+');
        // headers
        fputcsv($fh, array_keys($rows[0]));
        foreach ($rows as $row) {
            fputcsv($fh, array_map(fn($v) => is_scalar($v) ? $v : json_encode($v), array_values($row)));
        }
        rewind($fh);
        $csv = stream_get_contents($fh);
        fclose($fh);
        return $csv;
    }

    /**
     * Build a basic HTML table document from rows
     */
    private function buildHtml(string $title, array $rows): string
    {
        $headers = !empty($rows) ? array_keys($rows[0]) : [];
        $html = "<!DOCTYPE html><html><head><meta charset=\"UTF-8\"><title>" . htmlspecialchars($title) . "</title><style>body{font-family:Arial,sans-serif;padding:16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:8px;text-align:left}th{background:#f3f4f6}</style></head><body><h2>" . htmlspecialchars($title) . "</h2><table><thead><tr>";
        foreach ($headers as $h) { $html .= '<th>' . htmlspecialchars($h) . '</th>'; }
        $html .= "</tr></thead><tbody>";
        foreach ($rows as $row) {
            $html .= '<tr>';
            foreach ($headers as $h) {
                $val = $row[$h] ?? '';
                if (!is_scalar($val)) { $val = json_encode($val); }
                $html .= '<td>' . htmlspecialchars((string)$val) . '</td>';
            }
            $html .= '</tr>';
        }
        $html .= "</tbody></table></body></html>";
        return $html;
    }

    /**
     * Respond with file content for given format.
     */
    private function respondExport(array $rows, string $baseFilename, string $format = 'excel'): JsonResponse
    {
        $format = strtolower($format);
        if ($format === 'pdf') {
            $content = $this->buildHtml(ucwords(str_replace('_', ' ', $baseFilename)), $rows);
            return response()->json([
                'filename' => $baseFilename . '_' . date('Y-m-d_H-i-s') . '.pdf',
                'content_type' => 'application/pdf',
                'file' => base64_encode($content),
                'total_records' => count($rows),
            ]);
        }
        if ($format === 'word' || $format === 'doc' || $format === 'docx') {
            $content = $this->buildHtml(ucwords(str_replace('_', ' ', $baseFilename)), $rows);
            return response()->json([
                'filename' => $baseFilename . '_' . date('Y-m-d_H-i-s') . '.doc',
                'content_type' => 'application/msword',
                'file' => base64_encode($content),
                'total_records' => count($rows),
            ]);
        }
        // default excel -> CSV
        $csv = $this->buildCsv($rows);
        return response()->json([
            'filename' => $baseFilename . '_' . date('Y-m-d_H-i-s') . '.csv',
            'content_type' => 'text/csv',
            'file' => base64_encode($csv),
            'total_records' => count($rows),
        ]);
    }
    /**
     * Export user responses to Excel format
     */
    public function exportUserResponses(Request $request): JsonResponse
    {
        $format = $request->input('format', 'excel');
        $filters = $request->only(['loksabha_id', 'vidhansabha_id', 'block_id', 'panchayat_id', 'village_id', 'booth_id']);
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        
        $query = Respondent::with(['caste', 'education', 'form', 'lokSabha', 'vidhanSabha', 'block', 'panchayat', 'village', 'booth', 'employee']);
        
        // Apply location filters
        foreach ($filters as $key => $value) {
            if ($value) {
                $query->where($key, $value);
            }
        }
        
        // Apply date filters
        if ($dateFrom && $dateTo) {
            $query->whereBetween('created_at', [$dateFrom, $dateTo]);
        }
        
        $respondents = $query->orderBy('created_at', 'desc')->get();
        
        $data = [];
        foreach ($respondents as $respondent) {
            $data[] = [
                'S.No' => count($data) + 1,
                'Name' => $respondent->name,
                'Father Name' => $respondent->father_name,
                'Email' => $respondent->email,
                'Phone' => $respondent->phone,
                'Gender' => $respondent->gender,
                'Age' => $respondent->age,
                'Caste' => $respondent->caste?->caste_name,
                'Education' => $respondent->education?->education_name,
                'Address' => $respondent->address,
                'Form' => $respondent->form?->name,
                'Lok Sabha' => $respondent->lokSabha?->loksabha_name,
                'Vidhan Sabha' => $respondent->vidhanSabha?->vidhansabha_name,
                'Block' => $respondent->block?->block_name,
                'Panchayat' => $respondent->panchayat?->panchayat_name,
                'Village' => $respondent->village?->village_name,
                'Booth' => $respondent->booth?->booth_name,
                'Employee' => $respondent->employee?->employee_name,
                'Date' => $respondent->created_at->format('Y-m-d H:i:s'),
            ];
        }
        
        return $this->respondExport($data, 'user_responses', $format);
    }

    /**
     * Export age-wise analysis
     */
    public function exportAgeWise(Request $request): JsonResponse
    {
        $format = $request->input('format', 'excel');
        $filters = $request->only(['loksabha_id', 'vidhansabha_id', 'block_id', 'panchayat_id', 'village_id', 'booth_id']);
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        
        $ageGroups = [
            '18-25' => ['min' => 18, 'max' => 25],
            '26-35' => ['min' => 26, 'max' => 35],
            '36-50' => ['min' => 36, 'max' => 50],
            '51-60' => ['min' => 51, 'max' => 60],
            '60+' => ['min' => 61, 'max' => 999],
        ];
        
        $result = [];
        
        foreach ($ageGroups as $groupName => $range) {
            $query = Respondent::with(['caste', 'education', 'form', 'lokSabha', 'vidhanSabha', 'block', 'panchayat', 'village', 'booth', 'employee']);
            
            // Apply age filter
            if ($range['max'] == 999) {
                $query->where('age', '>=', $range['min']);
            } else {
                $query->whereBetween('age', [$range['min'], $range['max']]);
            }
            
            // Apply location filters
            foreach ($filters as $key => $value) {
                if ($value) {
                    $query->where($key, $value);
                }
            }
            
            // Apply date filters
            if ($dateFrom && $dateTo) {
                $query->whereBetween('created_at', [$dateFrom, $dateTo]);
            }
            
            $respondents = $query->orderBy('created_at', 'desc')->get();
            
            foreach ($respondents as $respondent) {
                $result[] = [
                    'Age Group' => $groupName,
                    'Name' => $respondent->name,
                    'Father Name' => $respondent->father_name,
                    'Email' => $respondent->email,
                    'Phone' => $respondent->phone,
                    'Gender' => $respondent->gender,
                    'Age' => $respondent->age,
                    'Caste' => $respondent->caste?->caste_name,
                    'Education' => $respondent->education?->education_name,
                    'Address' => $respondent->address,
                    'Form' => $respondent->form?->name,
                    'Location' => $this->getLocationPath($respondent),
                    'Date' => $respondent->created_at->format('Y-m-d H:i:s'),
                ];
            }
        }
        
        return $this->respondExport($result, 'age_wise_analysis', $format);
    }

    /**
     * Export gender-wise analysis
     */
    public function exportGenderWise(Request $request): JsonResponse
    {
        $format = $request->input('format', 'excel');
        $filters = $request->only(['loksabha_id', 'vidhansabha_id', 'block_id', 'panchayat_id', 'village_id', 'booth_id']);
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        
        $genders = ['Male', 'Female', 'Other'];
        $result = [];
        
        foreach ($genders as $gender) {
            $query = Respondent::with(['caste', 'education', 'form', 'lokSabha', 'vidhanSabha', 'block', 'panchayat', 'village', 'booth', 'employee'])
                ->where('gender', $gender);
            
            // Apply location filters
            foreach ($filters as $key => $value) {
                if ($value) {
                    $query->where($key, $value);
                }
            }
            
            // Apply date filters
            if ($dateFrom && $dateTo) {
                $query->whereBetween('created_at', [$dateFrom, $dateTo]);
            }
            
            $respondents = $query->orderBy('created_at', 'desc')->get();
            
            foreach ($respondents as $respondent) {
                $result[] = [
                    'Gender' => $gender,
                    'Name' => $respondent->name,
                    'Father Name' => $respondent->father_name,
                    'Email' => $respondent->email,
                    'Phone' => $respondent->phone,
                    'Age' => $respondent->age,
                    'Caste' => $respondent->caste?->caste_name,
                    'Education' => $respondent->education?->education_name,
                    'Address' => $respondent->address,
                    'Form' => $respondent->form?->name,
                    'Location' => $this->getLocationPath($respondent),
                    'Date' => $respondent->created_at->format('Y-m-d H:i:s'),
                ];
            }
        }
        
        return $this->respondExport($result, 'gender_wise_analysis', $format);
    }

    /**
     * Export caste-wise analysis
     */
    public function exportCasteWise(Request $request): JsonResponse
    {
        $format = $request->input('format', 'excel');
        $filters = $request->only(['loksabha_id', 'vidhansabha_id', 'block_id', 'panchayat_id', 'village_id', 'booth_id']);
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        
        $castes = Caste::with(['casteCategory'])->get();
        $result = [];
        
        foreach ($castes as $caste) {
            $query = Respondent::with(['caste', 'education', 'form', 'lokSabha', 'vidhanSabha', 'block', 'panchayat', 'village', 'booth', 'employee'])
                ->where('caste_id', $caste->id);
            
            // Apply location filters
            foreach ($filters as $key => $value) {
                if ($value) {
                    $query->where($key, $value);
                }
            }
            
            // Apply date filters
            if ($dateFrom && $dateTo) {
                $query->whereBetween('created_at', [$dateFrom, $dateTo]);
            }
            
            $respondents = $query->orderBy('created_at', 'desc')->get();
            
            foreach ($respondents as $respondent) {
                $result[] = [
                    'Caste' => $caste->caste_name,
                    'Caste Category' => $caste->casteCategory?->name,
                    'Name' => $respondent->name,
                    'Father Name' => $respondent->father_name,
                    'Email' => $respondent->email,
                    'Phone' => $respondent->phone,
                    'Gender' => $respondent->gender,
                    'Age' => $respondent->age,
                    'Education' => $respondent->education?->education_name,
                    'Address' => $respondent->address,
                    'Form' => $respondent->form?->name,
                    'Location' => $this->getLocationPath($respondent),
                    'Date' => $respondent->created_at->format('Y-m-d H:i:s'),
                ];
            }
        }
        
        return $this->respondExport($result, 'caste_wise_analysis', $format);
    }

    /**
     * Export education-wise analysis
     */
    public function exportEducationWise(Request $request): JsonResponse
    {
        $format = $request->input('format', 'excel');
        $filters = $request->only(['loksabha_id', 'vidhansabha_id', 'block_id', 'panchayat_id', 'village_id', 'booth_id']);
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        
        $educations = Education::all();
        $result = [];
        
        foreach ($educations as $education) {
            $query = Respondent::with(['caste', 'education', 'form', 'lokSabha', 'vidhanSabha', 'block', 'panchayat', 'village', 'booth', 'employee'])
                ->where('education_id', $education->id);
            
            // Apply location filters
            foreach ($filters as $key => $value) {
                if ($value) {
                    $query->where($key, $value);
                }
            }
            
            // Apply date filters
            if ($dateFrom && $dateTo) {
                $query->whereBetween('created_at', [$dateFrom, $dateTo]);
            }
            
            $respondents = $query->orderBy('created_at', 'desc')->get();
            
            foreach ($respondents as $respondent) {
                $result[] = [
                    'Education' => $education->education_name,
                    'Name' => $respondent->name,
                    'Father Name' => $respondent->father_name,
                    'Email' => $respondent->email,
                    'Phone' => $respondent->phone,
                    'Gender' => $respondent->gender,
                    'Age' => $respondent->age,
                    'Caste' => $respondent->caste?->caste_name,
                    'Address' => $respondent->address,
                    'Form' => $respondent->form?->name,
                    'Location' => $this->getLocationPath($respondent),
                    'Date' => $respondent->created_at->format('Y-m-d H:i:s'),
                ];
            }
        }
        
        return $this->respondExport($result, 'education_wise_analysis', $format);
    }

    /**
     * Export election analysis (comprehensive report)
     */
    public function exportElectionAnalysis(Request $request): JsonResponse
    {
        $filters = $request->only(['loksabha_id', 'vidhansabha_id', 'block_id', 'panchayat_id', 'village_id', 'booth_id']);
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        
        $query = Respondent::with(['caste', 'education', 'form', 'lokSabha', 'vidhanSabha', 'block', 'panchayat', 'village', 'booth', 'employee']);
        
        // Apply location filters
        foreach ($filters as $key => $value) {
            if ($value) {
                $query->where($key, $value);
            }
        }
        
        // Apply date filters
        if ($dateFrom && $dateTo) {
            $query->whereBetween('created_at', [$dateFrom, $dateTo]);
        }
        
        $respondents = $query->orderBy('created_at', 'desc')->get();
        
        $sheets = [
            'caste_data' => [],
            'education_data' => [],
            'gender_data' => [],
            'age_18_25' => [],
            'age_26_35' => [],
            'age_36_50' => [],
            'age_51_60' => [],
        ];
        
        foreach ($respondents as $respondent) {
            $baseData = [
                'Name' => $respondent->name,
                'Father Name' => $respondent->father_name,
                'Email' => $respondent->email,
                'Phone' => $respondent->phone,
                'Gender' => $respondent->gender,
                'Age' => $respondent->age,
                'Address' => $respondent->address,
                'Form' => $respondent->form?->name,
                'Location' => $this->getLocationPath($respondent),
                'Date' => $respondent->created_at->format('Y-m-d H:i:s'),
            ];
            
            // Caste data
            $sheets['caste_data'][] = array_merge($baseData, [
                'Caste' => $respondent->caste?->caste_name,
                'Caste Category' => $respondent->caste?->casteCategory?->name,
            ]);
            
            // Education data
            $sheets['education_data'][] = array_merge($baseData, [
                'Education' => $respondent->education?->education_name,
            ]);
            
            // Gender data
            $sheets['gender_data'][] = $baseData;
            
            // Age-wise data
            $age = $respondent->age ?? 0;
            if ($age >= 18 && $age <= 25) {
                $sheets['age_18_25'][] = $baseData;
            } elseif ($age >= 26 && $age <= 35) {
                $sheets['age_26_35'][] = $baseData;
            } elseif ($age >= 36 && $age <= 50) {
                $sheets['age_36_50'][] = $baseData;
            } elseif ($age >= 51 && $age <= 60) {
                $sheets['age_51_60'][] = $baseData;
            }
        }
        
        return response()->json([
            'sheets' => $sheets,
            'filename' => 'election_analysis_' . date('Y-m-d_H-i-s') . '.xlsx',
            'total_records' => count($respondents)
        ]);
    }

    /**
     * Export long answers (text responses)
     */
    public function exportLongAnswers(Request $request): JsonResponse
    {
        $formId = $request->input('form_id');
        $questionId = $request->input('question_id');
        $filters = $request->only(['loksabha_id', 'vidhansabha_id', 'block_id', 'panchayat_id', 'village_id', 'booth_id']);
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        
        if (!$formId || !$questionId) {
            return response()->json(['error' => 'Form ID and Question ID are required'], 400);
        }
        
        $query = Respondent::with(['form', 'lokSabha', 'vidhanSabha', 'block', 'panchayat', 'village', 'booth'])
            ->where('form_id', $formId);
        
        // Apply location filters
        foreach ($filters as $key => $value) {
            if ($value) {
                $query->where($key, $value);
            }
        }
        
        // Apply date filters
        if ($dateFrom && $dateTo) {
            $query->whereBetween('created_at', [$dateFrom, $dateTo]);
        }
        
        $respondents = $query->orderBy('created_at', 'desc')->get();
        
        $result = [];
        foreach ($respondents as $respondent) {
            $responses = $respondent->form_responses;
            if (isset($responses[$questionId]) && !empty($responses[$questionId])) {
                $result[] = [
                    'Name' => $respondent->name,
                    'Email' => $respondent->email,
                    'Phone' => $respondent->phone,
                    'Question' => $this->getQuestionText($questionId),
                    'Answer' => $responses[$questionId],
                    'Location' => $this->getLocationPath($respondent),
                    'Date' => $respondent->created_at->format('Y-m-d H:i:s'),
                ];
            }
        }
        
        return response()->json([
            'data' => $result,
            'filename' => 'long_answers_' . date('Y-m-d_H-i-s') . '.xlsx',
            'total_records' => count($result)
        ]);
    }

    /**
     * Export question-answer wise analysis
     */
    public function exportQuestionAnswerWise(Request $request): JsonResponse
    {
        $formId = $request->input('form_id');
        $questionId = $request->input('question_id');
        $selectedAnswer = $request->input('answer');
        $filters = $request->only(['loksabha_id', 'vidhansabha_id', 'block_id', 'panchayat_id', 'village_id', 'booth_id']);
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        
        if (!$formId || !$questionId || !$selectedAnswer) {
            return response()->json(['error' => 'Form ID, Question ID, and Answer are required'], 400);
        }
        
        $query = Respondent::with(['caste', 'education', 'form', 'lokSabha', 'vidhanSabha', 'block', 'panchayat', 'village', 'booth', 'employee'])
            ->where('form_id', $formId);
        
        // Apply location filters
        foreach ($filters as $key => $value) {
            if ($value) {
                $query->where($key, $value);
            }
        }
        
        // Apply date filters
        if ($dateFrom && $dateTo) {
            $query->whereBetween('created_at', [$dateFrom, $dateTo]);
        }
        
        $respondents = $query->orderBy('created_at', 'desc')->get();
        
        $result = [];
        foreach ($respondents as $respondent) {
            $responses = $respondent->form_responses;
            if (isset($responses[$questionId])) {
                $answer = $responses[$questionId];
                
                // Check if the selected answer matches
                $matches = false;
                if (is_array($answer)) {
                    $matches = in_array($selectedAnswer, $answer);
                } else {
                    $matches = $answer === $selectedAnswer;
                }
                
                if ($matches) {
                    $result[] = [
                        'Question' => $this->getQuestionText($questionId),
                        'Selected Answer' => $selectedAnswer,
                        'Name' => $respondent->name,
                        'Father Name' => $respondent->father_name,
                        'Email' => $respondent->email,
                        'Phone' => $respondent->phone,
                        'Gender' => $respondent->gender,
                        'Age' => $respondent->age,
                        'Caste' => $respondent->caste?->caste_name,
                        'Education' => $respondent->education?->education_name,
                        'Address' => $respondent->address,
                        'Location' => $this->getLocationPath($respondent),
                        'Date' => $respondent->created_at->format('Y-m-d H:i:s'),
                    ];
                }
            }
        }
        
        return response()->json([
            'data' => $result,
            'filename' => 'question_answer_wise_' . date('Y-m-d_H-i-s') . '.xlsx',
            'total_records' => count($result)
        ]);
    }

    /**
     * Get location path for respondent
     */
    private function getLocationPath($respondent): string
    {
        $path = [];
        
        if ($respondent->lokSabha) $path[] = $respondent->lokSabha->loksabha_name;
        if ($respondent->vidhanSabha) $path[] = $respondent->vidhanSabha->vidhansabha_name;
        if ($respondent->block) $path[] = $respondent->block->block_name;
        if ($respondent->panchayat) $path[] = $respondent->panchayat->panchayat_name;
        if ($respondent->village) $path[] = $respondent->village->village_name;
        if ($respondent->booth) $path[] = $respondent->booth->booth_name;
        
        return implode(' > ', $path);
    }

    /**
     * Get question text by ID
     */
    private function getQuestionText($questionId): string
    {
        $question = Question::find($questionId);
        return $question ? $question->question_text : 'Unknown Question';
    }
}
