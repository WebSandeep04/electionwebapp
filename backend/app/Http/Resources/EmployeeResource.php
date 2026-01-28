<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EmployeeResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'employee_type_id' => $this->employee_type_id,
            'emp_name' => $this->emp_name,
            'emp_email' => $this->emp_email,
            'emp_phone' => $this->emp_phone,
            'emp_address' => $this->emp_address,
            'emp_wages' => $this->emp_wages,
            'formatted_wages' => $this->formatted_wages,
            'emp_date' => $this->emp_date,
            'is_active' => $this->is_active,
            'emp_code' => $this->emp_code,
            'emp_designation' => $this->emp_designation,
            'joining_date' => $this->joining_date,
            'termination_date' => $this->termination_date,
            'emp_status' => $this->emp_status,
            'loksabha_id' => $this->loksabha_id,
            'vidhansabha_id' => $this->vidhansabha_id,
            'block_id' => $this->block_id,
            'panchayat_id' => $this->panchayat_id,
            'village_choosing_id' => $this->village_choosing_id,
            'village_id' => $this->village_id,
            'booth_id' => $this->booth_id,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'employee_type' => $this->whenLoaded('employeeType', function () {
                return new EmployeeTypeResource($this->employeeType);
            }),
            'documents' => $this->whenLoaded('documents', function () {
                return EmployeeDocumentResource::collection($this->documents);
            }),
            // Location hierarchy relationships
            'lokSabha' => $this->whenLoaded('lokSabha', function () {
                return new LokSabhaResource($this->lokSabha);
            }),
            'vidhanSabha' => $this->whenLoaded('vidhanSabha', function () {
                return new VidhanSabhaResource($this->vidhanSabha);
            }),
            'block' => $this->whenLoaded('block', function () {
                return new BlockResource($this->block);
            }),
            'panchayat' => $this->whenLoaded('panchayat', function () {
                return new PanchayatResource($this->panchayat);
            }),
            'village' => $this->whenLoaded('village', function () {
                return new VillageResource($this->village);
            }),
            'booth' => $this->whenLoaded('booth', function () {
                return new BoothResource($this->booth);
            }),
            'villageChoosing' => $this->whenLoaded('villageChoosing', function () {
                return new VillageChoosingResource($this->villageChoosing);
            }),
        ];
    }
}
