<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Spatie\Permission\Models\Role;

class UserUpdateRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $routeUser = $this->route('user');
        $target = $routeUser instanceof User ? $routeUser : null;

        return $this->user()?->can('update', $target) ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $routeUser = $this->route('user');
        $target = $routeUser instanceof User ? $routeUser : null;

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($target)],
            'role' => [
                'required',
                'string',
                Rule::exists('roles', 'name')->where('guard_name', 'web'),
                function (string $attribute, mixed $value, \Closure $fail) use ($target): void {
                    $requester = $this->user();

                    if ($value === 'super_admin' && ! $requester?->hasRole('super_admin')) {
                        $fail(__('Only Super Admins can assign the Super Admin role.'));

                        return;
                    }

                    if ($value === 'admin' && ! $requester?->hasAnyRole(['super_admin', 'admin'])) {
                        $fail(__('Only Admins can assign the Admin role.'));

                        return;
                    }

                    if (! is_string($value) || $requester?->hasRole('super_admin')) {
                        // Fall through to the self-role check below.
                    } else {
                        $roleModel = Role::query()->where('name', $value)->first();

                        if ($roleModel !== null) {
                            $held = $requester->getAllPermissions()->pluck('name')->all();
                            $excess = array_values(array_diff($roleModel->permissions->pluck('name')->all(), $held));

                            if ($excess !== []) {
                                $fail(__('You cannot assign a role with permissions you do not hold: :permissions.', ['permissions' => implode(', ', $excess)]));

                                return;
                            }
                        }
                    }

                    if ($target && $requester?->is($target) && $value !== $target->role) {
                        $fail(__('You cannot change your own role.'));
                    }
                },
            ],
            'password' => ['nullable', 'string', Password::default(), 'confirmed'],
        ];
    }
}
