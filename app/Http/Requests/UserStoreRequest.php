<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Spatie\Permission\Models\Role;

class UserStoreRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->can('create', User::class) ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')],
            'role' => [
                'required',
                'string',
                Rule::exists('roles', 'name')->where('guard_name', 'web'),
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if ($value === 'super_admin' && ! $this->user()?->hasRole('super_admin')) {
                        $fail(__('Only Super Admins can assign the Super Admin role.'));
                    }

                    if ($value === 'admin' && ! $this->user()?->hasAnyRole(['super_admin', 'admin'])) {
                        $fail(__('Only Admins can assign the Admin role.'));
                    }
                },
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $requester = $this->user();

                    if (! is_string($value) || $requester?->hasRole('super_admin')) {
                        return;
                    }

                    $target = Role::query()->where('name', $value)->first();

                    if ($target === null) {
                        return;
                    }

                    $held = $requester->getAllPermissions()->pluck('name')->all();
                    $excess = array_values(array_diff($target->permissions->pluck('name')->all(), $held));

                    if ($excess !== []) {
                        $fail(__('You cannot assign a role with permissions you do not hold: :permissions.', ['permissions' => implode(', ', $excess)]));
                    }
                },
            ],
            'password' => ['required', 'string', Password::default(), 'confirmed'],
        ];
    }
}
