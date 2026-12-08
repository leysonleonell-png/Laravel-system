<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class WelcomeController extends Controller
{
    /**
     * Show the public landing page with live community data.
     */
    public function __invoke(): Response
    {
        $community = Cache::remember('welcome:community', 3600, function (): array {
            $totalMembers = User::count();
            $verifiedMembers = User::whereNotNull('email_verified_at')->count();
            $newThisWeek = User::where('created_at', '>=', now()->subDays(7))->count();

            $roles = Role::withCount('users')
                ->orderByDesc('users_count')
                ->get()
                ->map(fn (Role $role): array => [
                    'name' => $role->name,
                    'label' => self::roleLabel($role->name),
                    'members' => (int) $role->users_count,
                ])->values()->all();

            $recentMembers = User::query()
                ->latest()
                ->limit(4)
                ->get(['id', 'name', 'role', 'email_verified_at', 'created_at'])
                ->map(fn (User $user): array => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'initials' => self::initials($user->name),
                    'role' => $user->role ?? 'user',
                    'roleLabel' => self::roleLabel($user->role ?? 'user'),
                    'verified' => $user->email_verified_at !== null,
                    'joined' => $user->created_at?->format('M j, Y'),
                ])->all();

            return [
                'totalMembers' => $totalMembers,
                'verifiedMembers' => $verifiedMembers,
                'verifiedShare' => $totalMembers > 0 ? (int) round(($verifiedMembers / $totalMembers) * 100) : 0,
                'rolesCount' => count($roles),
                'newThisWeek' => $newThisWeek,
                'roles' => $roles,
                'recentMembers' => $recentMembers,
            ];
        });

        return Inertia::render('welcome', [
            'community' => $community,
        ]);
    }

    /**
     * Human-readable label for a role name.
     */
    public static function roleLabel(?string $role): string
    {
        $normalized = strtolower((string) $role);

        return match ($normalized) {
            'super_admin', 'superadmin' => 'Super Admin',
            'admin', 'manager' => 'Admin',
            'user', 'member', 'student' => 'User',
            'teacher', 'staff' => 'Staff',
            default => Str::of($normalized)->replace('_', ' ')->title()->toString(),
        };
    }

    /**
     * Initials derived from a display name.
     */
    private static function initials(string $name): string
    {
        $parts = preg_split('/\s+/', trim($name)) ?: [];

        if ($parts === []) {
            return '?';
        }

        $initials = mb_strtoupper(mb_substr($parts[0], 0, 1));

        if (count($parts) > 1) {
            $initials .= mb_strtoupper(mb_substr(end($parts), 0, 1));
        }

        return $initials;
    }
}
