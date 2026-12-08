<?php

use App\Actions\VerifyAdminFace;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    config(['face.enabled' => true]);
    $this->admin = User::factory()->create()->assignSingleRole('admin');
});

function facePayload(string $token = 'challenge'): array
{
    return ['challenge' => $token, 'image' => UploadedFile::fake()->image('face.jpg', 640, 480), 'password' => 'password', 'consent' => true];
}

test('admin must verify before users roles permissions or clinic operations', function (string $route): void {
    $this->actingAs($this->admin)->get(route($route))->assertRedirect(route('admin-face.show'));
})->with(['users.index', 'roles.index', 'permissions.index', 'clinic-management.index', 'dashboard']);

test('ordinary users cannot enroll and retain normal dashboard access', function (): void {
    $user = User::factory()->create()->assignSingleRole('user');
    $this->actingAs($user)->get(route('admin-face.show'))->assertForbidden();
    $this->get(route('dashboard'))->assertOk();
});

test('admin receives enrollment challenge without exposing biometric fields', function (): void {
    $this->actingAs($this->admin)->get(route('admin-face.show'))->assertInertia(fn (Assert $page) => $page
        ->component('auth/face-verification')->where('enrolling', true)->has('challenge')
        ->missing('auth.user.face_embedding')->missing('auth.user.face_version'));
});

test('enrollment encrypts template and requires a separate verification', function (): void {
    $this->mock(VerifyAdminFace::class)->shouldReceive('embedding')->once()->andReturn(array_fill(0, 128, 0.25));
    $this->actingAs($this->admin)->withSession(['admin_face_challenge' => ['token' => 'challenge', 'expires' => time() + 300]])
        ->post(route('admin-face.store'), facePayload())->assertRedirect(route('admin-face.show'));
    $this->admin->refresh();
    expect($this->admin->face_embedding)->toHaveCount(128);
    expect(DB::table('users')->where('id', $this->admin->id)->value('face_embedding'))->not->toContain('[0.25');
    $this->get(route('users.index'))->assertRedirect(route('admin-face.show'));
});

test('successful match unlocks management but reset invalidates it', function (): void {
    $this->admin->forceFill(['face_embedding' => array_fill(0, 128, 0.25), 'face_version' => 'version-one'])->save();
    $this->mock(VerifyAdminFace::class, function ($mock): void {
        $mock->shouldReceive('embedding')->once()->andReturn(array_fill(0, 128, 0.25));
        $mock->shouldReceive('matches')->once()->andReturn(true);
    });
    $this->actingAs($this->admin)->withSession(['admin_face_challenge' => ['token' => 'challenge', 'expires' => time() + 300]])
        ->post(route('admin-face.store'), facePayload())->assertRedirect(route('users.index'));
    $this->get(route('users.index'))->assertOk();
    $this->artisan('admin-face:reset', ['email' => $this->admin->email])->expectsConfirmation('Reset the face template for '.$this->admin->email.'?', 'yes')->assertSuccessful();
    $this->admin->refresh();
    $this->get(route('users.index'))->assertRedirect(route('admin-face.show'));
});

test('incorrect or expired challenge never invokes matching', function (): void {
    $this->mock(VerifyAdminFace::class)->shouldNotReceive('embedding');
    $this->actingAs($this->admin)->withSession(['admin_face_challenge' => ['token' => 'challenge', 'expires' => time() - 1]])
        ->post(route('admin-face.store'), facePayload())->assertSessionHasErrors('image');
});

test('enrollment needs consent and the current password', function (): void {
    $payload = facePayload();
    $payload['password'] = 'wrong-password';
    $payload['consent'] = false;
    $this->actingAs($this->admin)->post(route('admin-face.store'), $payload)->assertSessionHasErrors(['password', 'consent']);
});

test('nonmatching face stays locked and challenge cannot be replayed', function (): void {
    $this->admin->forceFill(['face_embedding' => array_fill(0, 128, 0.25), 'face_version' => 'version-one'])->save();
    $this->mock(VerifyAdminFace::class, function ($mock): void {
        $mock->shouldReceive('embedding')->once()->andReturn(array_fill(0, 128, -0.25));
        $mock->shouldReceive('matches')->once()->andReturn(false);
    });
    $this->actingAs($this->admin)->withSession(['admin_face_challenge' => ['token' => 'challenge', 'expires' => time() + 300]])
        ->post(route('admin-face.store'), facePayload())->assertSessionHasErrors('image');
    $this->post(route('admin-face.store'), facePayload())->assertSessionHasErrors('image');
    $this->get(route('users.index'))->assertRedirect(route('admin-face.show'));
});

test('cosine matching rejects unrelated and malformed embeddings', function (): void {
    $matcher = new VerifyAdminFace;
    $reference = array_fill(0, 128, 0.25);
    expect($matcher->matches($reference, $reference))->toBeTrue()
        ->and($matcher->matches($reference, array_fill(0, 128, -0.25)))->toBeFalse()
        ->and($matcher->matches($reference, []))->toBeFalse()
        ->and($matcher->matches($reference, array_fill(0, 128, 0.0)))->toBeFalse();
});

test('a fresh login clears previous face verification', function (): void {
    $this->admin->forceFill(['face_embedding' => array_fill(0, 128, 0.25), 'face_version' => 'version-one'])->save();
    $this->withSession(['admin_face_verified' => $this->admin->id.':version-one'])
        ->post(route('login.store'), ['email' => $this->admin->email, 'password' => 'password'])
        ->assertRedirect();
    $this->get(route('users.index'))->assertRedirect(route('admin-face.show'));
});

test('unverified administrators cannot submit management changes', function (): void {
    $this->actingAs($this->admin)->post(route('users.store'), [])
        ->assertRedirect(route('admin-face.show'));
});

test('missing face runtime fails closed', function (): void {
    config(['face.python' => base_path('missing-face-runtime.exe')]);
    expect(fn () => (new VerifyAdminFace)->embedding(UploadedFile::fake()->image('face.jpg', 640, 480)))
        ->toThrow(ValidationException::class);
});
