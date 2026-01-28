<?php

namespace App\Http\Controllers;

use App\Models\TeamEmployee;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TeamEmployeeController extends Controller
{
    public function index(): JsonResponse
    {
        $items = TeamEmployee::query()->latest()->paginate(10);

        return response()->json([
            'team_employees' => $items->items(),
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

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'team_id' => ['required', 'integer', 'exists:teams,id'],
            'employee_id' => ['required', 'integer', 'exists:employees,id'],
        ]);

        $teamEmployee = TeamEmployee::create($validated);

        return response()->json([
            'message' => 'Team employee added successfully',
            'team_employee' => $teamEmployee,
        ], 201);
    }

    public function show(TeamEmployee $team_employee): JsonResponse
    {
        return response()->json([
            'team_employee' => $team_employee,
        ]);
    }

    public function update(Request $request, TeamEmployee $team_employee): JsonResponse
    {
        $validated = $request->validate([
            'team_id' => ['sometimes', 'required', 'integer', 'exists:teams,id'],
            'employee_id' => ['sometimes', 'required', 'integer', 'exists:employees,id'],
        ]);

        $team_employee->update($validated);

        return response()->json([
            'message' => 'Team employee updated successfully',
            'team_employee' => $team_employee,
        ]);
    }

    public function destroy(TeamEmployee $team_employee): JsonResponse
    {
        $team_employee->delete();

        return response()->json([
            'message' => 'Team employee removed successfully',
        ]);
    }
}


