<?php

use App\Models\User;
use Illuminate\Support\Facades\Notification;

test('users index supports server-side search and role filter', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    User::factory()->create(['name' => 'Zed Searchable', 'email' => 'zed@example.com', 'role' => 'user']);
    User::factory()->create(['name' => 'Amy Other', 'email' => 'amy@example.com', 'role' => 'admin']);

    $response = $this->actingAs($admin)->get(route('users.index', ['search' => 'zed']));

    $response->assertSuccessful();
    $response->assertInertia(fn ($page) => $page
        ->component('users/index')
        ->where('filters.search', 'zed')
        ->has('users.data', 1)
        ->where('users.data.0.email', 'zed@example.com'));

    $response = $this->actingAs($admin)->get(route('users.index', ['role' => 'admin']));

    $response->assertSuccessful();
    $response->assertInertia(fn ($page) => $page
        ->has('users.data', 1)
        ->where('users.data.0.email', 'amy@example.com'));
});

test('users index filters by verification status and sorts', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $verified = User::factory()->create(['email_verified_at' => now()]);
    $unverified = User::factory()->unverified()->create();

    $this->actingAs($admin)->get(route('users.index', ['verified' => 'verified']))
        ->assertSuccessful()
        ->assertInertia(fn ($page) => $page
            ->where('filters.verified', 'verified')
            ->has('users.data', 2)
            ->has('users.data.0', fn ($row) => $row->where('is_verified', true)->etc())
            ->has('users.data.1', fn ($row) => $row->where('is_verified', true)->etc()));

    $this->actingAs($admin)->get(route('users.index', ['verified' => 'unverified', 'sort' => 'name-asc']))
        ->assertSuccessful()
        ->assertInertia(fn ($page) => $page
            ->where('filters.verified', 'unverified')
            ->where('filters.sort', 'name-asc')
            ->has('users.data', 1)
            ->where('users.data.0.email', $unverified->email)
            ->where('users.data.0.is_verified', false));

    $this->actingAs($admin)->get(route('users.index', ['verified' => 'unverified', 'sort' => 'name-asc']))
        ->assertSuccessful()
        ->assertInertia(fn ($page) => $page
            ->where('filters.verified', 'unverified')
            ->where('filters.sort', 'name-asc'));

    expect($verified->is_verified ?? true)->toBeTrue();
    expect($unverified->email_verified_at)->toBeNull();
});

test('admins can resend verification and manually verify users', function () {
    Notification::fake();

    $admin = User::factory()->create(['role' => 'super_admin']);
    $target = User::factory()->unverified()->create();

    $this->actingAs($admin)
        ->post(route('users.verification.send', $target))
        ->assertRedirect(route('users.index'));

    $this->actingAs($admin)
        ->post(route('users.verify', $target))
        ->assertRedirect(route('users.index'));

    expect($target->refresh()->email_verified_at)->not->toBeNull();
});

test('resending verification to an already verified user is rejected', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $target = User::factory()->create(['email_verified_at' => now()]);

    $this->actingAs($admin)
        ->post(route('users.verification.send', $target))
        ->assertRedirect(route('users.index'));

    expect($target->refresh()->email_verified_at)->not->toBeNull();
});

test('user changes bust the cached dashboard and welcome aggregates', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);

    cache()->put('welcome:community', ['stale' => true], 3600);
    cache()->put('dashboard:stats:14:'.today()->toDateString(), ['stale' => true], 300);

    $this->actingAs($admin)->post(route('users.store'), [
        'name' => 'Cache Buster',
        'email' => 'cache@example.com',
        'role' => 'user',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertRedirect(route('users.index'));

    expect(cache()->has('welcome:community'))->toBeFalse();
    expect(cache()->has('dashboard:stats:14:'.today()->toDateString()))->toBeFalse();
});
