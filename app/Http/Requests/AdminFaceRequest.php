<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AdminFaceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasAnyRole(['admin', 'super_admin']) ?? false;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'challenge' => ['required', 'string'],
            'image' => ['required', 'image', 'mimes:jpeg,png', 'max:1024', 'dimensions:max_width=1280,max_height=1280'],
            'password' => $this->user()?->face_embedding ? ['nullable'] : ['required', 'current_password'],
            'consent' => $this->user()?->face_embedding ? ['nullable'] : ['accepted'],
        ];
    }
}
