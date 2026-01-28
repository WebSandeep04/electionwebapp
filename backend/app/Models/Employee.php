<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Hash;

class Employee extends Model
{
    use HasFactory;

    // Ensure accessor values are included in JSON serialization
    protected $appends = [
        'employee_name',
        'email',
        'phone',
    ];

    protected $fillable = [
        'employee_type_id',
        'emp_name',
        'emp_email',
        'emp_password',
        'emp_phone',
        'emp_address',
        'emp_wages',
        'emp_date',
        'is_active',
        'emp_code',
        'emp_designation',
        'joining_date',
        'termination_date',
        'emp_status',
        'loksabha_id',
        'vidhansabha_id',
        'block_id',
        'panchayat_id',
        'village_choosing_id',
        'village_id',
        'booth_id'
    ];

    protected $casts = [
        'emp_wages' => 'decimal:2',
        'emp_date' => 'date',
        'joining_date' => 'date',
        'termination_date' => 'date',
        'is_active' => 'boolean'
    ];

    protected $hidden = [
        'emp_password'
    ];

    // Relationships
    public function employeeType()
    {
        return $this->belongsTo(EmployeeType::class);
    }

    public function documents()
    {
        return $this->hasMany(EmployeeDocument::class);
    }

    // Location hierarchy relationships
    public function lokSabha()
    {
        return $this->belongsTo(LokSabha::class, 'loksabha_id');
    }

    public function vidhanSabha()
    {
        return $this->belongsTo(VidhanSabha::class, 'vidhansabha_id');
    }

    public function block()
    {
        return $this->belongsTo(Block::class, 'block_id');
    }

    public function panchayat()
    {
        return $this->belongsTo(Panchayat::class, 'panchayat_id');
    }

    public function village()
    {
        return $this->belongsTo(Village::class, 'village_id');
    }

    public function booth()
    {
        return $this->belongsTo(Booth::class, 'booth_id');
    }

    public function villageChoosing()
    {
        return $this->belongsTo(VillageChoosing::class, 'village_choosing_id');
    }

    // Relationship to get the user associated with this employee
    public function user()
    {
        return $this->hasOne(User::class, 'employee_id');
    }

    // Mutator for password hashing
    public function setEmpPasswordAttribute($value)
    {
        $this->attributes['emp_password'] = Hash::make($value);
    }

    // Accessor for formatted wages
    public function getFormattedWagesAttribute()
    {
        return $this->emp_wages ? '₹' . number_format($this->emp_wages, 2) : null;
    }

    // Accessor for employee_name (alias for emp_name)
    public function getEmployeeNameAttribute()
    {
        return $this->emp_name;
    }

    // Accessor for email (alias for emp_email)
    public function getEmailAttribute()
    {
        return $this->emp_email;
    }

    // Accessor for phone (alias for emp_phone)
    public function getPhoneAttribute()
    {
        return $this->emp_phone;
    }

    // Scope for active employees
    public function scopeActive($query)
    {
        return $query->where('is_active', true)->where('emp_status', 'active');
    }

    // Scope for inactive employees
    public function scopeInactive($query)
    {
        return $query->where('is_active', false)->orWhere('emp_status', '!=', 'active');
    }
}
