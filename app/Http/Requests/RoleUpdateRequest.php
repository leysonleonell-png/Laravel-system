<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\PreventsPrivilegeEscalation;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Role;

class RoleUpdateRequest extends FormRequest
{
    use PreventsPrivilegeEscalation;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $user = $this->user();

        if (! ($user?->can('roles.update') ?? false)) {
            return false;
        }

        // System roles pin the access hierarchy: only Super Admins
        // may change what they can do.
        $routeRole = $this->route('role');
        $role = $routeRole instanceof Role ? $routeRole : null;

        if ($role && in_array($role->name, array_keys(RolesAndPermissionsSeeder::MATRIX), true)) {
            return $user->hasRole('super_admin');
        }

        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $routeRole = $this->route('role');
        $role = $routeRole instanceof Role ? $routeRole : null;

        return [
            'name' => [
                'required',
                'string',
                'max:255',
                'regex:/^[a-z][a-z0-9_-]*$/',
                Rule::unique('roles', 'name')->ignore($role?->id),
                function (string $attribute, mixed $value, \Closure $fail) use ($role): void {
                    if ($role && in_array($role->name, array_keys(RolesAndPermissionsSeeder::MATRIX), true) && $value !== $role->name) {
                        $fail(__('System roles cannot be renamed.'));
                    }
                },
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
