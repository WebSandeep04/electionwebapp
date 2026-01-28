<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeamEmployee extends Model
{
    use HasFactory;

    protected $table = 'team_employees';

    protected $fillable = [
        'team_id',
        'employee_id',
    ];

    public function team()
    {
        return $this->belongsTo(Team::class);
    }

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }
}


