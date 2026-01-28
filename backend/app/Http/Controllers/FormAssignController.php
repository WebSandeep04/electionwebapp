<?php

namespace App\Http\Controllers;

use App\Http\Requests\FormAssignStoreRequest;
use App\Http\Requests\FormAssignUpdateRequest;
use App\Http\Resources\FormAssignResource;
use App\Models\FormAssign;
use App\Models\LokSabha;
use App\Models\VidhanSabha;
use App\Models\Block;
use App\Models\Panchayat;
use App\Models\Village;
use App\Models\Booth;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FormAssignController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = (int) min(max((int) $request->query('per_page', 10), 1), 100);
        $query = FormAssign::query();

        $filters = [
            'loksabha_id', 'vidhansabha_id', 'block_id', 'panchayat_id', 'village_choosing', 'village_id', 'booth_id', 'form_id'
        ];
        foreach ($filters as $field) {
            if ($value = $request->query($field)) {
                $query->where($field, $value);
            }
        }

        $items = $query->with(['form.questions.options', 'booth', 'village', 'panchayat', 'block', 'vidhanSabha', 'lokSabha'])->latest()->paginate($perPage);

        return response()->json([
            'form_assigns' => FormAssignResource::collection($items->items()),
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

    public function store(FormAssignStoreRequest $request): JsonResponse
    {
        $item = FormAssign::create($request->validated());
        return response()->json([
            'message' => 'Form assignment created successfully',
            'form_assign' => new FormAssignResource($item),
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $item = FormAssign::findOrFail($id);
        return response()->json([
            'form_assign' => new FormAssignResource($item),
        ]);
    }

    public function update(FormAssignUpdateRequest $request, int $id): JsonResponse
    {
        $item = FormAssign::findOrFail($id);
        $item->update($request->validated());
        return response()->json([
            'message' => 'Form assignment updated successfully',
            'form_assign' => new FormAssignResource($item),
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $item = FormAssign::findOrFail($id);
        $item->delete();
        return response()->json(['message' => 'deleted']);
    }

    public function assignBoothToForm(Request $request, int $formId): JsonResponse
    {
        $validated = $request->validate([
            'booth_id' => ['nullable', 'integer', 'exists:booths,id'],
            'loksabha_id' => ['nullable', 'integer', 'exists:lok_sabhas,id'],
            'vidhansabha_id' => ['nullable', 'integer', 'exists:vidhan_sabhas,id'],
            'block_id' => ['nullable', 'integer', 'exists:blocks,id'],
            'panchayat_id' => ['nullable', 'integer', 'exists:panchayats,id'],
            'village_choosing' => ['nullable', 'integer', 'exists:village_choosings,id'],
            'village_id' => ['nullable', 'integer', 'exists:villages,id'],
        ]);

        $payload = array_merge($validated, [
            'form_id' => (string) $formId,
        ]);

        $item = FormAssign::firstOrCreate([
            'form_id' => $payload['form_id'],
            'booth_id' => $payload['booth_id'] ?? null,
        ], $payload);

        return response()->json([
            'message' => 'Booth assigned to form successfully',
            'form_assign' => new FormAssignResource($item),
        ], 201);
    }

    public function assignFormToHierarchy(Request $request, int $formId): JsonResponse
    {
        $validated = $request->validate([
            'loksabha_id' => ['nullable', 'integer', 'exists:lok_sabhas,id'],
            'vidhansabha_id' => ['nullable', 'integer', 'exists:vidhan_sabhas,id'],
            'block_id' => ['nullable', 'integer', 'exists:blocks,id'],
            'panchayat_id' => ['nullable', 'integer', 'exists:panchayats,id'],
            'panchayat_choosing' => ['nullable', 'integer', 'exists:panchayat_choosings,id'],
            'village_choosing' => ['nullable', 'integer', 'exists:village_choosings,id'],
            'village_id' => ['nullable', 'integer', 'exists:villages,id'],
            'booth_id' => ['nullable', 'integer', 'exists:booths,id'],
        ]);

        $assignments = [];

        DB::transaction(function () use ($validated, $formId, &$assignments) {
            // If only loksabha_id is provided, assign to all related records
            if ($validated['loksabha_id'] && !$validated['vidhansabha_id'] && !$validated['block_id'] && !$validated['panchayat_id'] && !$validated['village_id'] && !$validated['booth_id']) {
                $loksabha = LokSabha::with(['vidhanSabhas.blocks.panchayats.villages.booths'])->find($validated['loksabha_id']);
                
                if ($loksabha) {
                    // Assign to all booths under this loksabha
                    foreach ($loksabha->vidhanSabhas as $vidhanSabha) {
                        foreach ($vidhanSabha->blocks as $block) {
                            foreach ($block->panchayats as $panchayat) {
                                foreach ($panchayat->villages as $village) {
                                    foreach ($village->booths as $booth) {
                                        $assignment = FormAssign::firstOrCreate([
                                            'form_id' => $formId,
                                            'loksabha_id' => $loksabha->id,
                                            'vidhansabha_id' => $vidhanSabha->id,
                                            'block_id' => $block->id,
                                            'panchayat_id' => $panchayat->id,
                                            'panchayat_choosing' => $panchayat->panchayat_choosing_id,
                                            'village_choosing' => $village->village_choosing_id,
                                            'village_id' => $village->id,
                                            'booth_id' => $booth->id,
                                        ]);
                                        $assignments[] = $assignment;
                                    }
                                }
                            }
                        }
                    }
                }
            }
            // If vidhansabha_id is provided, assign to all related records under it
            elseif ($validated['vidhansabha_id'] && !$validated['block_id'] && !$validated['panchayat_id'] && !$validated['village_id'] && !$validated['booth_id']) {
                $vidhanSabha = VidhanSabha::with(['blocks.panchayats.villages.booths'])->find($validated['vidhansabha_id']);
                
                if ($vidhanSabha) {
                    foreach ($vidhanSabha->blocks as $block) {
                        foreach ($block->panchayats as $panchayat) {
                            foreach ($panchayat->villages as $village) {
                                foreach ($village->booths as $booth) {
                                    $assignment = FormAssign::firstOrCreate([
                                        'form_id' => $formId,
                                        'loksabha_id' => $vidhanSabha->loksabha_id,
                                        'vidhansabha_id' => $vidhanSabha->id,
                                        'block_id' => $block->id,
                                        'panchayat_id' => $panchayat->id,
                                        'panchayat_choosing' => $panchayat->panchayat_choosing_id,
                                        'village_choosing' => $village->village_choosing_id,
                                        'village_id' => $village->id,
                                        'booth_id' => $booth->id,
                                    ]);
                                    $assignments[] = $assignment;
                                }
                            }
                        }
                    }
                }
            }
            // If block_id is provided, assign to all related records under it
            elseif ($validated['block_id'] && !$validated['panchayat_id'] && !$validated['village_id'] && !$validated['booth_id']) {
                $block = Block::with(['panchayats.villages.booths'])->find($validated['block_id']);
                
                if ($block) {
                    foreach ($block->panchayats as $panchayat) {
                        foreach ($panchayat->villages as $village) {
                            foreach ($village->booths as $booth) {
                                $assignment = FormAssign::firstOrCreate([
                                    'form_id' => $formId,
                                    'loksabha_id' => $block->loksabha_id,
                                    'vidhansabha_id' => $block->vidhansabha_id,
                                    'block_id' => $block->id,
                                    'panchayat_id' => $panchayat->id,
                                    'panchayat_choosing' => $panchayat->panchayat_choosing_id,
                                    'village_choosing' => $village->village_choosing_id,
                                    'village_id' => $village->id,
                                    'booth_id' => $booth->id,
                                ]);
                                $assignments[] = $assignment;
                            }
                        }
                    }
                }
            }
            // If panchayat_id is provided, assign to all related records under it
            elseif ($validated['panchayat_id'] && !$validated['village_id'] && !$validated['booth_id']) {
                $panchayat = Panchayat::with(['villages.booths'])->find($validated['panchayat_id']);
                
                if ($panchayat) {
                    foreach ($panchayat->villages as $village) {
                        foreach ($village->booths as $booth) {
                            $assignment = FormAssign::firstOrCreate([
                                'form_id' => $formId,
                                'loksabha_id' => $panchayat->loksabha_id,
                                'vidhansabha_id' => $panchayat->vidhansabha_id,
                                'block_id' => $panchayat->block_id,
                                'panchayat_id' => $panchayat->id,
                                'panchayat_choosing' => $panchayat->panchayat_choosing_id,
                                'village_choosing' => $village->village_choosing_id,
                                'village_id' => $village->id,
                                'booth_id' => $booth->id,
                            ]);
                            $assignments[] = $assignment;
                        }
                    }
                }
            }
            // If village_id is provided, assign to all related records under it
            elseif ($validated['village_id'] && !$validated['booth_id']) {
                $village = Village::with(['booths'])->find($validated['village_id']);
                
                if ($village) {
                    foreach ($village->booths as $booth) {
                        $assignment = FormAssign::firstOrCreate([
                            'form_id' => $formId,
                            'loksabha_id' => $village->loksabha_id,
                            'vidhansabha_id' => $village->vidhansabha_id,
                            'block_id' => $village->block_id,
                            'panchayat_id' => $village->panchayat_id,
                            'panchayat_choosing' => $booth->panchayat_choosing_id,
                            'village_choosing' => $village->village_choosing_id,
                            'village_id' => $village->id,
                            'booth_id' => $booth->id,
                        ]);
                        $assignments[] = $assignment;
                    }
                }
            }
            // If booth_id is provided, assign only to that specific booth
            elseif ($validated['booth_id']) {
                $booth = Booth::find($validated['booth_id']);
                
                if ($booth) {
                    $assignment = FormAssign::firstOrCreate([
                        'form_id' => $formId,
                        'loksabha_id' => $booth->loksabha_id,
                        'vidhansabha_id' => $booth->vidhansabha_id,
                        'block_id' => $booth->block_id,
                        'panchayat_id' => $booth->panchayat_id,
                        'panchayat_choosing' => $booth->panchayat_choosing_id,
                        'village_choosing' => $booth->village_choosing_id,
                        'village_id' => $booth->village_id,
                        'booth_id' => $booth->id,
                    ]);
                    $assignments[] = $assignment;
                }
            }
        });

        return response()->json([
            'message' => 'Form assigned to hierarchy successfully',
            'assignments_count' => count($assignments),
            'assignments' => FormAssignResource::collection($assignments),
        ], 201);
    }

    /**
     * Get forms assigned to the current authenticated user's booth
     */
    public function getUserBoothForms(Request $request): JsonResponse
    {
        $user = $request->user();
        
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        // Get user's employee record
        $employee = $user->employee;
        
        if (!$employee || !$employee->booth_id) {
            return response()->json([
                'message' => 'No booth assigned to user',
                'form_assigns' => [],
                'pagination' => [
                    'total' => 0,
                    'per_page' => 10,
                    'current_page' => 1,
                    'last_page' => 1,
                    'from' => null,
                    'to' => null,
                    'has_more_pages' => false,
                ],
            ]);
        }

        $perPage = (int) min(max((int) $request->query('per_page', 10), 1), 100);
        
        // Get form assignments for user's booth
        $query = FormAssign::with(['form'])
            ->where('booth_id', $employee->booth_id)
            ->latest();

        $items = $query->paginate($perPage);

        return response()->json([
            'form_assigns' => FormAssignResource::collection($items->items()),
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
}


