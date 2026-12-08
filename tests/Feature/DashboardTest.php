<?php

use App\Models\User;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->get(route('dashboard'));
    $response->assertOk();
});

test('dashboard exposes user stats and the active range', function () {
    $user = User::factory()->create();
    User::factory()->count(3)->create();
    $this->actingAs($user);

    $response = $this->get(route('dashboard'));
    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('dashboard')
        ->has('stats', fn ($stats) => $stats
            ->where('totalUsers', 4)
            ->has('newLast7Days')
            ->has('newPrior7Days')
            ->has('weeklyDelta')
            ->has('weeklyDeltaPct')
            ->has('newThisMonth')
            ->has('newToday')
            ->has('verifiedUsers')
            ->has('verifiedShare'))
        ->where('activeRange', 14)
    );
});

test('dashboard accepts a 7, 14, or 30 day trend range', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    foreach ([7, 14, 30] as $range) {
        $this->get(route('dashboard', ['range' => $range]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('activeRange', $range));
    }
});

test('dashboard resolves deferred trend and user lists on a partial reload', function () {
    $user = User::factory()->create();
    User::factory()->count(3)->create();
    $this->actingAs($user);

    $version = hash_file('xxh128', public_path('build/manifest.json'));

    $response = $this->get(route('dashboard'), [
        'X-Inertia' => 'true',
        'X-Inertia-Version' => $version,
        'X-Inertia-Partial-Component' => 'dashboard',
        'X-Inertia-Partial-Data' => 'signupTrend,recentUsers,attentionQueue',
    ]);

    $response->assertOk();

    $payload = $response->json();

    expect($payload['component'])->toBe('dashboard');
    expect($payload['props']['signupTrend'])->toHaveCount(14);
    expect($payload['props']['recentUsers'])->toBeArray();
    expect($payload['props']['attentionQueue'])->toBeArray();
});
