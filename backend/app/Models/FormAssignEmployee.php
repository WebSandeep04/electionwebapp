<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FormAssignEmployee extends Model
{
    use HasFactory;

    protected $table = 'form_assign_employee';

    protected $primaryKey = 'assign_id';

    public $incrementing = true;

    protected $keyType = 'int';

    protected $fillable = [
        'employee_id',
        'form_id',
    ];
}


