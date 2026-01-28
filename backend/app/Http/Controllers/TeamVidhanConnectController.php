<?php

namespace App\Http\Controllers;

use App\Models\TeamVidhanConnect;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TeamVidhanConnectController extends Controller
{
    public function index(): JsonResponse
    {
        $items = TeamVidhanConnect::with(['lokSabha', 'vidhanSabha'])
            ->latest()
            ->paginate(10);

        return response()->json([
            'team_vidhan_connect' => $items->items(),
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
            'loksabha_id' => ['nullable', 'integer', 'exists:lok_sabhas,id'],
            'vidhansabha_id' => ['nullable', 'integer', 'exists:vidhan_sabhas,id'],
        ]);

        $record = TeamVidhanConnect::create($validated);
        $record->load(['lokSabha', 'vidhanSabha']);

        return response()->json([
            'message' => 'Team-Vidhan connect created successfully',
            'team_vidhan_connect' => $record,
        ], 201);
    }

    public function show(TeamVidhanConnect $team_vidhan_connect): JsonResponse
    {
        $team_vidhan_connect->load(['lokSabha', 'vidhanSabha']);
        
        return response()->json([
            'team_vidhan_connect' => $team_vidhan_connect,
        ]);
    }

    public function update(Request $request, TeamVidhanConnect $team_vidhan_connect): JsonResponse
    {
        $validated = $request->validate([
            'team_id' => ['sometimes', 'required', 'integer', 'exists:teams,id'],
            'loksabha_id' => ['nullable', 'integer', 'exists:lok_sabhas,id'],
            'vidhansabha_id' => ['nullable', 'integer', 'exists:vidhan_sabhas,id'],
        ]);

        $team_vidhan_connect->update($validated);
        $team_vidhan_connect->load(['lokSabha', 'vidhanSabha']);

        return response()->json([
            'message' => 'Team-Vidhan connect updated successfully',
            'team_vidhan_connect' => $team_vidhan_connect,
        ]);
    }

    public function destroy(TeamVidhanConnect $team_vidhan_connect): JsonResponse
    {
        $team_vidhan_connect->delete();

        return response()->json([
            'message' => 'Team-Vidhan connect deleted successfully',
        ]);
    }
}


