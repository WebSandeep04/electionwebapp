<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Caste extends Model
{
	use HasFactory;

	// Ensure consistent API field name
	protected $appends = [
		'caste_name',
	];

	protected $fillable = [
		'caste',
		'category_id',
	];

	public function getCasteNameAttribute()
	{
		return $this->caste;
	}

	/**
	 * Get the category that this caste belongs to.
	 */
	public function category()
	{
		return $this->belongsTo(CasteCategory::class, 'category_id');
	}
}


