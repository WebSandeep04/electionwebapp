<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Team extends Model
{
    use HasFactory;

    protected $table = 'teams';

    protected $fillable = [
        'team_name',
        'leader_employee_id',
        'status',
    ];

    protected $casts = [
        'status' => 'string',
    ];

    public function leader()
    {
        return $this->belongsTo(Employee::class, 'leader_employee_id');
    }

    public function employees()
    {
        return $this->belongsToMany(Employee::class, 'team_employees', 'team_id', 'employee_id')
            ->withTimestamps();
    }

    public function vidhanConnects()
    {
        return $this->hasMany(TeamVidhanConnect::class, 'team_id');
    }
}


