<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\PreventsPrivilegeEscalation;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RoleStoreRequest extends FormRequest
{
    use PreventsPrivilegeEscalation;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->can('roles.create') ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => [
                'required',
                'string',
                'max:255',
                'regex:/^[a-z][a-z0-9_-]*$/',
                Rule::unique('roles', 'name'),
            ],
            'permissions' => ['sometimes', 'array', 'max:100', $this->denyUngrantedPermissions()],
            'permissions.*' => ['string', 'distinct', Rule::exists('permissions', 'name')],
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.regex' => __('The role name must start with a letter and contain only lowercase letters, numbers, dashes, or underscores (e.g. event_technical).'),
        ];
    }
}
