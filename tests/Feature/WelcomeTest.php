<?php

use App\Models\User;

test('landing page renders with live community data', function () {
    User::factory()->create(['name' => 'Ada Lovelace', 'role' => 'admin', 'email_verified_at' => now()]);
    User::factory()->unverified()->create(['name' => 'Grace Hopper', 'role' => 'user']);

    $response = $this->get(route('home'));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('welcome')
        ->has('community', fn ($community) => $community
            ->where('totalMembers', 2)
            ->where('verifiedMembers', 1)
            ->where('verifiedShare', 50)
            ->where('newThisWeek', 2)
            ->has('roles')
            ->has('recentMembers', 2)
            ->etc()
        )
    );
});

test('landing page exposes recent members newest first without emails', function () {
    User::factory()->create(['name' => 'Ada Lovelace', 'role' => 'super_admin', 'created_at' => now()->subDay()]);
    User::factory()->create(['name' => 'Grace Hopper', 'role' => 'user', 'created_at' => now()]);

    $response = $this->get(route('home'));

    $response->assertOk();
    $community = $response->viewData('page')['props']['community'];

    expect($community['recentMembers'][0]['name'])->toBe('Grace Hopper')
        ->and($community['recentMembers'][0]['roleLabel'])->toBe('User')
        ->and($community['recentMembers'][1]['roleLabel'])->toBe('Super Admin');

    foreach ($community['recentMembers'] as $member) {
        expect($member)->not->toHaveKey('email');
    }
});
