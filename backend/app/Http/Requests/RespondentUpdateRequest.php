<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RespondentUpdateRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        return [
            'name' => 'sometimes|required|string|max:255',
            'father_name' => 'nullable|string|max:255',
            'phone' => 'sometimes|required|string|max:15',
            'email' => 'nullable|email|max:255',
            'gender' => 'sometimes|required|in:male,female,other',
            'date_of_birth' => 'nullable|date',
            'age' => 'nullable|integer|min:0|max:150',
            'address' => 'nullable|string',
            'caste_category_id' => 'nullable|exists:caste_categories,id',
            'caste_id' => 'nullable|exists:castes,id',
            'education_id' => 'nullable|exists:educations,id',
            'loksabha_id' => 'nullable|exists:lok_sabhas,id',
            'vidhansabha_id' => 'nullable|exists:vidhan_sabhas,id',
            'block_id' => 'nullable|exists:blocks,id',
            'panchayat_choosing_id' => 'nullable|exists:panchayat_choosings,id',
            'panchayat_id' => 'nullable|exists:panchayats,id',
            'village_choosing_id' => 'nullable|exists:village_choosings,id',
            'village_id' => 'nullable|exists:villages,id',
            'booth_id' => 'nullable|exists:booths,id',
            'form_id' => 'nullable|exists:forms,id',
            'form_responses' => 'nullable|array',
            'employee_id' => 'nullable|exists:employees,id',
            'status' => 'nullable|in:pending,verified,rejected',
            'notes' => 'nullable|string',
        ];
    }
}

