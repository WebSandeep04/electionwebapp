<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RespondentResource extends JsonResource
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
            'name' => $this->name,
            'father_name' => $this->father_name,
            'phone' => $this->phone,
            'email' => $this->email,
            'gender' => $this->gender,
            'date_of_birth' => $this->date_of_birth?->format('Y-m-d'),
            'age' => $this->age,
            'address' => $this->address,
            
            // IDs
            'caste_category_id' => $this->caste_category_id,
            'caste_id' => $this->caste_id,
            'education_id' => $this->education_id,
            'loksabha_id' => $this->loksabha_id,
            'vidhansabha_id' => $this->vidhansabha_id,
            'block_id' => $this->block_id,
            'panchayat_choosing_id' => $this->panchayat_choosing_id,
            'panchayat_id' => $this->panchayat_id,
            'village_choosing_id' => $this->village_choosing_id,
            'village_id' => $this->village_id,
            'booth_id' => $this->booth_id,
            'form_id' => $this->form_id,
            'employee_id' => $this->employee_id,
            
            // Relationships (when loaded)
            'caste_category' => $this->whenLoaded('casteCategory'),
            'caste' => $this->whenLoaded('caste'),
            'education' => $this->whenLoaded('education'),
            'lok_sabha' => $this->whenLoaded('lokSabha'),
            'vidhan_sabha' => $this->whenLoaded('vidhanSabha'),
            'block' => $this->whenLoaded('block'),
            'panchayat_choosing' => $this->whenLoaded('panchayatChoosing'),
            'panchayat' => $this->whenLoaded('panchayat'),
            'village_choosing' => $this->whenLoaded('villageChoosing'),
            'village' => $this->whenLoaded('village'),
            'booth' => $this->whenLoaded('booth'),
            'form' => $this->whenLoaded('form'),
            'employee' => $this->whenLoaded('employee'),
            
            // Form responses
            'form_responses' => $this->form_responses,
            
            // Status & Notes
            'status' => $this->status,
            'notes' => $this->notes,
            
            // Timestamps
            'created_at' => $this->created_at?->format('Y-m-d H:i:s'),
            'updated_at' => $this->updated_at?->format('Y-m-d H:i:s'),
        ];
    }
}

