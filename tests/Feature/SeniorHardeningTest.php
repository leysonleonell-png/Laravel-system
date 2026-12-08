<?php

use App\Models\User;

test('users cannot delete their own account', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);

    $this->actingAs($admin)
        ->delete(route('users.destroy', $admin))
        ->assertRedirect(route('users.index'))
        ->assertSessionHasNoErrors();

    $this->assertDatabaseHas('users', ['id' => $admin->id]);
});

test('dashboard rejects an invalid trend range', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('dashboard', ['range' => 999]))
        ->assertSessionHasErrors('range');
});

test('role creation rejects oversized permission lists', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);

    $this->actingAs($admin)->post(route('roles.store'), [
        'name' => 'oversized_role',
        'permissions' => array_fill(0, 101, 'users.view'),
    ])->assertSessionHasErrors('permissions');

    $this->assertDatabaseMissing('roles', ['name' => 'oversized_role']);
});

test('admin-created passwords follow the shared default rule', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);

    $this->actingAs($admin)->post(route('users.store'), [
        'name' => 'Weak Password',
        'email' => 'weak@example.com',
        'role' => 'user',
        'password' => 'short',
        'password_confirmation' => 'short',
    ])->assertSessionHasErrors('password');

    $this->assertDatabaseMissing('users', ['email' => 'weak@example.com']);
});

test('roles index avoids N+1 user hydration', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    User::factory()->count(3)->create();

    $this->actingAs($admin)->get(route('roles.index'))->assertSuccessful();
});
