<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FormAssign extends Model
{
    use HasFactory;

    protected $fillable = [
        'loksabha_id',
        'vidhansabha_id',
        'block_id',
        'panchayat_id',
        'panchayat_choosing',
        'village_choosing',
        'village_id',
        'booth_id',
        'form_id',
    ];

    /**
     * Get the form that belongs to the assignment.
     */
    public function form()
    {
        return $this->belongsTo(Form::class);
    }

    /**
     * Get the booth that belongs to the assignment.
     */
    public function booth()
    {
        return $this->belongsTo(Booth::class);
    }

    /**
     * Get the village that belongs to the assignment.
     */
    public function village()
    {
        return $this->belongsTo(Village::class);
    }

    /**
     * Get the panchayat that belongs to the assignment.
     */
    public function panchayat()
    {
        return $this->belongsTo(Panchayat::class);
    }

    /**
     * Get the block that belongs to the assignment.
     */
    public function block()
    {
        return $this->belongsTo(Block::class);
    }

    /**
     * Get the vidhan sabha that belongs to the assignment.
     */
    public function vidhanSabha()
    {
        return $this->belongsTo(VidhanSabha::class, 'vidhansabha_id');
    }

    /**
     * Get the lok sabha that belongs to the assignment.
     */
    public function lokSabha()
    {
        return $this->belongsTo(LokSabha::class, 'loksabha_id');
    }
}


