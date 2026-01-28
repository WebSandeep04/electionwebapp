<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\Employee;
use App\Models\Respondent;
use App\Models\Booth;
use App\Models\Village;
use App\Models\Panchayat;
use App\Models\Block;
use App\Models\VidhanSabha;
use App\Models\LokSabha;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class EmployeeAnalysisController extends Controller
{
    /**
     * Get employee analysis dashboard
     */
    public function employeeAnalysis(Request $request): JsonResponse
    {
        $dateFrom = $request->input('date_from') ? Carbon::parse($request->input('date_from')) : Carbon::now()->startOfMonth();
        $dateTo = $request->input('date_to') ? Carbon::parse($request->input('date_to'))->endOfDay() : Carbon::now()->endOfMonth();
        
        $employees = Employee::with(['booth.village.panchayat.block.vidhanSabha.lokSabha', 'user'])
            ->select('employees.*')
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('employee_id', 'employees.id')
                    ->whereBetween('created_at', [$dateFrom, $dateTo]),
                'period_responses'
            )
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('employee_id', 'employees.id'),
                'total_responses'
            )
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('employee_id', 'employees.id')
                    ->whereDate('created_at', today()),
                'today_responses'
            )
            ->orderBy('period_responses', 'desc')
            ->get();

        $summary = [
            'total_employees' => Employee::count(),
            'active_employees' => Employee::where('emp_status', 'active')->count(),
            'total_responses' => Respondent::count(),
            'period_responses' => Respondent::whereBetween('created_at', [$dateFrom, $dateTo])->count(),
            'today_responses' => Respondent::whereDate('created_at', today())->count(),
            'average_per_employee' => Employee::count() > 0 ? round(Respondent::count() / Employee::count(), 2) : 0,
        ];

        return response()->json([
            'employees' => $employees,
            'summary' => $summary,
            'date_range' => [
                'from' => $dateFrom,
                'to' => $dateTo
            ]
        ]);
    }

    /**
     * Get detailed employee response data
     */
    public function employeeUserResponse(Request $request): JsonResponse
    {
        $employeeId = $request->input('employee_id');
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        
        if (!$employeeId) {
            return response()->json(['error' => 'Employee ID is required'], 400);
        }

        $employee = Employee::with(['booth.village.panchayat.block.vidhanSabha.lokSabha', 'user'])
            ->find($employeeId);

        if (!$employee) {
            return response()->json(['error' => 'Employee not found'], 404);
        }

        $query = Respondent::where('employee_id', $employeeId)
            ->with(['form', 'caste', 'education', 'booth.village.panchayat.block.vidhanSabha.lokSabha']);

        if ($dateFrom && $dateTo) {
            $query->whereBetween('created_at', [$dateFrom, $dateTo]);
        }

        $responses = $query->orderBy('created_at', 'desc')->get();

        $dailyStats = $this->getDailyStats($employeeId, $dateFrom, $dateTo);
        $formStats = $this->getFormStats($employeeId, $dateFrom, $dateTo);

        return response()->json([
            'employee' => $employee,
            'responses' => $responses,
            'daily_stats' => $dailyStats,
            'form_stats' => $formStats,
            'total_responses' => $responses->count()
        ]);
    }

    /**
     * Get employee performance comparison
     */
    public function employeeComparison(Request $request): JsonResponse
    {
        $dateFrom = $request->input('date_from', Carbon::now()->startOfMonth());
        $dateTo = $request->input('date_to', Carbon::now()->endOfMonth());
        $limit = $request->input('limit', 10);

        $topPerformers = Employee::with(['booth.village.panchayat.block.vidhanSabha.lokSabha', 'user'])
            ->select('employees.*')
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('employee_id', 'employees.id')
                    ->whereBetween('created_at', [$dateFrom, $dateTo]),
                'period_responses'
            )
            ->orderBy('period_responses', 'desc')
            ->limit($limit)
            ->get();

        $lowPerformers = Employee::with(['booth.village.panchayat.block.vidhanSabha.lokSabha', 'user'])
            ->select('employees.*')
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('employee_id', 'employees.id')
                    ->whereBetween('created_at', [$dateFrom, $dateTo]),
                'period_responses'
            )
            ->orderBy('period_responses', 'asc')
            ->limit($limit)
            ->get();

        return response()->json([
            'top_performers' => $topPerformers,
            'low_performers' => $lowPerformers,
            'date_range' => [
                'from' => $dateFrom,
                'to' => $dateTo
            ]
        ]);
    }

    /**
     * Get booth-wise performance analysis
     */
    public function boothPerformance(Request $request): JsonResponse
    {
        $dateFrom = $request->input('date_from', Carbon::now()->startOfMonth());
        $dateTo = $request->input('date_to', Carbon::now()->endOfMonth());

        $boothStats = Booth::with(['village.panchayat.block.vidhanSabha.lokSabha'])
            ->select('booths.*')
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('booth_id', 'booths.id')
                    ->whereBetween('created_at', [$dateFrom, $dateTo]),
                'period_responses'
            )
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('booth_id', 'booths.id'),
                'total_responses'
            )
            ->selectSub(
                Employee::selectRaw('count(*)')
                    ->whereColumn('booth_id', 'booths.id'),
                'assigned_employees'
            )
            ->orderBy('period_responses', 'desc')
            ->get();

        return response()->json([
            'booth_stats' => $boothStats,
            'date_range' => [
                'from' => $dateFrom,
                'to' => $dateTo
            ]
        ]);
    }

    /**
     * Get location-wise analysis
     */
    public function locationAnalysis(Request $request): JsonResponse
    {
        $type = $request->input('type', 'loksabha');
        $dateFrom = $request->input('date_from', Carbon::now()->startOfMonth());
        $dateTo = $request->input('date_to', Carbon::now()->endOfMonth());

        switch ($type) {
            case 'loksabha':
                return $this->getLoksabhaAnalysis($dateFrom, $dateTo);
            case 'vidhansabha':
                return $this->getVidhansabhaAnalysis($dateFrom, $dateTo);
            case 'block':
                return $this->getBlockAnalysis($dateFrom, $dateTo);
            case 'panchayat':
                return $this->getPanchayatAnalysis($dateFrom, $dateTo);
            case 'village':
                return $this->getVillageAnalysis($dateFrom, $dateTo);
            default:
                return response()->json(['error' => 'Invalid location type'], 400);
        }
    }

    /**
     * Get daily statistics for an employee
     */
    private function getDailyStats($employeeId, $dateFrom, $dateTo): array
    {
        $query = Respondent::where('employee_id', $employeeId)
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('count(*) as count'))
            ->groupBy('date')
            ->orderBy('date');

        if ($dateFrom && $dateTo) {
            $query->whereBetween('created_at', [$dateFrom, $dateTo]);
        }

        return $query->get()->toArray();
    }

    /**
     * Get form statistics for an employee
     */
    private function getFormStats($employeeId, $dateFrom, $dateTo): array
    {
        $query = Respondent::where('employee_id', $employeeId)
            ->join('forms', 'respondents.form_id', '=', 'forms.id')
            ->select('forms.id', 'forms.name', DB::raw('count(*) as count'))
            ->groupBy('forms.id', 'forms.name')
            ->orderBy('count', 'desc');

        if ($dateFrom && $dateTo) {
            $query->whereBetween('respondents.created_at', [$dateFrom, $dateTo]);
        }

        return $query->get()->toArray();
    }

    /**
     * Get Lok Sabha analysis
     */
    private function getLoksabhaAnalysis($dateFrom, $dateTo): JsonResponse
    {
        $stats = LokSabha::select('lok_sabhas.*')
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('loksabha_id', 'lok_sabhas.id')
                    ->whereBetween('created_at', [$dateFrom, $dateTo]),
                'period_responses'
            )
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('loksabha_id', 'lok_sabhas.id'),
                'total_responses'
            )
            ->orderBy('period_responses', 'desc')
            ->get();

        return response()->json(['location_stats' => $stats]);
    }

    /**
     * Get Vidhan Sabha analysis
     */
    private function getVidhansabhaAnalysis($dateFrom, $dateTo): JsonResponse
    {
        $stats = VidhanSabha::with(['lokSabha'])
            ->select('vidhan_sabhas.*')
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('vidhansabha_id', 'vidhan_sabhas.id')
                    ->whereBetween('created_at', [$dateFrom, $dateTo]),
                'period_responses'
            )
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('vidhansabha_id', 'vidhan_sabhas.id'),
                'total_responses'
            )
            ->orderBy('period_responses', 'desc')
            ->get();

        return response()->json(['location_stats' => $stats]);
    }

    /**
     * Get Block analysis
     */
    private function getBlockAnalysis($dateFrom, $dateTo): JsonResponse
    {
        $stats = Block::with(['vidhanSabha.lokSabha'])
            ->select('blocks.*')
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('block_id', 'blocks.id')
                    ->whereBetween('created_at', [$dateFrom, $dateTo]),
                'period_responses'
            )
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('block_id', 'blocks.id'),
                'total_responses'
            )
            ->orderBy('period_responses', 'desc')
            ->get();

        return response()->json(['location_stats' => $stats]);
    }

    /**
     * Get Panchayat analysis
     */
    private function getPanchayatAnalysis($dateFrom, $dateTo): JsonResponse
    {
        $stats = Panchayat::with(['block.vidhanSabha.lokSabha'])
            ->select('panchayats.*')
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('panchayat_id', 'panchayats.id')
                    ->whereBetween('created_at', [$dateFrom, $dateTo]),
                'period_responses'
            )
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('panchayat_id', 'panchayats.id'),
                'total_responses'
            )
            ->orderBy('period_responses', 'desc')
            ->get();

        return response()->json(['location_stats' => $stats]);
    }

    /**
     * Get Village analysis
     */
    private function getVillageAnalysis($dateFrom, $dateTo): JsonResponse
    {
        $stats = Village::with(['panchayat.block.vidhanSabha.lokSabha'])
            ->select('villages.*')
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('village_id', 'villages.id')
                    ->whereBetween('created_at', [$dateFrom, $dateTo]),
                'period_responses'
            )
            ->selectSub(
                Respondent::selectRaw('count(*)')
                    ->whereColumn('village_id', 'villages.id'),
                'total_responses'
            )
            ->orderBy('period_responses', 'desc')
            ->get();

        return response()->json(['location_stats' => $stats]);
    }

    /**
     * Generate PDF report for employee analysis
     */
    public function generatePDFReport(Request $request)
    {
        $employeeId = $request->input('employee_id');
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        
        if (!$employeeId) {
            return response()->json(['error' => 'Employee ID is required'], 400);
        }

        $employee = Employee::with(['booth.village.panchayat.block.vidhanSabha.lokSabha', 'user'])
            ->find($employeeId);

        if (!$employee) {
            return response()->json(['error' => 'Employee not found'], 404);
        }

        $query = Respondent::where('employee_id', $employeeId)
            ->with(['form', 'caste', 'education', 'booth.village.panchayat.block.vidhanSabha.lokSabha']);

        if ($dateFrom && $dateTo) {
            $query->whereBetween('created_at', [$dateFrom, $dateTo]);
        }

        $responses = $query->orderBy('created_at', 'desc')->get();
        $dailyStats = $this->getDailyStats($employeeId, $dateFrom, $dateTo);
        $formStats = $this->getFormStats($employeeId, $dateFrom, $dateTo);

        // Generate PDF content
        $pdfContent = $this->generatePDFContent($employee, $responses, $dailyStats, $formStats, $dateFrom, $dateTo);

        // If Dompdf is installed, render a real PDF. Otherwise, return HTML content.
        if (class_exists('Dompdf\\Dompdf')) {
            $dompdf = new \Dompdf\Dompdf(['isRemoteEnabled' => true]);
            $dompdf->loadHtml($pdfContent);
            $dompdf->setPaper('A4', 'portrait');
            $dompdf->render();
            $pdfBinary = $dompdf->output();

            return response()->json([
                'success' => true,
                'filename' => 'employee_report_' . $employee->employee_name . '_' . date('Y-m-d_H-i-s') . '.pdf',
                'content_type' => 'application/pdf',
                'file' => base64_encode($pdfBinary)
            ]);
        }

        // Fallback: send HTML so client can open/print to PDF
        return response()->json([
            'success' => true,
            'filename' => 'employee_report_' . $employee->employee_name . '_' . date('Y-m-d_H-i-s') . '.html',
            'content_type' => 'text/html',
            'file' => base64_encode($pdfContent)
        ]);
    }

    /**
     * Generate PDF content
     */
    private function generatePDFContent($employee, $responses, $dailyStats, $formStats, $dateFrom, $dateTo): string
    {
        $html = '<!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Employee Performance Report</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                .header { text-align: center; margin-bottom: 30px; }
                .section { margin-bottom: 25px; }
                .section h2 { color: #333; border-bottom: 2px solid #007bff; padding-bottom: 5px; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f2f2f2; }
                .stats { display: flex; justify-content: space-around; margin: 20px 0; }
                .stat-box { background: #f8f9fa; padding: 15px; border-radius: 5px; text-align: center; }
                .stat-number { font-size: 24px; font-weight: bold; color: #007bff; }
                .stat-label { color: #666; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>Employee Performance Report</h1>
                <p>Generated on: ' . date('Y-m-d H:i:s') . '</p>
            </div>

            <div class="section">
                <h2>Employee Information</h2>
                <table>
                    <tr><th>Name</th><td>' . $employee->employee_name . '</td></tr>
                    <tr><th>Email</th><td>' . $employee->email . '</td></tr>
                    <tr><th>Phone</th><td>' . $employee->phone . '</td></tr>
                    <tr><th>Booth</th><td>' . $employee->booth?->booth_name . '</td></tr>
                    <tr><th>Location</th><td>' . $this->getLocationPath($employee) . '</td></tr>
                </table>
            </div>

            <div class="section">
                <h2>Performance Summary</h2>
                <div class="stats">
                    <div class="stat-box">
                        <div class="stat-number">' . $responses->count() . '</div>
                        <div class="stat-label">Total Responses</div>
                    </div>
                    <div class="stat-box">
                        <div class="stat-number">' . count($formStats) . '</div>
                        <div class="stat-label">Forms Used</div>
                    </div>
                    <div class="stat-box">
                        <div class="stat-number">' . ($dateFrom && $dateTo ? count($dailyStats) : 0) . '</div>
                        <div class="stat-label">Active Days</div>
                    </div>
                </div>
            </div>';

        if (!empty($formStats)) {
            $html .= '
            <div class="section">
                <h2>Form Performance</h2>
                <table>
                    <tr><th>Form Name</th><th>Responses</th></tr>';
            foreach ($formStats as $stat) {
                $html .= '<tr><td>' . $stat['name'] . '</td><td>' . $stat['count'] . '</td></tr>';
            }
            $html .= '</table></div>';
        }

        if (!empty($dailyStats)) {
            $html .= '
            <div class="section">
                <h2>Daily Performance</h2>
                <table>
                    <tr><th>Date</th><th>Responses</th></tr>';
            foreach ($dailyStats as $stat) {
                $html .= '<tr><td>' . $stat['date'] . '</td><td>' . $stat['count'] . '</td></tr>';
            }
            $html .= '</table></div>';
        }

        $html .= '
            <div class="section">
                <h2>Respondent Details (Total: ' . $responses->count() . ')</h2>
                <table>
                    <tr>
                        <th>Date</th>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Form</th>
                        <th>Booth</th>
                        <th>Location</th>
                    </tr>';

        foreach ($responses as $response) {
            $locationParts = [];
            if ($response->lokSabha?->loksabha_name) { $locationParts[] = $response->lokSabha->loksabha_name; }
            if ($response->vidhanSabha?->vidhansabha_name) { $locationParts[] = $response->vidhanSabha->vidhansabha_name; }
            if ($response->block?->block_name) { $locationParts[] = $response->block->block_name; }
            if ($response->panchayat?->panchayat_name) { $locationParts[] = $response->panchayat->panchayat_name; }
            if ($response->village?->village_name) { $locationParts[] = $response->village->village_name; }
            $location = implode(' > ', $locationParts);

            $html .= '<tr>
                <td>' . ($response->created_at?->format('Y-m-d') ?? '') . '</td>
                <td>' . ($response->name ?? '') . '</td>
                <td>' . ($response->phone ?? '') . '</td>
                <td>' . ($response->form?->name ?? '') . '</td>
                <td>' . ($response->booth?->booth_name ?? '') . '</td>
                <td>' . $location . '</td>
            </tr>';
        }
        
        $html .= '</table></div></body></html>';

        return $html;
    }

    /**
     * Get location path for employee
     */
    private function getLocationPath($employee): string
    {
        $path = [];
        
        if ($employee->booth?->village?->panchayat?->block?->vidhanSabha?->lokSabha) {
            $lokSabha = $employee->booth->village->panchayat->block->vidhanSabha->lokSabha->loksabha_name;
            $vidhanSabha = $employee->booth->village->panchayat->block->vidhanSabha->vidhansabha_name;
            $block = $employee->booth->village->panchayat->block->block_name;
            $panchayat = $employee->booth->village->panchayat->panchayat_name;
            $village = $employee->booth->village->village_name;
            $booth = $employee->booth->booth_name;
            
            $path = [$lokSabha, $vidhanSabha, $block, $panchayat, $village, $booth];
        }
        
        return implode(' > ', $path);
    }
}
