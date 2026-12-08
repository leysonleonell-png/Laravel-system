<?php

use App\Models\User;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

function userWithPermissions(array $permissions, string $roleName = 'helper'): User
{
    $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
    $role->syncPermissions($permissions);

    $user = User::factory()->create(['role' => 'user']);
    $user->assignRole($roleName);

    return $user->refresh();
}

function inertiaVersion(): string
{
    return hash_file('xxh128', public_path('build/manifest.json'));
}

function partialDashboard(array $only): array
{
    return [
        'X-Inertia' => 'true',
        'X-Inertia-Version' => inertiaVersion(),
        'X-Inertia-Partial-Component' => 'dashboard',
        'X-Inertia-Partial-Data' => implode(',', $only),
    ];
}

it('blocks granting permissions the requester does not hold when creating roles', function (): void {
    $helper = userWithPermissions(['roles.create', 'users.view']);

    $this->actingAs($helper)->post(route('roles.store'), [
        'name' => 'sneaky_role',
        'permissions' => ['users.view', 'users.delete'],
    ])->assertSessionHasErrors('permissions');

    $this->assertDatabaseMissing('roles', ['name' => 'sneaky_role']);
});

it('allows granting held permissions when creating roles', function (): void {
    $helper = userWithPermissions(['roles.create', 'users.view']);

    $this->actingAs($helper)->post(route('roles.store'), [
        'name' => 'support_role',
        'permissions' => ['users.view'],
    ])->assertRedirect(route('roles.index'));

    $role = Role::query()->where('name', 'support_role')->firstOrFail();

    expect($role->permissions->pluck('name')->all())->toBe(['users.view']);
});

it('lets super admins grant any permission to roles', function (): void {
    $admin = User::factory()->create(['role' => 'super_admin']);

    $this->actingAs($admin)->post(route('roles.store'), [
        'name' => 'auditor_role',
        'permissions' => ['users.delete'],
    ])->assertRedirect(route('roles.index'));

    $role = Role::query()->where('name', 'auditor_role')->firstOrFail();

    expect($role->permissions->pluck('name')->all())->toBe(['users.delete']);
});

it('blocks non super admins from editing system roles', function (): void {
    $helper = userWithPermissions(['roles.update', 'users.view']);
    $superAdmin = Role::query()->where('name', 'super_admin')->firstOrFail();

    $this->actingAs($helper)->put(route('roles.update', $superAdmin), [
        'name' => 'super_admin',
        'permissions' => ['users.view'],
    ])->assertForbidden();
});

it('lets super admins edit system role permissions', function (): void {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $superAdmin = Role::query()->where('name', 'super_admin')->firstOrFail();

    $this->actingAs($admin)->put(route('roles.update', $superAdmin), [
        'name' => 'super_admin',
        'permissions' => ['dashboard.view', 'users.view'],
    ])->assertRedirect(route('roles.index'));

    expect($superAdmin->refresh()->permissions->pluck('name')->sort()->values()->all())
        ->toBe(['dashboard.view', 'users.view']);
});

it('blocks attaching roles to permissions the requester does not hold', function (): void {
    $helper = userWithPermissions(['permissions.update', 'users.view']);

    $permission = Permission::query()->where('name', 'users.delete')->firstOrFail();

    $this->actingAs($helper)->put(route('permissions.update', $permission), [
        'name' => 'users.delete',
        'roles' => ['helper'],
    ])->assertSessionHasErrors('roles');

    expect($permission->refresh()->roles->pluck('name')->all())->not->toContain('helper');
});

it('hides member lists on the dashboard from accounts without user access', function (): void {
    $plain = User::factory()->create(['role' => 'user']);
    User::factory()->count(2)->create();

    $payload = $this->actingAs($plain)
        ->get(route('dashboard'), partialDashboard(['recentUsers', 'attentionQueue']))
        ->assertOk()
        ->json();

    expect($payload['props']['recentUsers'])->toBe([]);
    expect($payload['props']['attentionQueue'])->toBe([]);
});

it('shares member lists on the dashboard with accounts that can view users', function (): void {
    $admin = User::factory()->create(['role' => 'admin']);
    User::factory()->count(2)->unverified()->create();

    $payload = $this->actingAs($admin)
        ->get(route('dashboard'), partialDashboard(['recentUsers', 'attentionQueue']))
        ->assertOk()
        ->json();

    expect($payload['props']['recentUsers'])->not->toBe([]);
    expect($payload['props']['attentionQueue'])->not->toBe([]);
});
