<?php

namespace App\Http\Controllers;

use App\Models\Team;
use App\Models\TeamEmployee;
use App\Http\Resources\EmployeeResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TeamController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Team::query()->latest();

        $userOnly = (string) $request->query('user_only', '0') === '1';
        if ($userOnly) {
            $user = $request->user();
            $employeeId = $user?->employee_id;

            if ($employeeId) {
                $query->where(function ($q) use ($employeeId) {
                    $q->where('leader_employee_id', $employeeId)
                        ->orWhereIn('id', function ($sub) use ($employeeId) {
                            $sub->select('team_id')
                                ->from((new TeamEmployee())->getTable())
                                ->where('employee_id', $employeeId);
                        });
                });
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        $teams = $query->paginate(10);

        return response()->json([
            'teams' => $teams->items(),
            'pagination' => [
                'total' => $teams->total(),
                'per_page' => $teams->perPage(),
                'current_page' => $teams->currentPage(),
                'last_page' => $teams->lastPage(),
                'from' => $teams->firstItem(),
                'to' => $teams->lastItem(),
                'has_more_pages' => $teams->hasMorePages(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'team_name' => ['required', 'string', 'max:255'],
            'leader_employee_id' => ['nullable', 'integer', 'exists:employees,id'],
            'status' => ['sometimes', 'string', 'max:255'],
        ]);

        if (!isset($validated['status'])) {
            $validated['status'] = '1';
        }

        // Set default leader to current user's employee if available
        if (empty($validated['leader_employee_id'])) {
            $validated['leader_employee_id'] = $request->user()?->employee_id;
        }

        $team = Team::create($validated);

        return response()->json([
            'message' => 'Team created successfully',
            'team' => $team,
        ], 201);
    }

    public function show(Team $team): JsonResponse
    {
        return response()->json([
            'team' => $team,
        ]);
    }

    public function update(Request $request, Team $team): JsonResponse
    {
        $user = $request->user();
        $isAdmin = $user?->isAdmin() ?? false;
        $isLeader = $user && $user->employee_id && (string) $team->leader_employee_id === (string) $user->employee_id;
        if (!$isAdmin && !$isLeader) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $validated = $request->validate([
            'team_name' => ['sometimes', 'required', 'string', 'max:255'],
            'leader_employee_id' => ['nullable', 'integer', 'exists:employees,id'],
            'status' => ['sometimes', 'string', 'max:255'],
        ]);

        $team->update($validated);

        return response()->json([
            'message' => 'Team updated successfully',
            'team' => $team,
        ]);
    }

    public function destroy(Request $request, Team $team): JsonResponse
    {
        $user = $request->user();
        $isAdmin = $user?->isAdmin() ?? false;
        $isLeader = $user && $user->employee_id && (string) $team->leader_employee_id === (string) $user->employee_id;
        if (!$isAdmin && !$isLeader) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $team->delete();

        return response()->json([
            'message' => 'Team deleted successfully',
        ]);
    }

    public function myTeams(Request $request): JsonResponse
    {
        $user = $request->user();
        $employeeId = $user?->employee_id;

        if (!$employeeId) {
            return response()->json([
                'teams' => [],
                'message' => 'No employee linked to the authenticated user.',
            ]);
        }

        $teams = Team::with(['leader', 'employees', 'vidhanConnects.lokSabha', 'vidhanConnects.vidhanSabha'])
            ->where('leader_employee_id', $employeeId)
            ->orWhereIn('id', function ($q) use ($employeeId) {
                $q->select('team_id')
                    ->from((new TeamEmployee())->getTable())
                    ->where('employee_id', $employeeId);
            })
            ->orderByDesc('id')
            ->get();

        $formatted = $teams->map(function (Team $team) {
            return [
                'id' => $team->id,
                'team_name' => $team->team_name,
                'status' => $team->status,
                'leader' => $team->leader ? new EmployeeResource($team->leader) : null,
                'employees' => EmployeeResource::collection($team->employees),
                'vidhan_connects' => $team->vidhanConnects, // raw for now
                'created_at' => $team->created_at,
                'updated_at' => $team->updated_at,
            ];
        });

        return response()->json([
            'teams' => $formatted,
        ]);
    }
}


