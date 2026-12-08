<?php

namespace App\Http\Requests\Concerns;

use Closure;

/**
 * Keeps role and permission management free of privilege escalation:
 * nobody may grant or attach a permission they do not already hold,
 * unless they are a Super Admin.
 */
trait PreventsPrivilegeEscalation
{
    /**
     * Validation closure rejecting permissions the requester does not hold.
     */
    protected function denyUngrantedPermissions(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            if (! is_array($value) || $value === []) {
                return;
            }

            $user = $this->user();

            if ($user?->hasRole('super_admin')) {
                return;
            }

            $held = $user?->getAllPermissions()->pluck('name')->all() ?? [];
            $excess = array_values(array_diff($value, $held));

            if ($excess !== []) {
                $fail(__('You cannot grant permissions you do not hold: :permissions.', ['permissions' => implode(', ', $excess)]));
            }
        };
    }

    /**
     * Validation closure rejecting role assignments for permissions the
     * requester does not hold (attaching a role is how a permission
     * reaches an account).
     */
    protected function denyUngrantedRoleAttachments(?string $permissionName): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) use ($permissionName): void {
            if (! is_array($value) || $value === []) {
                return;
            }

            $user = $this->user();

            if ($user?->hasRole('super_admin')) {
                return;
            }

            $holds = $permissionName !== null
                && (bool) $user?->getAllPermissions()->contains('name', $permissionName);

            if (! $holds) {
                $fail(__('Only Super Admins can assign roles for permissions they do not hold.'));
            }
        };
    }
}
