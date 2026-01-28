<?php

namespace App\Http\Controllers;

use App\Models\FormResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;

class FormResponseController extends Controller
{
    public function index(Request $request)
    {
        $perPage = (int) min(max((int) $request->query('per_page', 10), 1), 100);
        
        // If employee_id is provided, fetch from respondents table instead
        if ($request->has('employee_id')) {
            return $this->getRespondentsByEmployee($request);
        }
        
        $query = FormResponse::with(['form', 'user']);
        
        // Filter by user_id if provided
        if ($request->has('user_id')) {
            $query->where('user_id', $request->integer('user_id'));
        }
        
        // Filter by form_id if provided
        if ($request->has('form_id')) {
            $query->where('form_id', $request->integer('form_id'));
        }
        
        // Search functionality
        if ($search = $request->query('search')) {
            $query->whereHas('form', function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%");
            })->orWhereHas('user', function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%");
            });
        }
        
        $responses = $query->latest()->paginate($perPage);
        
        return response()->json([
            'data' => $responses->items(),
            'pagination' => [
                'total' => $responses->total(),
                'per_page' => $responses->perPage(),
                'current_page' => $responses->currentPage(),
                'last_page' => $responses->lastPage(),
                'from' => $responses->firstItem(),
                'to' => $responses->lastItem(),
                'has_more_pages' => $responses->hasMorePages(),
            ],
        ]);
    }

    /**
     * Get respondents by employee ID
     */
    private function getRespondentsByEmployee(Request $request)
    {
        $perPage = (int) min(max((int) $request->query('per_page', 10), 1), 100);
        $employeeId = $request->integer('employee_id');
        
        $query = \App\Models\Respondent::with(['form', 'caste', 'education', 'booth.village.panchayat.block.vidhanSabha.lokSabha'])
            ->where('employee_id', $employeeId);
        
        // Filter by date range if provided
        if ($request->has('date_from') && $request->has('date_to')) {
            $query->whereBetween('created_at', [$request->date_from, $request->date_to]);
        }
        
        // Search functionality
        if ($search = $request->query('search')) {
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }
        
        $responses = $query->latest()->paginate($perPage);
        
        return response()->json([
            'data' => $responses->items(),
            'pagination' => [
                'total' => $responses->total(),
                'per_page' => $responses->perPage(),
                'current_page' => $responses->currentPage(),
                'last_page' => $responses->lastPage(),
                'from' => $responses->firstItem(),
                'to' => $responses->lastItem(),
                'has_more_pages' => $responses->hasMorePages(),
            ],
        ]);
    }

    public function show(FormResponse $formResponse)
    {
        $formResponse->load(['form', 'user']);
        return response()->json([
            'data' => $formResponse
        ]);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'form_id' => 'required|integer|exists:forms,id',
            'response_data' => 'nullable|array',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'The given data was invalid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $userId = Auth::id();

        $payload = $request->input('response_data', []);

        $formResponse = FormResponse::create([
            'form_id' => $request->integer('form_id'),
            'user_id' => $userId,
            'response_data' => $payload,
        ]);

        return response()->json([
            'message' => 'Form response saved successfully',
            'form_response' => $formResponse,
        ], 201);
    }

    public function update(Request $request, FormResponse $formResponse)
    {
        $validator = Validator::make($request->all(), [
            'form_id' => 'sometimes|integer|exists:forms,id',
            'response_data' => 'nullable|array',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'The given data was invalid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $request->only(['form_id', 'response_data']);
        $formResponse->update($data);

        return response()->json([
            'message' => 'Form response updated successfully',
            'form_response' => $formResponse,
        ]);
    }

    public function destroy(FormResponse $formResponse)
    {
        $formResponse->delete();

        return response()->json([
            'message' => 'Form response deleted successfully'
        ]);
    }
}


