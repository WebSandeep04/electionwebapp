<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Form extends Model
{
	use HasFactory;

	protected $fillable = [
		'name',
		'description',
		'status',
		'user_id',
	];

	protected $casts = [
		'status' => 'string',
	];

	public function user(): BelongsTo
	{
		return $this->belongsTo(User::class);
	}

	public function questions(): HasMany
	{
		return $this->hasMany(Question::class)->orderBy('question_order');
	}

	public function formAssigns(): HasMany
	{
		return $this->hasMany(FormAssign::class);
	}
}


