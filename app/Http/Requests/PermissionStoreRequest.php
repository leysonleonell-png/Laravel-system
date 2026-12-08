<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\PreventsPrivilegeEscalation;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PermissionStoreRequest extends FormRequest
{
    use PreventsPrivilegeEscalation;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->can('permissions.create') ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $name = $this->input('name');

        return [
            'name' => [
                'required',
                'string',
                'max:255',
                'regex:/^[a-z][a-z0-9._-]*$/',
                Rule::unique('permissions', 'name'),
            ],
            'roles' => ['sometimes', 'array', 'max:100', $this->denyUngrantedRoleAttachments(is_string($name) ? $name : null)],
            'roles.*' => ['string', 'distinct', Rule::exists('roles', 'name')],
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
            'name.regex' => __('The permission name must start with a letter and contain only lowercase letters, numbers, dots, dashes, or underscores (e.g. events.create).'),
        ];
    }
}
