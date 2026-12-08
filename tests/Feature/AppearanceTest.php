<?php

test('appearance defaults to light so the UI never renders black', function () {
    $response = $this->get(route('home'));

    $response->assertOk();
    expect($response->viewData('appearance'))->toBe('light');
});

test('explicit appearance cookie is still respected', function () {
    $response = $this->withUnencryptedCookies(['appearance' => 'dark'])->get(route('home'));

    $response->assertOk();
    expect($response->viewData('appearance'))->toBe('dark');
});
