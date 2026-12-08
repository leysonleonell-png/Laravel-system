<?php

namespace App\Http\Controllers;

use App\Actions\VerifyAdminFace;
use App\Http\Requests\AdminFaceRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AdminFaceVerificationController extends Controller
{
    public function show(Request $request): Response
    {
        $challenge = Str::random(64);
        $request->session()->put('admin_face_challenge', ['token' => $challenge, 'expires' => time() + 300]);

        return Inertia::render('auth/face-verification', [
            'enrolling' => ! $request->user()->face_embedding,
            'challenge' => $challenge,
        ]);
    }

    public function store(AdminFaceRequest $request, VerifyAdminFace $matcher): RedirectResponse
    {
        $challenge = $request->session()->pull('admin_face_challenge');
        if (! is_array($challenge) || $challenge['expires'] < time() || ! hash_equals($challenge['token'], $request->string('challenge')->toString())) {
            throw ValidationException::withMessages(['image' => 'This camera session expired. Refresh the page and try again.']);
        }
        $embedding = $matcher->embedding($request->file('image'));
        $user = $request->user();
        if (! $user->face_embedding) {
            DB::transaction(function () use ($user, $embedding): void {
                $locked = User::query()->lockForUpdate()->findOrFail($user->id);
                if ($locked->face_embedding) {
                    throw ValidationException::withMessages(['image' => 'A face is already enrolled. Refresh and verify instead.']);
                }
                $locked->forceFill(['face_embedding' => $embedding, 'face_version' => (string) Str::uuid()])->save();
            });

            return to_route('admin-face.show')->with('status', 'Face enrolled. Take a new capture to verify and continue.');
        }
        if (! $matcher->matches($user->face_embedding, $embedding)) {
            throw ValidationException::withMessages(['image' => 'The face does not match this administrator. Please try again.']);
        }
        $request->session()->regenerate();
        $request->session()->put('admin_face_verified', $user->id.':'.$user->face_version);

        return to_route($user->can('users.view') ? 'users.index' : 'dashboard');
    }
}
