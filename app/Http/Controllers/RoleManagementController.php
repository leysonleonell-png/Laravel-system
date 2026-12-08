<?php

namespace App\Http\Controllers;

use App\Http\Requests\RoleStoreRequest;
use App\Http\Requests\RoleUpdateRequest;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RoleManagementController extends Controller
{
    /**
     * Display a listing of the roles.
     */
    public function index(Request $request): Response
    {
        Gate::authorize('roles.view');

        $roles = Role::query()
            ->with('permissions')
            ->withCount('users')
            ->orderBy('name')
            ->get()
            ->map(fn (Role $role) => [
                'id' => $role->id,
                'name' => $role->name,
                'guard_name' => $role->guard_name,
                'permissions' => $role->permissions->pluck('name')->sort()->values()->all(),
                'users_count' => (int) ($role->users_count ?? 0),
                'is_system' => in_array($role->name, array_keys(RolesAndPermissionsSeeder::MATRIX), true),
                'created_at' => $role->created_at?->toDateTimeString(),
            ]);

        return Inertia::render('roles/index', [
            'roles' => $roles,
            'allPermissions' => Permission::query()->orderBy('name')->pluck('name')->all(),
        ]);
    }

    /**
     * Store a newly created role in storage.
     */
    public function store(RoleStoreRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $role = Role::create(['name' => $validated['name'], 'guard_name' => 'web']);
        $role->syncPermissions($validated['permissions'] ?? []);
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Role created.')]);

        return to_route('roles.index');
    }

    /**
     * Update the specified role in storage.
     */
    public function update(RoleUpdateRequest $request, Role $role): RedirectResponse
    {
        $validated = $request->validated();

        $role->update(['name' => $validated['name']]);
        $role->syncPermissions($validated['permissions'] ?? []);
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Role updated.')]);

        return to_route('roles.index');
    }

    /**
     * Remove the specified role from storage.
     */
    public function destroy(Request $request, Role $role): RedirectResponse
    {
        Gate::authorize('roles.delete');

        if (in_array($role->name, array_keys(RolesAndPermissionsSeeder::MATRIX), true)) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __('System roles cannot be deleted.')]);

            return to_route('roles.index');
        }

        if ($role->users()->exists()) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __('This role is assigned to users. Reassign them first.')]);

            return to_route('roles.index');
        }

        $role->delete();
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Role deleted.')]);

        return to_route('roles.index');
    }
}
