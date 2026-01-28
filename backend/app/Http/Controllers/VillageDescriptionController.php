<?php

namespace App\Http\Controllers;

use App\Http\Resources\VillageDescriptionResource;
use App\Models\VillageDescription;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VillageDescriptionController extends Controller
{
	public function index(Request $request): JsonResponse
	{
		$query = VillageDescription::with([
			'lokSabha',
			'vidhanSabha',
			'block',
			'panchayat',
			'villageChoosing',
			'village'
		]);

		// Search by description
		if ($request->has('search')) {
			$search = $request->get('search');
			$query->where('description', 'like', "%{$search}%");
		}

		// Filter by various IDs
		if ($request->has('loksabha_id')) {
			$query->where('loksabha_id', $request->get('loksabha_id'));
		}

		if ($request->has('vidhansabha_id')) {
			$query->where('vidhansabha_id', $request->get('vidhansabha_id'));
		}

		if ($request->has('block_id')) {
			$query->where('block_id', $request->get('block_id'));
		}

		if ($request->has('panchayat_id')) {
			$query->where('panchayat_id', $request->get('panchayat_id'));
		}

		if ($request->has('village_id')) {
			$query->where('village_id', $request->get('village_id'));
		}

		// Sorting
		$sortBy = $request->get('sort_by', 'created_at');
		$sortOrder = $request->get('sort_order', 'desc');
		$query->orderBy($sortBy, $sortOrder);

		// Pagination
		$perPage = $request->get('per_page', 10);
		$descriptions = $query->paginate($perPage);

		return response()->json([
			'village_descriptions' => VillageDescriptionResource::collection($descriptions->items()),
			'pagination' => [
				'total' => $descriptions->total(),
				'per_page' => $descriptions->perPage(),
				'current_page' => $descriptions->currentPage(),
				'last_page' => $descriptions->lastPage(),
				'from' => $descriptions->firstItem(),
				'to' => $descriptions->lastItem(),
				'has_more_pages' => $descriptions->hasMorePages(),
			],
		]);
	}

	public function store(Request $request): JsonResponse
	{
		$validated = $request->validate([
			'loksabha_id' => 'nullable|exists:lok_sabhas,id',
			'vidhansabha_id' => 'nullable|exists:vidhan_sabhas,id',
			'block_id' => 'nullable|exists:blocks,id',
			'panchayat_id' => 'nullable|exists:panchayats,id',
			'village_choosing_id' => 'nullable|exists:village_choosings,id',
			'village_id' => 'nullable|exists:villages,id',
			'booth_id' => 'nullable|exists:booths,id',
			'description' => 'required|string',
		]);

		// Prepare data with defaults for required database fields
		$data = [
			'loksabha_id' => $validated['loksabha_id'] ?? 1, // Default to first Lok Sabha
			'vidhansabha_id' => $validated['vidhansabha_id'] ?? 1, // Default to first Vidhan Sabha
			'block_id' => $validated['block_id'] ?? 1, // Default to first Block
			'panchayat_id' => $validated['panchayat_id'] ?? 1, // Default to first Panchayat
			'village_choosing' => $validated['village_id'] ?? 1, // Map village_id to village_choosing field
			'village_id' => $validated['village_id'] ?? 1, // Default to first Village
			'description' => $validated['description'],
		];

		$description = VillageDescription::create($data);

		return response()->json([
			'data' => new VillageDescriptionResource($description->load([
				'lokSabha',
				'vidhanSabha',
				'block',
				'panchayat',
				'villageChoosing',
				'village'
			])),
			'message' => 'Village description created successfully'
		], 201);
	}

	public function show(VillageDescription $villageDescription): JsonResponse
	{
		return response()->json([
			'data' => new VillageDescriptionResource($villageDescription->load([
				'lokSabha',
				'vidhanSabha',
				'block',
				'panchayat',
				'villageChoosing',
				'village'
			]))
		]);
	}

	public function update(Request $request, VillageDescription $villageDescription): JsonResponse
	{
		$validated = $request->validate([
			'loksabha_id' => 'sometimes|nullable|exists:lok_sabhas,id',
			'vidhansabha_id' => 'sometimes|nullable|exists:vidhan_sabhas,id',
			'block_id' => 'sometimes|nullable|exists:blocks,id',
			'panchayat_id' => 'sometimes|nullable|exists:panchayats,id',
			'village_choosing_id' => 'sometimes|nullable|exists:village_choosings,id',
			'village_id' => 'sometimes|nullable|exists:villages,id',
			'booth_id' => 'sometimes|nullable|exists:booths,id',
			'description' => 'sometimes|required|string',
		]);

		// Prepare data with defaults for required database fields
		$data = [];
		if (isset($validated['loksabha_id'])) $data['loksabha_id'] = $validated['loksabha_id'] ?? 1;
		if (isset($validated['vidhansabha_id'])) $data['vidhansabha_id'] = $validated['vidhansabha_id'] ?? 1;
		if (isset($validated['block_id'])) $data['block_id'] = $validated['block_id'] ?? 1;
		if (isset($validated['panchayat_id'])) $data['panchayat_id'] = $validated['panchayat_id'] ?? 1;
		if (isset($validated['village_id'])) {
			$data['village_choosing'] = $validated['village_id'] ?? 1;
			$data['village_id'] = $validated['village_id'] ?? 1;
		}
		if (isset($validated['description'])) $data['description'] = $validated['description'];

		$villageDescription->update($data);

		return response()->json([
			'data' => new VillageDescriptionResource($villageDescription->load([
				'lokSabha',
				'vidhanSabha',
				'block',
				'panchayat',
				'villageChoosing',
				'village'
			])),
			'message' => 'Village description updated successfully'
		]);
	}

	public function destroy(VillageDescription $villageDescription): JsonResponse
	{
		$villageDescription->delete();

		return response()->json([
			'message' => 'Village description deleted successfully'
		]);
	}
}
