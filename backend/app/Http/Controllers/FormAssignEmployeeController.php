<?php

namespace App\Http\Controllers;

use App\Http\Requests\FormAssignEmployeeStoreRequest;
use App\Http\Requests\FormAssignEmployeeUpdateRequest;
use App\Http\Resources\FormAssignEmployeeResource;
use App\Models\FormAssignEmployee;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FormAssignEmployeeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = (int) min(max((int) $request->query('per_page', 10), 1), 100);
        $query = FormAssignEmployee::query();
        if ($employeeId = $request->query('employee_id')) {
            $query->where('employee_id', $employeeId);
        }
        if ($formId = $request->query('form_id')) {
            $query->where('form_id', $formId);
        }
        $items = $query->latest('assign_id')->paginate($perPage);
        return response()->json([
            'assignments' => FormAssignEmployeeResource::collection($items->items()),
            'pagination' => [
                'total' => $items->total(),
                'per_page' => $items->perPage(),
                'current_page' => $items->currentPage(),
                'last_page' => $items->lastPage(),
                'from' => $items->firstItem(),
                'to' => $items->lastItem(),
                'has_more_pages' => $items->hasMorePages(),
            ],
        ]);
    }

    public function store(FormAssignEmployeeStoreRequest $request): JsonResponse
    {
        $item = FormAssignEmployee::create($request->validated());
        return response()->json([
            'message' => 'Form assigned to employee successfully',
            'assignment' => new FormAssignEmployeeResource($item),
        ], 201);
    }

    public function show(int $assign_id): JsonResponse
    {
        $item = FormAssignEmployee::findOrFail($assign_id);
        return response()->json([
            'assignment' => new FormAssignEmployeeResource($item),
        ]);
    }

    public function update(FormAssignEmployeeUpdateRequest $request, int $assign_id): JsonResponse
    {
        $item = FormAssignEmployee::findOrFail($assign_id);
        $item->update($request->validated());
        return response()->json([
            'message' => 'Assignment updated successfully',
            'assignment' => new FormAssignEmployeeResource($item),
        ]);
    }

    public function destroy(int $assign_id): JsonResponse
    {
        $item = FormAssignEmployee::findOrFail($assign_id);
        $item->delete();
        return response()->json(['message' => 'deleted']);
    }
}


