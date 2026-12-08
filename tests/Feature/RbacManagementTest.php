<?php

use App\Models\User;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

it('blocks users from roles and permissions pages', function (): void {
    $member = User::factory()->create(['role' => 'user']);

    $this->actingAs($member)->get(route('roles.index'))->assertForbidden();
    $this->actingAs($member)->get(route('permissions.index'))->assertForbidden();
    $this->actingAs($member)->post(route('roles.store'), ['name' => 'coach'])->assertForbidden();
    $this->actingAs($member)->post(route('permissions.store'), ['name' => 'events.create'])->assertForbidden();
});

it('lets admins view but not manage roles and permissions', function (): void {
    $manager = User::factory()->create(['role' => 'admin']);

    $this->actingAs($manager)->get(route('roles.index'))->assertOk();
    $this->actingAs($manager)->get(route('permissions.index'))->assertOk();
    $this->actingAs($manager)->post(route('roles.store'), ['name' => 'coach'])->assertForbidden();
    $this->actingAs($manager)->post(route('permissions.store'), ['name' => 'events.create'])->assertForbidden();
});

it('lets super admins create roles with permissions', function (): void {
    $admin = User::factory()->create(['role' => 'super_admin']);

    $this->actingAs($admin)->post(route('roles.store'), [
        'name' => 'event_technical',
        'permissions' => ['users.view', 'dashboard.view'],
    ])->assertRedirect(route('roles.index'));

    $role = Role::findByName('event_technical');

    expect($role->hasPermissionTo('users.view'))->toBeTrue()
        ->and($role->hasPermissionTo('users.delete'))->toBeFalse();
});

it('rejects invalid role names', function (): void {
    $admin = User::factory()->create(['role' => 'super_admin']);

    $this->actingAs($admin)->post(route('roles.store'), [
        'name' => 'Bad Name!',
    ])->assertSessionHasErrors('name');
});

it('prevents renaming or deleting system roles', function (): void {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $managerRole = Role::findByName('admin');

    $this->actingAs($admin)->put(route('roles.update', $managerRole), [
        'name' => 'supervisor',
        'permissions' => [],
    ])->assertSessionHasErrors('name');

    $this->actingAs($admin)->delete(route('roles.destroy', $managerRole))
        ->assertRedirect(route('roles.index'));

    expect(Role::where('name', 'admin')->exists())->toBeTrue();
});

it('prevents deleting roles that still have users', function (): void {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $role = Role::create(['name' => 'coach', 'guard_name' => 'web']);
    User::factory()->create(['role' => 'coach']);

    $this->actingAs($admin)->delete(route('roles.destroy', $role))
        ->assertRedirect(route('roles.index'));

    expect(Role::where('name', 'coach')->exists())->toBeTrue();
});

it('lets super admins create and delete custom permissions', function (): void {
    $admin = User::factory()->create(['role' => 'super_admin']);

    $this->actingAs($admin)->post(route('permissions.store'), [
        'name' => 'events.create',
        'roles' => ['admin'],
    ])->assertRedirect(route('permissions.index'));

    $permission = Permission::findByName('events.create');

    expect($permission->roles->pluck('name')->all())->toContain('admin');

    $manager = User::factory()->create(['role' => 'admin']);
    expect($manager->can('events.create'))->toBeTrue();

    $this->actingAs($admin)->delete(route('permissions.destroy', $permission))
        ->assertRedirect(route('permissions.index'));

    expect(Permission::where('name', 'events.create')->exists())->toBeFalse();
});

it('protects core permissions from rename and delete', function (): void {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $permission = Permission::findByName('users.view');

    $this->actingAs($admin)->put(route('permissions.update', $permission), [
        'name' => 'users.see',
        'roles' => [],
    ])->assertRedirect(route('permissions.index'));

    expect(Permission::where('name', 'users.view')->exists())->toBeTrue();

    $this->actingAs($admin)->delete(route('permissions.destroy', $permission))
        ->assertRedirect(route('permissions.index'));

    expect(Permission::where('name', 'users.view')->exists())->toBeTrue();
});
