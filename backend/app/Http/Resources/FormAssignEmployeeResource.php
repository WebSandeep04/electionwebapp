<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FormAssignEmployeeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'assign_id' => $this->assign_id,
            'employee_id' => $this->employee_id,
            'form_id' => $this->form_id,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}


