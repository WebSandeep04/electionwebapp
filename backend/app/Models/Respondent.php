<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Respondent extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'father_name',
        'phone',
        'email',
        'gender',
        'date_of_birth',
        'age',
        'address',
        'caste_category_id',
        'caste_id',
        'education_id',
        'loksabha_id',
        'vidhansabha_id',
        'block_id',
        'panchayat_choosing_id',
        'panchayat_id',
        'village_choosing_id',
        'village_id',
        'booth_id',
        'form_id',
        'form_responses',
        'employee_id',
        'status',
        'notes',
    ];

    protected $casts = [
        'form_responses' => 'array',
        'date_of_birth' => 'date',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    // Relationships
    public function casteCategory(): BelongsTo
    {
        return $this->belongsTo(CasteCategory::class);
    }

    public function caste(): BelongsTo
    {
        return $this->belongsTo(Caste::class);
    }

    public function education(): BelongsTo
    {
        return $this->belongsTo(Education::class);
    }

    public function lokSabha(): BelongsTo
    {
        return $this->belongsTo(LokSabha::class, 'loksabha_id');
    }

    public function vidhanSabha(): BelongsTo
    {
        return $this->belongsTo(VidhanSabha::class, 'vidhansabha_id');
    }

    public function block(): BelongsTo
    {
        return $this->belongsTo(Block::class);
    }

    public function panchayatChoosing(): BelongsTo
    {
        return $this->belongsTo(PanchayatChoosing::class);
    }

    public function panchayat(): BelongsTo
    {
        return $this->belongsTo(Panchayat::class);
    }

    public function villageChoosing(): BelongsTo
    {
        return $this->belongsTo(VillageChoosing::class);
    }

    public function village(): BelongsTo
    {
        return $this->belongsTo(Village::class);
    }

    public function booth(): BelongsTo
    {
        return $this->belongsTo(Booth::class);
    }

    public function form(): BelongsTo
    {
        return $this->belongsTo(Form::class);
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}

