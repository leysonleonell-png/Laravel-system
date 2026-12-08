<?php

namespace App\Http\Controllers;

use App\Http\Requests\PermissionStoreRequest;
use App\Http\Requests\PermissionUpdateRequest;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class PermissionManagementController extends Controller
{
    /**
     * Display a listing of the permissions.
     */
    public function index(Request $request): Response
    {
        Gate::authorize('permissions.view');

        $core = collect(RolesAndPermissionsSeeder::MATRIX)->flatten()->unique()->all();

        $permissions = Permission::query()
            ->with('roles')
            ->orderBy('name')
            ->get()
            ->map(fn (Permission $permission) => [
                'id' => $permission->id,
                'name' => $permission->name,
                'guard_name' => $permission->guard_name,
                'module' => self::moduleOf($permission->name),
                'roles' => $permission->roles->pluck('name')->sort()->values()->all(),
                'is_core' => in_array($permission->name, $core, true),
            ]);

        return Inertia::render('permissions/index', [
            'permissions' => $permissions,
            'allRoles' => Role::query()->orderBy('name')->pluck('name')->all(),
        ]);
    }

    /**
     * Store a newly created permission in storage.
     */
    public function store(PermissionStoreRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $permission = Permission::create(['name' => $validated['name'], 'guard_name' => 'web']);
        $permission->assignRole($validated['roles'] ?? []);
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Permission created.')]);

        return to_route('permissions.index');
    }

    /**
     * Update the specified permission in storage.
     */
    public function update(PermissionUpdateRequest $request, Permission $permission): RedirectResponse
    {
        $validated = $request->validated();

        if ($this->isCore($permission) && $validated['name'] !== $permission->name) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __('Core permissions cannot be renamed.')]);

            return to_route('permissions.index');
        }

        $permission->update(['name' => $validated['name']]);
        $permission->syncRoles($validated['roles'] ?? []);
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Permission updated.')]);

        return to_route('permissions.index');
    }

    /**
     * Remove the specified permission from storage.
     */
    public function destroy(Request $request, Permission $permission): RedirectResponse
    {
        Gate::authorize('permissions.delete');

        if ($this->isCore($permission)) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __('Core permissions cannot be deleted.')]);

            return to_route('permissions.index');
        }

        $permission->delete();
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Permission deleted.')]);

        return to_route('permissions.index');
    }

    /**
     * Derive the module label from a permission name.
     */
    public static function moduleOf(string $name): string
    {
        $parts = explode('.', $name);

        if (count($parts) < 2 || $parts[0] === '') {
            return 'General';
        }

        return ucfirst($parts[0]);
    }

    /**
     * Determine whether the permission ships with the system matrix.
     */
    private function isCore(Permission $permission): bool
    {
        return in_array(
            $permission->name,
            collect(RolesAndPermissionsSeeder::MATRIX)->flatten()->unique()->all(),
            true,
        );
    }
}
