<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    /**
     * Determine whether the user can view any models.
     */
    public function viewAny(User $user): bool
    {
        return $user->can('users.view');
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, User $model): bool
    {
        return $user->can('users.view');
    }

    /**
     * Determine whether the user can create models.
     */
    public function create(User $user): bool
    {
        return $user->can('users.create');
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, User $model): bool
    {
        if (! $user->can('users.update')) {
            return false;
        }

        // Only Super Admins may touch Super Admin accounts.
        if ($model->hasRole('super_admin') && ! $user->hasRole('super_admin')) {
            return false;
        }

        // Only Admins and above may touch Admin accounts.
        if ($model->hasRole('admin') && ! $user->hasAnyRole(['super_admin', 'admin'])) {
            return false;
        }

        return true;
    }

    /**
     * Determine whether the user can assign a clinic to the model.
     */
    public function assignClinic(User $user, User $model): bool
    {
        if ($user->can('clinics.manage')
            && ! $model->hasAnyRole(['admin', 'super_admin'])) {
            return true;
        }

        return $user->hasAnyRole(['admin', 'super_admin'])
            && $user->can('update', $model);
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, User $model): bool
    {
        if (! $user->can('users.delete')) {
            return false;
        }

        if ($user->is($model)) {
            return false;
        }

        // Only Super Admins may remove Super Admin accounts.
        if ($model->hasRole('super_admin') && ! $user->hasRole('super_admin')) {
            return false;
        }

        // Only Admins and above may remove Admin accounts.
        if ($model->hasRole('admin') && ! $user->hasAnyRole(['super_admin', 'admin'])) {
            return false;
        }

        return true;
    }

    /**
     * Determine whether the user can restore the model.
     */
    public function restore(User $user, User $model): bool
    {
        return $user->can('users.delete');
    }

    /**
     * Determine whether the user can permanently delete the model.
     */
    public function forceDelete(User $user, User $model): bool
    {
        return $this->delete($user, $model);
    }
}
