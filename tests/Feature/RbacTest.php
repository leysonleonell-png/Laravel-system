<?php

use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;

beforeEach(function (): void {
    $this->seed(RolesAndPermissionsSeeder::class);
});

it('blocks users from the users page but allows the dashboard', function (): void {
    $member = User::factory()->create(['role' => 'user']);

    $this->actingAs($member)->get(route('users.index'))->assertForbidden();
    $this->actingAs($member)->get(route('dashboard'))->assertOk();
});

it('lets admins view and create users but not delete them', function (): void {
    $manager = User::factory()->create(['role' => 'admin']);
    $victim = User::factory()->create(['role' => 'user']);

    $this->actingAs($manager)->get(route('users.index'))->assertOk();

    $this->actingAs($manager)->post(route('users.store'), [
        'name' => 'New Member',
        'email' => 'new-member@example.com',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'role' => 'user',
    ])->assertRedirect(route('users.index'));

    expect(User::where('email', 'new-member@example.com')->first()?->hasRole('user'))->toBeTrue();

    $this->actingAs($manager)->delete(route('users.destroy', $victim))->assertForbidden();
});

it('prevents admins from assigning the super admin role', function (): void {
    $manager = User::factory()->create(['role' => 'admin']);

    $this->actingAs($manager)->post(route('users.store'), [
        'name' => 'Sneaky Admin',
        'email' => 'sneaky@example.com',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'role' => 'super_admin',
    ])->assertSessionHasErrors('role');

    $this->assertDatabaseMissing('users', ['email' => 'sneaky@example.com']);
});

it('prevents admins from editing super admin accounts', function (): void {
    $manager = User::factory()->create(['role' => 'admin']);
    $admin = User::factory()->create(['role' => 'super_admin']);

    $this->actingAs($manager)->put(route('users.update', $admin), [
        'name' => $admin->name,
        'email' => $admin->email,
        'role' => 'user',
    ])->assertForbidden();
});

it('prevents users from changing their own role', function (): void {
    $manager = User::factory()->create(['role' => 'admin']);

    $this->actingAs($manager)->put(route('users.update', $manager), [
        'name' => $manager->name,
        'email' => $manager->email,
        'role' => 'user',
    ])->assertSessionHasErrors('role');
});

it('gives super admins full access including delete', function (): void {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $victim = User::factory()->create(['role' => 'user']);

    $this->actingAs($admin)->get(route('users.index'))->assertOk();
    $this->actingAs($admin)->delete(route('users.destroy', $victim))->assertRedirect(route('users.index'));
    $this->assertDatabaseMissing('users', ['id' => $victim->id]);
});

it('keeps the legacy role column in sync with spatie roles', function (): void {
    $admin = User::factory()->create(['role' => 'super_admin']);

    $this->actingAs($admin)->post(route('users.store'), [
        'name' => 'Synced Manager',
        'email' => 'synced@example.com',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'role' => 'admin',
    ])->assertRedirect(route('users.index'));

    $created = User::where('email', 'synced@example.com')->firstOrFail();

    expect($created->role)->toBe('admin')
        ->and($created->hasRole('admin'))->toBeTrue()
        ->and($created->can('users.update'))->toBeTrue()
        ->and($created->can('users.delete'))->toBeFalse();
});
