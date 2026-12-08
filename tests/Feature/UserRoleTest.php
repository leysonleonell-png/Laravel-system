<?php

use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Spatie\Permission\Models\Role;

beforeEach(function (): void {
    $this->seed(RolesAndPermissionsSeeder::class);
});

it('allows creating a user with a supported role', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);

    $response = $this->actingAs($admin)->post(route('users.store'), [
        'name' => 'Jane Manager',
        'email' => 'jane@example.com',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'role' => 'admin',
    ]);

    $response->assertRedirect(route('users.index'));

    $this->assertDatabaseHas('users', [
        'email' => 'jane@example.com',
        'role' => 'admin',
    ]);
});

it('rejects unsupported roles', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);

    $response = $this->actingAs($admin)->post(route('users.store'), [
        'name' => 'Bad Role',
        'email' => 'bad@example.com',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'role' => 'hacker',
    ]);

    $response->assertSessionHasErrors('role');
});

it('allows creating a user with a custom role', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    Role::create(['name' => 'teacher', 'guard_name' => 'web']);

    $response = $this->actingAs($admin)->post(route('users.store'), [
        'name' => 'Terry Teacher',
        'email' => 'terry@example.com',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'role' => 'teacher',
    ]);

    $response->assertRedirect(route('users.index'));

    $this->assertDatabaseHas('users', [
        'email' => 'terry@example.com',
        'role' => 'teacher',
    ]);

    expect(User::where('email', 'terry@example.com')->first()->hasRole('teacher'))->toBeTrue();
});

it('prevents assigning a role with permissions the requester does not hold', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    Role::create(['name' => 'auditor', 'guard_name' => 'web'])
        ->givePermissionTo('users.delete');

    $response = $this->actingAs($admin)->post(route('users.store'), [
        'name' => 'Audrey Auditor',
        'email' => 'audrey@example.com',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'role' => 'auditor',
    ]);

    $response->assertSessionHasErrors('role');
    $this->assertDatabaseMissing('users', ['email' => 'audrey@example.com']);
});

it('creates the role on the fly when assigning to a fresh database', function () {
    Role::where('name', 'user')->delete();

    $user = User::factory()->create(['role' => 'user']);

    $user->assignSingleRole('user');

    expect($user->hasRole('user'))->toBeTrue();
});

it('updates a user without changing the password when password is omitted', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $target = User::factory()->create(['role' => 'user']);
    $originalHash = $target->password;

    $response = $this->actingAs($admin)->put(route('users.update', $target), [
        'name' => 'Updated Name',
        'email' => $target->email,
        'role' => 'user',
        'password' => null,
    ]);

    $response->assertRedirect(route('users.index'));

    $target->refresh();

    expect($target->name)->toBe('Updated Name')
        ->and($target->password)->toBe($originalHash);
});

it('updates a user password when a new password is provided', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $target = User::factory()->create(['role' => 'user']);

    $this->actingAs($admin)->put(route('users.update', $target), [
        'name' => $target->name,
        'email' => $target->email,
        'role' => 'user',
        'password' => 'NewPassword123!',
        'password_confirmation' => 'NewPassword123!',
    ])->assertRedirect(route('users.index'));

    expect($target->refresh()->isDirty())->toBeFalse();
    expect(password_verify('NewPassword123!', $target->refresh()->password))->toBeTrue();
});
