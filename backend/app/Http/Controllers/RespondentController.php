<?php

namespace App\Http\Controllers;

use App\Http\Requests\RespondentStoreRequest;
use App\Http\Requests\RespondentUpdateRequest;
use App\Http\Resources\RespondentResource;
use App\Models\Respondent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RespondentController extends Controller
{
    /**
     * Display a listing of respondents with filters and pagination
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = (int) min(max((int) $request->query('per_page', 10), 1), 100);
        $query = Respondent::query();

        // Search by name or phone
        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('father_name', 'like', "%{$search}%");
            });
        }

        // Filter by location hierarchy
        $locationFilters = [
            'loksabha_id', 'vidhansabha_id', 'block_id', 
            'panchayat_id', 'village_id', 'booth_id'
        ];
        foreach ($locationFilters as $filter) {
            if ($value = $request->query($filter)) {
                $query->where($filter, $value);
            }
        }

        // Filter by caste, education, gender
        if ($casteId = $request->query('caste_id')) {
            $query->where('caste_id', $casteId);
        }
        if ($categoryId = $request->query('caste_category_id')) {
            $query->where('caste_category_id', $categoryId);
        }
        if ($educationId = $request->query('education_id')) {
            $query->where('education_id', $educationId);
        }
        if ($gender = $request->query('gender')) {
            $query->where('gender', $gender);
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($employeeId = $request->query('employee_id')) {
            $query->where('employee_id', $employeeId);
        }
        if ($formId = $request->query('form_id')) {
            $query->where('form_id', $formId);
        }

        // Sorting
        $sortBy = $request->query('sort_by', 'created_at');
        $sortOrder = $request->query('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Eager load relationships
        $query->with([
            'casteCategory', 'caste', 'education',
            'lokSabha', 'vidhanSabha', 'block',
            'panchayatChoosing', 'panchayat',
            'villageChoosing', 'village', 'booth',
            'form', 'employee'
        ]);

        $respondents = $query->paginate($perPage);

        return response()->json([
            'respondents' => RespondentResource::collection($respondents->items()),
            'pagination' => [
                'total' => $respondents->total(),
                'per_page' => $respondents->perPage(),
                'current_page' => $respondents->currentPage(),
                'last_page' => $respondents->lastPage(),
                'from' => $respondents->firstItem(),
                'to' => $respondents->lastItem(),
                'has_more_pages' => $respondents->hasMorePages(),
            ],
        ]);
    }

    /**
     * Store a newly created respondent
     */
    public function store(RespondentStoreRequest $request): JsonResponse
    {
        $data = $request->validated();
        
        // Auto-populate panchayat_choosing_id and village_choosing_id based on booth assignment
        if (isset($data['booth_id'])) {
            $booth = \App\Models\Booth::find($data['booth_id']);
            if ($booth) {
                // Auto-populate choosing IDs from booth if not provided
                if (!isset($data['panchayat_choosing_id']) && $booth->panchayat_choosing_id) {
                    $data['panchayat_choosing_id'] = $booth->panchayat_choosing_id;
                }
                if (!isset($data['village_choosing_id']) && $booth->village_choosing_id) {
                    $data['village_choosing_id'] = $booth->village_choosing_id;
                }
            }
        }
        
        $respondent = Respondent::create($data);

        return response()->json([
            'message' => 'Respondent created successfully',
            'respondent' => new RespondentResource($respondent->load([
                'casteCategory', 'caste', 'education',
                'lokSabha', 'vidhanSabha', 'block',
                'panchayatChoosing', 'panchayat',
                'villageChoosing', 'village', 'booth',
                'form', 'employee'
            ])),
        ], 201);
    }

    /**
     * Display the specified respondent
     */
    public function show(Respondent $respondent): JsonResponse
    {
        $respondent->load([
            'casteCategory', 'caste', 'education',
            'lokSabha', 'vidhanSabha', 'block',
            'panchayatChoosing', 'panchayat',
            'villageChoosing', 'village', 'booth',
            'form', 'employee'
        ]);

        return response()->json([
            'respondent' => new RespondentResource($respondent),
        ]);
    }

    /**
     * Update the specified respondent
     */
    public function update(RespondentUpdateRequest $request, Respondent $respondent): JsonResponse
    {
        $data = $request->validated();
        
        // Auto-populate panchayat_choosing_id and village_choosing_id based on booth assignment
        if (isset($data['booth_id'])) {
            $booth = \App\Models\Booth::find($data['booth_id']);
            if ($booth) {
                // Auto-populate choosing IDs from booth if not provided
                if (!isset($data['panchayat_choosing_id']) && $booth->panchayat_choosing_id) {
                    $data['panchayat_choosing_id'] = $booth->panchayat_choosing_id;
                }
                if (!isset($data['village_choosing_id']) && $booth->village_choosing_id) {
                    $data['village_choosing_id'] = $booth->village_choosing_id;
                }
            }
        }
        
        $respondent->update($data);

        return response()->json([
            'message' => 'Respondent updated successfully',
            'respondent' => new RespondentResource($respondent->load([
                'casteCategory', 'caste', 'education',
                'lokSabha', 'vidhanSabha', 'block',
                'panchayatChoosing', 'panchayat',
                'villageChoosing', 'village', 'booth',
                'form', 'employee'
            ])),
        ]);
    }

    /**
     * Remove the specified respondent
     */
    public function destroy(Respondent $respondent): JsonResponse
    {
        $respondent->delete();

        return response()->json([
            'message' => 'Respondent deleted successfully',
        ]);
    }

    /**
     * Bulk delete respondents
     */
    public function bulkDestroy(Request $request): JsonResponse
    {
        $ids = $request->input('ids', []);
        
        if (empty($ids)) {
            return response()->json([
                'message' => 'No respondent IDs provided',
            ], 422);
        }

        Respondent::whereIn('id', $ids)->delete();

        return response()->json([
            'message' => count($ids) . ' respondent(s) deleted successfully',
        ]);
    }

    /**
     * Export respondents to Excel/CSV
     */
    public function export(Request $request): JsonResponse
    {
        // This is a placeholder - you can implement Excel export using Laravel Excel package
        return response()->json([
            'message' => 'Export functionality - to be implemented',
        ]);
    }
}

