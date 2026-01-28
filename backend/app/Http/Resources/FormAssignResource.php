<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FormAssignResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'loksabha_id' => $this->loksabha_id,
            'vidhansabha_id' => $this->vidhansabha_id,
            'block_id' => $this->block_id,
            'panchayat_id' => $this->panchayat_id,
            'village_choosing' => $this->village_choosing,
            'village_id' => $this->village_id,
            'booth_id' => $this->booth_id,
            'form_id' => $this->form_id,
            'form' => $this->whenLoaded('form', function () {
                return [
                    'id' => $this->form->id,
                    'name' => $this->form->name,
                    'description' => $this->form->description,
                    'status' => $this->form->status,
                    'questions' => $this->form->questions ? $this->form->questions->map(function($question) {
                        return [
                            'id' => $question->id,
                            'question_text' => $question->question_text,
                            'question_type' => $question->question_type,
                            'is_required' => $question->is_required,
                            'placeholder_text' => $question->placeholder_text,
                            'question_order' => $question->question_order,
                            'options' => $question->options ? $question->options->map(function($option) {
                                return [
                                    'id' => $option->id,
                                    'option_text' => $option->option_text,
                                    'option_order' => $option->option_order,
                                ];
                            }) : [],
                        ];
                    }) : [],
                    'created_at' => $this->form->created_at,
                    'updated_at' => $this->form->updated_at,
                ];
            }),
            'booth' => $this->whenLoaded('booth', function () {
                return [
                    'id' => $this->booth->id,
                    'booth_name' => $this->booth->booth_name,
                    'name' => $this->booth->booth_name,
                ];
            }),
            'village' => $this->whenLoaded('village', function () {
                return [
                    'id' => $this->village->id,
                    'village_name' => $this->village->village_name,
                ];
            }),
            'panchayat' => $this->whenLoaded('panchayat', function () {
                return [
                    'id' => $this->panchayat->id,
                    'panchayat_name' => $this->panchayat->panchayat_name,
                ];
            }),
            'block' => $this->whenLoaded('block', function () {
                return [
                    'id' => $this->block->id,
                    'block_name' => $this->block->block_name,
                ];
            }),
            'vidhanSabha' => $this->whenLoaded('vidhanSabha', function () {
                return [
                    'id' => $this->vidhanSabha->id,
                    'vidhansabha_name' => $this->vidhanSabha->vidhansabha_name,
                ];
            }),
            'lokSabha' => $this->whenLoaded('lokSabha', function () {
                return [
                    'id' => $this->lokSabha->id,
                    'loksabha_name' => $this->lokSabha->loksabha_name,
                ];
            }),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}


