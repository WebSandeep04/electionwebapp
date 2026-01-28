<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class QuestionResource extends JsonResource
{
	/**
	 * Transform the resource into an array.
	 * @return array<string, mixed>
	 */
	public function toArray(Request $request): array
	{
		return [
			'id' => $this->id,
			'question_text' => $this->question_text,
			'question_type' => $this->question_type,
			'is_required' => (bool) $this->is_required,
			'placeholder_text' => $this->placeholder_text,
			'question_order' => $this->question_order,
			'options' => $this->when(in_array($this->question_type, ['single_choice','multiple_choice']), function () {
				return QuestionOptionResource::collection($this->whenLoaded('options'));
			}),
		];
	}
}


