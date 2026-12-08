<?php

namespace App\Http\Controllers;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class DashboardController extends Controller
{
    /**
     * Display the application dashboard with live user insights.
     */
    public function __invoke(Request $request): Response
    {
        $validated = $request->validate([
            'range' => ['sometimes', 'bail', 'integer', 'in:7,14,30'],
        ]);

        $range = (int) ($validated['range'] ?? 14);

        $stats = Cache::remember(
            'dashboard:stats:'.$range.':'.today()->toDateString(),
            300,
            fn (): array => $this->aggregateStats($range),
        );

        $trendStart = Carbon::now()->subDays($range - 1)->startOfDay();

        return Inertia::render('dashboard', [
            'stats' => $stats['stats'],
            'roleStats' => $stats['roleStats'],
            'activeRange' => $range,
            'allRoles' => Role::query()->where('guard_name', 'web')->orderBy('name')->pluck('name')->all(),
            'signupTrend' => Inertia::defer(fn (): array => $this->signupTrend($trendStart, $range)),
            // Member lists carry names and emails: only resolve them for
            // accounts allowed to manage users, everyone else gets [].
            'recentUsers' => Inertia::defer(fn (): array => $request->user()?->can('viewAny', User::class) ? $this->recentUsers() : []),
            'attentionQueue' => Inertia::defer(fn (): array => $request->user()?->can('viewAny', User::class) ? $this->attentionQueue() : []),
        ]);
    }

    /**
     * Aggregate the cached headline counters for the dashboard.
     *
     * @return array{stats: array<string, int>, roleStats: array<string, int>}
     */
    private function aggregateStats(int $range): array
    {
        $now = Carbon::now();
        $weekAgo = $now->copy()->subDays(7);
        $priorWeekStart = $now->copy()->subDays(14);
        $monthStart = $now->copy()->startOfMonth();
        $todayStart = $now->copy()->startOfDay();

        $totalUsers = User::count();
        $newLast7Days = User::where('created_at', '>=', $weekAgo)->count();
        $newPrior7Days = User::where('created_at', '>=', $priorWeekStart)
            ->where('created_at', '<', $weekAgo)
            ->count();
        $newThisMonth = User::where('created_at', '>=', $monthStart)->count();
        $newToday = User::where('created_at', '>=', $todayStart)->count();
        $verifiedUsers = User::whereNotNull('email_verified_at')->count();

        $weeklyDelta = $newLast7Days - $newPrior7Days;
        $weeklyDeltaPct = $newPrior7Days > 0
            ? (int) round(($weeklyDelta / $newPrior7Days) * 100)
            : ($newLast7Days > 0 ? 100 : 0);

        $superAdmins = User::whereIn('role', ['super_admin', 'superadmin'])->count();
        $admins = User::whereIn('role', ['admin'])->count();
        $regularUsers = User::whereIn('role', ['user', 'member', 'student'])->count();

        return [
            'stats' => [
                'totalUsers' => $totalUsers,
                'newLast7Days' => $newLast7Days,
                'newPrior7Days' => $newPrior7Days,
                'weeklyDelta' => $weeklyDelta,
                'weeklyDeltaPct' => $weeklyDeltaPct,
                'newThisMonth' => $newThisMonth,
                'newToday' => $newToday,
                'verifiedUsers' => $verifiedUsers,
                'verifiedShare' => $totalUsers > 0 ? (int) round(($verifiedUsers / $totalUsers) * 100) : 0,
            ],
            'roleStats' => [
                'totalUsers' => $totalUsers,
                'totalSuperAdmins' => $superAdmins,
                'totalAdmins' => $admins,
                'totalRegularUsers' => $regularUsers,
                // Legacy aliases kept for any existing consumers.
                'totalTeachersStaff' => $admins,
                'totalStudents' => $regularUsers,
            ],
        ];
    }

    /**
     * Build the per-day signup series for the selected range.
     *
     * @return array<int, array{date: string, label: string, count: int}>
     */
    private function signupTrend(Carbon $trendStart, int $range): array
    {
        $signupsByDay = User::query()
            ->select(DB::raw('DATE(created_at) as day'), DB::raw('COUNT(*) as total'))
            ->where('created_at', '>=', $trendStart)
            ->groupBy('day')
            ->pluck('total', 'day');

        return collect(range(0, $range - 1))->map(function (int $offset) use ($trendStart, $signupsByDay): array {
            $date = $trendStart->copy()->addDays($offset);

            return [
                'date' => $date->toDateString(),
                'label' => $date->format('M j'),
                'count' => (int) ($signupsByDay[$date->toDateString()] ?? 0),
            ];
        })->all();
    }

    /**
     * Get the most recently joined users.
     *
     * @return array<int, array{id: int, name: string, email: string, role: string, is_verified: bool, created_at: string|null}>
     */
    private function recentUsers(): array
    {
        return User::query()
            ->latest()
            ->limit(8)
            ->get(['id', 'name', 'email', 'role', 'email_verified_at', 'created_at'])
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role ?? 'user',
                'is_verified' => $user->email_verified_at !== null,
                'created_at' => $user->created_at?->toDateTimeString(),
            ])->all();
    }

    /**
     * Get the oldest unverified accounts that need attention.
     *
     * @return array<int, array{id: int, name: string, email: string, created_at: string|null}>
     */
    private function attentionQueue(): array
    {
        return User::query()
            ->whereNull('email_verified_at')
            ->oldest()
            ->limit(5)
            ->get(['id', 'name', 'email', 'created_at'])
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'created_at' => $user->created_at?->toDateTimeString(),
            ])->all();
    }
}
