<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class FormAssignUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // keep form_id immutable; allow updating hierarchy fields only
            'form_id' => ['prohibited'],
            'loksabha_id' => ['nullable', 'integer', 'exists:lok_sabhas,id'],
            'vidhansabha_id' => ['nullable', 'integer', 'exists:vidhan_sabhas,id'],
            'block_id' => ['nullable', 'integer', 'exists:blocks,id'],
            'panchayat_id' => ['nullable', 'integer', 'exists:panchayats,id'],
            'panchayat_choosing' => ['nullable', 'integer', 'exists:panchayat_choosings,id'],
            'village_choosing' => ['nullable', 'integer', 'exists:village_choosings,id'],
            'village_id' => ['nullable', 'integer', 'exists:villages,id'],
            'booth_id' => ['nullable', 'integer', 'exists:booths,id'],
        ];
    }
}


