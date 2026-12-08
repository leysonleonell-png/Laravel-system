<?php

namespace App\Http\Controllers;

use App\Http\Requests\UserStoreRequest;
use App\Http\Requests\UserUpdateRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class UserManagementController extends Controller
{
    /**
     * Display a listing of the users.
     */
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', User::class);

        $validated = $request->validate([
            'search' => ['sometimes', 'nullable', 'string', 'max:255'],
            'role' => ['sometimes', 'nullable', 'string', Rule::exists('roles', 'name')],
            'verified' => ['sometimes', 'nullable', 'string', 'in:all,verified,unverified'],
            'sort' => ['sometimes', 'nullable', 'string', 'in:newest,oldest,name-asc,name-desc'],
            'per_page' => ['sometimes', 'nullable', 'integer', 'in:8,12,24'],
        ]);

        $search = trim((string) ($validated['search'] ?? ''));
        $role = $validated['role'] ?? null;
        $verified = $validated['verified'] ?? 'all';
        $sort = $validated['sort'] ?? 'newest';
        $perPage = (int) ($validated['per_page'] ?? 12);

        $users = User::query()
            ->with('roles:id,name')
            ->when($search !== '', fn ($query) => $query->where(fn ($inner) => $inner
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")))
            ->when($role, fn ($query) => $query->where('role', $role))
            ->when($verified === 'verified', fn ($query) => $query->whereNotNull('email_verified_at'))
            ->when($verified === 'unverified', fn ($query) => $query->whereNull('email_verified_at'))
            ->when($sort === 'name-asc', fn ($query) => $query->orderBy('name'))
            ->when($sort === 'name-desc', fn ($query) => $query->orderByDesc('name'))
            ->when($sort === 'oldest', fn ($query) => $query->oldest())
            ->when(! in_array($sort, ['name-asc', 'name-desc', 'oldest'], true), fn ($query) => $query->latest())
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'is_verified' => $user->email_verified_at !== null,
                'created_at' => $user->created_at?->toDateTimeString(),
            ]);

        return Inertia::render('users/index', [
            'users' => $users,
            'allRoles' => Role::query()->where('guard_name', 'web')->orderBy('name')->pluck('name')->all(),
            'filters' => [
                'search' => $search,
                'role' => $role,
                'verified' => $verified,
                'sort' => $sort,
                'per_page' => $perPage,
            ],
        ]);
    }

    /**
     * Store a newly created user in storage.
     */
    public function store(UserStoreRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $user = User::create($validated);
        $user->assignSingleRole($validated['role']);

        $this->forgetUserCaches();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('User created.')]);

        return to_route('users.index');
    }

    /**
     * Update the specified user.
     */
    public function update(UserUpdateRequest $request, User $user): RedirectResponse
    {
        $data = $request->validated();

        $password = $data['password'] ?? null;
        unset($data['password'], $data['password_confirmation']);

        if (! empty($password)) {
            $user->password = $password;
        }

        $user->fill($data);

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $user->save();
        $user->assignSingleRole($data['role']);

        $this->forgetUserCaches();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('User updated.')]);

        return to_route('users.index');
    }

    /**
     * Remove the specified user from storage.
     */
    public function destroy(User $user): RedirectResponse
    {
        if (Auth::id() === $user->id) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __('You cannot delete your own account.')]);

            return to_route('users.index');
        }

        Gate::authorize('delete', $user);

        $user->delete();

        $this->forgetUserCaches();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('User deleted.')]);

        return to_route('users.index');
    }

    /**
     * Resend the verification notification to an unverified user.
     */
    public function resendVerification(User $user): RedirectResponse
    {
        Gate::authorize('update', $user);

        if ($user->email_verified_at !== null) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __('That account is already verified.')]);

            return to_route('users.index');
        }

        $user->sendEmailVerificationNotification();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Verification link sent.')]);

        return to_route('users.index');
    }

    /**
     * Manually mark a user as verified.
     */
    public function verify(User $user): RedirectResponse
    {
        Gate::authorize('update', $user);

        if ($user->email_verified_at === null) {
            $user->forceFill(['email_verified_at' => now()])->save();
            $this->forgetUserCaches();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('User marked as verified.')]);

        return to_route('users.index');
    }

    /**
     * Clear the cached aggregates affected by user changes.
     */
    private function forgetUserCaches(): void
    {
        Cache::forget('welcome:community');

        foreach ([7, 14, 30] as $range) {
            Cache::forget('dashboard:stats:'.$range.':'.today()->toDateString());
        }
    }
}
