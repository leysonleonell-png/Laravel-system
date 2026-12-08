<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AppointmentRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->hasAnyRole(['super_admin', 'admin']) ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'clinic_id' => ['required', 'integer', Rule::exists('clinics', 'id')],
            'patient_id' => ['required', 'integer', Rule::exists('patients', 'id')->where('clinic_id', $this->integer('clinic_id'))],
            'user_id' => ['required', 'integer', Rule::exists('users', 'id')->where('clinic_id', $this->integer('clinic_id'))],
            'starts_at' => ['required', 'date_format:Y-m-d\TH:i'],
            'ends_at' => ['required', 'date_format:Y-m-d\TH:i', 'after:starts_at'],
            'status' => ['required', Rule::in(['scheduled', 'checked_in', 'completed', 'cancelled'])],
            'reason' => ['nullable', 'string', 'max:255'],
        ];
    }
}
