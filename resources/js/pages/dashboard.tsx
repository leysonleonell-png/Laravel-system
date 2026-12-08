import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    BadgeCheck,
    CalendarDays,
    ChevronRight,
    Eye,
    EyeOff,
    Stethoscope,
    KeyRound,
    Loader2,
    ShieldCheck,
    TrendingDown,
    TrendingUp,
    UserCheck,
    UserPlus,
    Users,
    Keyboard,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { index as clinicManagement } from '@/actions/App/Http/Controllers/ClinicManagementController';
import { store as storeUser } from '@/actions/App/Http/Controllers/UserManagementController';
import { InlineRefreshIndicator } from '@/components/auto-refresh-indicator';
import { CommandPalette } from '@/components/command-palette';
import { DashboardMetric } from '@/components/dashboard-metric';
import { TrendChartSkeleton } from '@/components/dashboard-skeleton';
import { EnhancedEmptyState } from '@/components/enhanced-empty-state';
import { KeyboardShortcutsHelp } from '@/components/keyboard-shortcuts';
import { TrendChart } from '@/components/trend-chart';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { VerificationStatus } from '@/components/verification-status';
import { useAuthz } from '@/hooks/use-authz';
import { useAutoRefresh } from '@/hooks/use-auto-refresh';
import { roleBadgeClass, roleLabel } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as permissionsIndex } from '@/routes/permissions';
import { index as rolesIndex } from '@/routes/roles';
import { index as usersIndex } from '@/routes/users';
import type { Auth } from '@/types';

// New UX enhancements

type DashboardStats = {
    totalUsers: number;
    newLast7Days: number;
    newPrior7Days: number;
    weeklyDelta: number;
    weeklyDeltaPct: number;
    newThisMonth: number;
    newToday: number;
    verifiedUsers: number;
    verifiedShare: number;
};

type RoleStats = {
    totalUsers: number;
    totalSuperAdmins: number;
    totalAdmins: number;
    totalRegularUsers: number;
    totalTeachersStaff?: number;
    totalStudents?: number;
};

type RecentUser = {
    id: number;
    name: string;
    email: string;
    role?: string;
    is_verified: boolean;
    created_at?: string | null;
};

type AttentionUser = {
    id: number;
    name: string;
    email: string;
    created_at?: string | null;
};

type SignupPoint = {
    date: string;
    label: string;
    count: number;
};

type DashboardProps = {
    stats: DashboardStats;
    roleStats?: RoleStats;
    activeRange: number;
    allRoles?: string[];
    signupTrend?: SignupPoint[];
    recentUsers?: RecentUser[];
    attentionQueue?: AttentionUser[];
};

function initials(name: string): string {
    const parts = name.split(' ').filter(Boolean).slice(0, 2);

    if (parts.length === 0) {
        return 'U';
    }

    if (parts.length === 1) {
        return (parts[0][0] ?? 'U').toUpperCase();
    }

    return parts.map((part) => part[0]?.toUpperCase() ?? '').join('');
}

function formatDate(value?: string | null): string {
    if (!value) {
        return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

function VerificationRing({ share }: { share: number }) {
    const radius = 34;
    const circumference = 2 * Math.PI * radius;

    return (
        <div className="relative size-28 shrink-0">
            <svg
                viewBox="0 0 84 84"
                className="size-28 -rotate-90 drop-shadow-[0_6px_16px_rgba(16,185,129,0.25)]"
            >
                <circle
                    cx="42"
                    cy="42"
                    r={radius}
                    fill="none"
                    strokeWidth="10"
                    className="stroke-muted"
                />
                <circle
                    cx="42"
                    cy="42"
                    r={radius}
                    fill="none"
                    strokeWidth="10"
                    strokeLinecap="round"
                    className={cn(
                        'transition-all duration-1000 motion-reduce:transition-none',
                        share >= 100 ? 'stroke-success' : 'stroke-warning',
                    )}
                    strokeDasharray={circumference}
                    strokeDashoffset={
                        circumference - (share / 100) * circumference
                    }
                />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xl font-semibold text-foreground tabular-nums">
                {share}%
            </span>
        </div>
    );
}

export default function Dashboard({
    stats,
    roleStats,
    activeRange,
    allRoles = [],
    signupTrend,
    recentUsers,
    attentionQueue,
}: DashboardProps) {
    const {
        auth: { user: currentUser },
    } = usePage<{ auth: Auth }>().props;
    const { can, hasRole, roles, permissions } = useAuthz();
    const canViewUsers = can('users.view');
    const canCreateUsers = can('users.create');

    const [createOpen, setCreateOpen] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [switchingRange, setSwitchingRange] = useState(false);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const [lastRefreshed, setLastRefreshed] = useState<Date | null>(new Date());

    // Auto-refresh (every 60 seconds)
    const {
        isEnabled: autoRefreshEnabled,
        toggle: toggleAutoRefresh,
        refresh: manualRefresh,
        isRefreshing: autoRefreshing,
    } = useAutoRefresh({
        interval: 60000,
        enabled: true,
        only: [
            'stats',
            'roleStats',
            'recentUsers',
            'attentionQueue',
            'signupTrend',
        ],
        onRefresh: () => setLastRefreshed(new Date()),
    });

    const createForm = useForm({
        name: '',
        email: '',
        role: 'user' as string,
        password: '',
        password_confirmation: '',
    });

    const displayName = currentUser.name.trim() || 'there';
    const primaryRole = roles[0] ?? 'user';
    const hour = new Date().getHours();
    const greeting =
        hour < 12
            ? 'Good morning'
            : hour < 18
              ? 'Good afternoon'
              : 'Good evening';
    const todayLong = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });

    const totals: RoleStats = roleStats ?? {
        totalUsers: stats.totalUsers,
        totalSuperAdmins: 0,
        totalAdmins: 0,
        totalRegularUsers: 0,
    };

    // Handle keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            // Cmd/Ctrl + / for shortcuts help
            if ((event.metaKey || event.ctrlKey) && event.key === '/') {
                if (
                    event.target instanceof HTMLElement &&
                    !['INPUT', 'TEXTAREA', 'SELECT'].includes(
                        event.target.tagName,
                    )
                ) {
                    event.preventDefault();
                    setShortcutsOpen(true);
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const openCreate = () => {
        createForm.reset();
        createForm.clearErrors();
        setShowPassword(false);
        setCreateOpen(true);
    };

    const handleCreate = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        createForm.post(storeUser.url(), {
            preserveScroll: true,
            onSuccess: () => {
                setCreateOpen(false);
                createForm.reset();
                toast.success('User created');
                router.reload({
                    only: [
                        'stats',
                        'roleStats',
                        'recentUsers',
                        'attentionQueue',
                        'signupTrend',
                    ],
                });
            },
            onError: () => {
                toast.error('Could not create user. Review the form.');
            },
        });
    };

    const changeRange = (next: number) => {
        if (next === activeRange || switchingRange) {
            return;
        }

        setSwitchingRange(true);
        router.get(
            dashboard(),
            { range: next },
            {
                only: ['signupTrend', 'activeRange'],
                preserveState: true,
                preserveScroll: true,
                onFinish: () => setSwitchingRange(false),
            },
        );
    };

    const statCards = [
        {
            title: 'Total users',
            value: totals.totalUsers,
            description: 'Registered clinic accounts',
            icon: Users,
            iconClass:
                'bg-brand-100 text-brand-700 ring-brand-200 dark:bg-brand-700/20 dark:text-brand-300 dark:ring-brand-500/20',
            href: canViewUsers ? usersIndex() : undefined,
        },
        {
            title: 'Super admins',
            value: totals.totalSuperAdmins,
            description: 'Full system access',
            icon: ShieldCheck,
            iconClass:
                'bg-brand-100 text-brand-700 ring-brand-200 dark:bg-brand-700/20 dark:text-brand-300 dark:ring-brand-500/20',
            href: canViewUsers
                ? usersIndex({ query: { role: 'super_admin' } })
                : undefined,
        },
        {
            title: 'Admins',
            value: totals.totalAdmins,
            description: 'Administrative access',
            icon: UserCheck,
            iconClass:
                'bg-brand-100 text-brand-700 ring-brand-200 dark:bg-brand-700/20 dark:text-brand-300 dark:ring-brand-500/20',
            href: canViewUsers
                ? usersIndex({ query: { role: 'admin' } })
                : undefined,
        },
        {
            title: 'Standard users',
            value: totals.totalRegularUsers,
            description: 'Standard account access',
            icon: Stethoscope,
            iconClass:
                'bg-brand-100 text-brand-700 ring-brand-200 dark:bg-brand-700/20 dark:text-brand-300 dark:ring-brand-500/20',
            href: canViewUsers
                ? usersIndex({ query: { role: 'user' } })
                : undefined,
        },
    ];

    return (
        <>
            <Head title="Dashboard" />

            {/* Global UX Components */}
            <CommandPalette />
            <KeyboardShortcutsHelp
                isOpen={shortcutsOpen}
                onClose={() => setShortcutsOpen(false)}
            />

            <div className="page-shell space-y-4 p-4 text-foreground sm:p-5 lg:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="mb-1 text-[10px] font-semibold tracking-[0.18em] text-primary uppercase">
                            Your workspace at a glance
                        </p>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Dashboard
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Monitor your team, account activity, and access.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <InlineRefreshIndicator
                            isEnabled={autoRefreshEnabled}
                            isRefreshing={autoRefreshing}
                            lastRefreshed={lastRefreshed}
                            onToggle={toggleAutoRefresh}
                            onRefresh={manualRefresh}
                        />
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setShortcutsOpen(true)}
                            aria-label="Show keyboard shortcuts"
                        >
                            <Keyboard className="size-4" aria-hidden />
                            <span className="hidden sm:inline">Shortcuts</span>
                        </Button>
                    </div>
                </div>

                <section
                    aria-label="Account overview"
                    className="relative isolate flex flex-col gap-4 overflow-hidden rounded-2xl border border-brand-800 bg-linear-to-br from-brand-950 via-brand-900 to-brand-800 px-5 py-6 text-white shadow-xl shadow-brand-950/10 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-7"
                >
                    <div
                        aria-hidden
                        className="pointer-events-none absolute -top-24 -right-12 -z-10 size-64 rounded-full border-[32px] border-brand-500/5"
                    />
                    <div
                        aria-hidden
                        className="pointer-events-none absolute -right-3 -bottom-20 -z-10 size-48 rounded-full border border-brand-500/10"
                    />
                    <div className="flex min-w-0 items-start gap-4">
                        <span
                            aria-hidden
                            className="hidden size-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-brand-100 shadow-xs ring-1 ring-white/20 sm:flex"
                        >
                            <Stethoscope className="size-6" />
                        </span>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-100">
                                <span>{todayLong}</span>
                                <span
                                    className={cn(
                                        'rounded-full border border-white/20 bg-white/10 px-2 py-0.5 font-medium text-white',
                                    )}
                                >
                                    {roleLabel(primaryRole)}
                                </span>
                            </div>
                            <h2 className="mt-2 text-xl font-semibold tracking-tight text-balance sm:text-2xl">
                                {greeting}, {displayName}
                            </h2>
                            <p className="mt-3 max-w-lg text-sm leading-6 text-brand-100">
                                Review activity and keep account access up to
                                date.
                            </p>
                        </div>
                    </div>
                    {canCreateUsers && (
                        <Button
                            type="button"
                            onClick={openCreate}
                            className="h-11 w-full shrink-0 rounded-xl bg-white px-5 text-brand-900 shadow-sm hover:bg-brand-100 sm:w-auto"
                        >
                            <UserPlus className="size-4" aria-hidden />
                            Add user
                        </Button>
                    )}
                </section>

                <section
                    aria-label="Account statistics"
                    className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
                >
                    {statCards.map((card) => (
                        <DashboardMetric key={card.title} {...card} />
                    ))}
                </section>

                {/* Trend + verification */}
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                    <div
                        className="min-w-0 rounded-2xl border bg-card p-5 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.2)]"
                        style={{ animationDelay: '180ms' }}
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
                                    <span className="flex size-8 items-center justify-center rounded-lg bg-brand-100 text-brand-700 ring-1 ring-brand-700/15 dark:bg-brand-700/20 dark:text-brand-300">
                                        <CalendarDays className="size-4" />
                                    </span>
                                    New accounts trend
                                </h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Daily signups for the selected range.
                                </p>
                            </div>
                            <div
                                className="flex items-center gap-1 rounded-xl border bg-muted/60 p-1"
                                role="group"
                                aria-label="Trend range"
                            >
                                {[7, 14, 30].map((option) => (
                                    <button
                                        key={option}
                                        type="button"
                                        disabled={switchingRange}
                                        onClick={() => changeRange(option)}
                                        aria-pressed={activeRange === option}
                                        className={cn(
                                            'rounded-lg px-3 py-1.5 text-xs font-bold transition active:scale-95 disabled:opacity-60',
                                            activeRange === option
                                                ? 'bg-card text-foreground shadow-sm ring-1 ring-border'
                                                : 'text-muted-foreground hover:bg-card/60 hover:text-foreground',
                                        )}
                                    >
                                        {option} days
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="mt-4">
                            {signupTrend === undefined || switchingRange ? (
                                <TrendChartSkeleton range={activeRange} />
                            ) : (
                                <>
                                    <TrendChart
                                        points={signupTrend}
                                        ariaLabel={`New accounts trend for the last ${activeRange} days, ${stats.newThisMonth} new this month`}
                                    />
                                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold">
                                        {stats.weeklyDelta >= 0 ? (
                                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-emerald-700 ring-1 ring-emerald-200">
                                                <TrendingUp className="size-3.5" />
                                                +{stats.weeklyDelta} (
                                                {stats.weeklyDeltaPct}%) vs
                                                prior week
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-amber-700 ring-1 ring-amber-200">
                                                <TrendingDown className="size-3.5" />
                                                {stats.weeklyDelta} (
                                                {stats.weeklyDeltaPct}%) vs
                                                prior week
                                            </span>
                                        )}
                                        <span className="text-slate-400">
                                            · {stats.newThisMonth} new this
                                            month
                                        </span>
                                    </p>
                                </>
                            )}
                        </div>
                    </div>

                    <div
                        className={cn(
                            'flex min-w-0 flex-col gap-5 rounded-2xl border bg-card p-5 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.2)]',
                            stats.totalUsers === 0
                                ? 'border-info/25'
                                : stats.verifiedUsers < stats.totalUsers
                                  ? 'border-warning/30'
                                  : 'border-success/30',
                        )}
                        style={{ animationDelay: '240ms' }}
                    >
                        <div>
                            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
                                <span
                                    className={cn(
                                        'flex size-8 items-center justify-center rounded-lg ring-1 ring-current/15',
                                        stats.totalUsers === 0
                                            ? 'bg-info-soft text-info'
                                            : stats.verifiedUsers <
                                                stats.totalUsers
                                              ? 'bg-warning-soft text-warning'
                                              : 'bg-success-soft text-success',
                                    )}
                                >
                                    <BadgeCheck className="size-4" />
                                </span>
                                Verification health
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Share of accounts with verified emails.
                            </p>
                        </div>
                        <div className="flex items-center gap-4">
                            <VerificationRing share={stats.verifiedShare} />
                            <ul className="space-y-2 text-sm">
                                <li className="flex items-center gap-2 text-muted-foreground">
                                    <span className="size-2 rounded-full bg-emerald-500" />
                                    <strong className="text-foreground tabular-nums">
                                        {stats.verifiedUsers}
                                    </strong>{' '}
                                    verified
                                </li>
                                <li className="flex items-center gap-2 text-muted-foreground">
                                    <span className="size-2 rounded-full bg-amber-500" />
                                    <strong className="text-foreground tabular-nums">
                                        {stats.totalUsers - stats.verifiedUsers}
                                    </strong>{' '}
                                    pending
                                </li>
                                <li className="flex items-center gap-2 text-muted-foreground">
                                    <span className="size-2 rounded-full bg-rose-500" />
                                    <strong className="text-foreground tabular-nums">
                                        {stats.newToday}
                                    </strong>{' '}
                                    joined today
                                </li>
                            </ul>
                        </div>
                        <VerificationStatus
                            total={stats.totalUsers}
                            verified={stats.verifiedUsers}
                        />
                    </div>
                </div>

                {/* Recent users / my access + quick actions */}
                <div className="mt-4 grid gap-4 lg:grid-cols-[1.7fr_1fr]">
                    <div
                        className="animate-fade-up rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6"
                        style={{ animationDelay: '300ms' }}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">
                                    {canViewUsers
                                        ? 'Recent Users'
                                        : 'My Access'}
                                </h2>
                                <p className="mt-0.5 text-sm text-muted-foreground">
                                    {canViewUsers
                                        ? 'Latest registered accounts in the system.'
                                        : 'Your role and permissions at a glance.'}
                                </p>
                            </div>
                            {can('users.view') && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="shrink-0 rounded-xl font-bold transition active:scale-95"
                                >
                                    <Link href={usersIndex()} prefetch>
                                        View All
                                    </Link>
                                </Button>
                            )}
                        </div>

                        {canViewUsers ? (
                            <div
                                role="region"
                                aria-label="Recent users table"
                                tabIndex={0}
                                className="table-scroll mt-4 overflow-x-auto"
                            >
                                {recentUsers === undefined ? (
                                    <div className="space-y-3 py-2">
                                        {Array.from({ length: 4 }).map(
                                            (_, index) => (
                                                <div
                                                    key={index}
                                                    className="flex items-center gap-3"
                                                >
                                                    <Skeleton className="size-9 rounded-full" />
                                                    <Skeleton className="h-4 flex-1" />
                                                    <Skeleton className="hidden h-4 w-32 sm:block" />
                                                </div>
                                            ),
                                        )}
                                    </div>
                                ) : recentUsers.length === 0 ? (
                                    <EnhancedEmptyState
                                        illustration="users"
                                        title="No users yet"
                                        description="New accounts will appear here with their role, status, and join date."
                                        primaryAction={
                                            canCreateUsers
                                                ? {
                                                      label: 'Add your first user',
                                                      icon: (
                                                          <UserPlus className="size-4" />
                                                      ),
                                                      onClick: openCreate,
                                                  }
                                                : undefined
                                        }
                                    />
                                ) : (
                                    <table className="w-full min-w-160 text-left text-sm">
                                        <thead>
                                            <tr className="text-xs text-muted-foreground/70">
                                                <th className="rounded-l-xl bg-muted/70 px-4 py-2.5 font-bold">
                                                    Name
                                                </th>
                                                <th className="bg-muted/70 px-4 py-2.5 font-bold">
                                                    Email
                                                </th>
                                                <th className="bg-muted/70 px-4 py-2.5 font-bold">
                                                    Role
                                                </th>
                                                <th className="bg-muted/70 px-4 py-2.5 font-bold">
                                                    Status
                                                </th>
                                                <th className="rounded-r-xl bg-muted/70 px-4 py-2.5 font-bold">
                                                    Date Added
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {recentUsers.map((user) => (
                                                <tr
                                                    key={user.id}
                                                    className="transition-colors hover:bg-slate-50/70"
                                                >
                                                    <td className="px-4 py-3">
                                                        <span className="flex items-center gap-2.5">
                                                            <Avatar className="size-8 ring-1 ring-slate-200">
                                                                <AvatarFallback className="bg-brand-100 text-xs font-bold text-foreground">
                                                                    {initials(
                                                                        user.name,
                                                                    )}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <span className="font-bold whitespace-nowrap text-foreground">
                                                                {user.name}
                                                            </span>
                                                        </span>
                                                    </td>
                                                    <td className="max-w-55 truncate px-4 py-3 text-slate-600">
                                                        {user.email}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span
                                                            className={cn(
                                                                'rounded-lg px-2.5 py-1 text-xs font-bold ring-1',
                                                                roleBadgeClass(
                                                                    user.role,
                                                                ),
                                                            )}
                                                        >
                                                            {roleLabel(
                                                                user.role,
                                                            )}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span
                                                            className={cn(
                                                                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ring-1',
                                                                user.is_verified
                                                                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                                                                    : 'bg-amber-50 text-amber-700 ring-amber-200',
                                                            )}
                                                        >
                                                            <span
                                                                className={cn(
                                                                    'size-1.5 rounded-full',
                                                                    user.is_verified
                                                                        ? 'bg-emerald-500'
                                                                        : 'bg-amber-500',
                                                                )}
                                                            />
                                                            {user.is_verified
                                                                ? 'Active'
                                                                : 'Pending'}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                                                        {formatDate(
                                                            user.created_at,
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        ) : (
                            <div className="mt-4 space-y-4">
                                <div className="flex items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-4">
                                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-semibold text-white">
                                        {initials(currentUser.name)}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-semibold text-foreground">
                                            {currentUser.name}
                                        </span>
                                        <span className="block truncate text-xs text-slate-500">
                                            {currentUser.email}
                                        </span>
                                    </span>
                                    <span
                                        className={cn(
                                            'shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ring-1',
                                            roleBadgeClass(primaryRole),
                                        )}
                                    >
                                        {roleLabel(primaryRole)}
                                    </span>
                                </div>
                                <dl className="grid grid-cols-2 gap-3">
                                    <div className="rounded-2xl border border-slate-200 p-4">
                                        <dt className="text-xs text-slate-500">
                                            My roles
                                        </dt>
                                        <dd className="mt-1 text-2xl font-semibold text-foreground tabular-nums">
                                            {roles.length}
                                        </dd>
                                    </div>
                                    <div className="rounded-2xl border border-slate-200 p-4">
                                        <dt className="text-xs text-slate-500">
                                            My permissions
                                        </dt>
                                        <dd className="mt-1 text-2xl font-semibold text-foreground tabular-nums">
                                            {permissions.length}
                                        </dd>
                                    </div>
                                </dl>
                                {roles.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                        {roles.map((role) => (
                                            <span
                                                key={role}
                                                className={cn(
                                                    'rounded-lg px-2 py-1 text-xs font-bold ring-1',
                                                    roleBadgeClass(role),
                                                )}
                                            >
                                                {roleLabel(role)}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                                    {currentUser.email_verified_at ? (
                                        <>
                                            <BadgeCheck className="size-4 text-emerald-600" />
                                            Email verified — you have full
                                            access to your role.
                                        </>
                                    ) : (
                                        'Email not verified yet — check your inbox to finish setup.'
                                    )}
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="space-y-4">
                        {/* Quick actions */}
                        <div
                            className="animate-fade-up rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6"
                            style={{ animationDelay: '360ms' }}
                        >
                            <h2 className="text-lg font-semibold text-foreground">
                                Quick Actions
                            </h2>
                            <p className="mt-0.5 text-sm text-muted-foreground">
                                Common tasks to manage your clinic community.
                            </p>
                            <div className="mt-4 space-y-3">
                                {can('users.create') && (
                                    <button
                                        type="button"
                                        onClick={openCreate}
                                        className="group flex w-full items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-3.5 text-left transition hover:bg-brand-50 hover:shadow-md active:scale-[.99] dark:border-brand-500/20 dark:bg-brand-500/10 dark:hover:bg-brand-500/15"
                                    >
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-brand-800 to-brand-600 text-white shadow-sm transition-transform">
                                            <UserPlus className="size-5" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-sm font-semibold text-foreground">
                                                Add New User
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                Create a new user, admin, or
                                                super admin account
                                            </span>
                                        </span>
                                        <ChevronRight className="size-5 shrink-0 text-brand-700 transition-transform group-hover:translate-x-0.5 dark:text-brand-300" />
                                    </button>
                                )}
                                {can('users.view') && (
                                    <Link
                                        href={usersIndex()}
                                        prefetch
                                        className="group flex w-full items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-3.5 text-left transition hover:bg-brand-50 hover:shadow-md active:scale-[.99] dark:border-brand-500/20 dark:bg-brand-500/10 dark:hover:bg-brand-500/15"
                                    >
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-brand-800 to-brand-600 text-white shadow-sm transition-transform">
                                            <Users className="size-5" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-sm font-semibold text-foreground">
                                                Manage Users
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                View, edit, and manage all
                                                accounts
                                            </span>
                                        </span>
                                        <ChevronRight className="size-5 shrink-0 text-brand-700 transition-transform group-hover:translate-x-0.5 dark:text-brand-300" />
                                    </Link>
                                )}
                                {can('roles.view') && (
                                    <Link
                                        href={rolesIndex()}
                                        prefetch
                                        className="group flex w-full items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-3.5 text-left transition hover:bg-brand-50 hover:shadow-md active:scale-[.99] dark:border-brand-500/20 dark:bg-brand-500/10 dark:hover:bg-brand-500/15"
                                    >
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-brand-800 to-brand-600 text-white shadow-sm transition-transform">
                                            <ShieldCheck className="size-5" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-sm font-semibold text-foreground">
                                                Access Roles
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                View roles and their permissions
                                            </span>
                                        </span>
                                        <ChevronRight className="size-5 shrink-0 text-brand-700 transition-transform group-hover:translate-x-0.5 dark:text-brand-300" />
                                    </Link>
                                )}
                                {can('permissions.view') && (
                                    <Link
                                        href={permissionsIndex()}
                                        prefetch
                                        className="group flex w-full items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-3.5 text-left transition hover:bg-brand-50 hover:shadow-md active:scale-[.99] dark:border-brand-500/20 dark:bg-brand-500/10 dark:hover:bg-brand-500/15"
                                    >
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-brand-800 to-brand-600 text-white shadow-sm transition-transform">
                                            <KeyRound className="size-5" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-sm font-semibold text-foreground">
                                                Permissions
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                Browse the permission catalog
                                            </span>
                                        </span>
                                        <ChevronRight className="size-5 shrink-0 text-brand-700 transition-transform group-hover:translate-x-0.5 dark:text-brand-300" />
                                    </Link>
                                )}
                                {(can('clinics.manage') ||
                                    hasRole('admin') ||
                                    hasRole('super_admin')) && (
                                    <Link
                                        href={clinicManagement({
                                            query: { tab: 'appointments' },
                                        })}
                                        className="flex w-full items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-3.5 transition hover:bg-brand-100 dark:border-brand-500/20 dark:bg-brand-500/10 dark:hover:bg-brand-500/20"
                                    >
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-brand-800 to-brand-600 text-white shadow-sm">
                                            <CalendarDays className="size-5" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                                Appointments
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                Schedule visits and manage
                                                check-ins
                                            </span>
                                        </span>
                                    </Link>
                                )}
                            </div>
                        </div>

                        {/* Attention queue */}
                        {canViewUsers && (
                            <div
                                className="animate-fade-up rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6"
                                style={{ animationDelay: '420ms' }}
                            >
                                <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
                                    <span className="flex size-8 items-center justify-center rounded-lg bg-amber-600/10 text-amber-600 ring-1 ring-amber-600/20 dark:text-amber-400">
                                        <UserCheck className="size-4" />
                                    </span>
                                    Needs attention
                                </h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Oldest unverified accounts in the queue.
                                </p>
                                <div className="mt-4">
                                    {attentionQueue === undefined ? (
                                        <div className="space-y-3">
                                            {Array.from({ length: 3 }).map(
                                                (_, index) => (
                                                    <div
                                                        key={index}
                                                        className="flex items-center gap-3"
                                                    >
                                                        <Skeleton className="size-9 rounded-full" />
                                                        <Skeleton className="h-4 flex-1" />
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    ) : attentionQueue.length === 0 ? (
                                        <EnhancedEmptyState
                                            illustration="notifications"
                                            title="All clear"
                                            description="Every account is verified. No action needed."
                                            size="sm"
                                        />
                                    ) : (
                                        <ul className="space-y-3">
                                            {attentionQueue.map((person) => (
                                                <li
                                                    key={person.id}
                                                    className="flex items-center gap-3"
                                                >
                                                    <Avatar className="size-9 shrink-0 ring-1 ring-slate-200">
                                                        <AvatarFallback className="bg-amber-100 text-xs font-bold text-foreground">
                                                            {initials(
                                                                person.name,
                                                            )}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate text-sm font-bold text-foreground">
                                                            {person.name}
                                                        </span>
                                                        <span className="block truncate text-xs text-slate-500">
                                                            {person.email} ·
                                                            joined{' '}
                                                            {formatDate(
                                                                person.created_at,
                                                            )}
                                                        </span>
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                                {attentionQueue !== undefined &&
                                    attentionQueue.length > 0 && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                            className="mt-4 w-full rounded-xl border-brand-200 bg-brand-50/60 font-bold text-brand-800 hover:bg-brand-100"
                                        >
                                            <Link href={usersIndex()} prefetch>
                                                Review all users
                                            </Link>
                                        </Button>
                                    )}
                            </div>
                        )}
                    </div>
                </div>

                {(hasRole('admin') || hasRole('super_admin')) && (
                    <div
                        className="animate-fade-up mt-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6"
                        style={{ animationDelay: '480ms' }}
                    >
                        <h2 className="text-lg font-semibold text-foreground">
                            Manage your clinic
                        </h2>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                            Set up a clinic, register patients, and assign your
                            team before scheduling visits.
                        </p>
                        <div className="mt-4 flex flex-wrap gap-3">
                            <Button asChild>
                                <Link href={clinicManagement()}>
                                    Open clinic operations
                                </Link>
                            </Button>
                            <Button asChild variant="outline">
                                <Link
                                    href={clinicManagement({
                                        query: { tab: 'patients' },
                                    })}
                                >
                                    Patient directory
                                </Link>
                            </Button>
                            <Button asChild variant="outline">
                                <Link
                                    href={clinicManagement({
                                        query: { tab: 'staff' },
                                    })}
                                >
                                    Assign staff to clinics
                                </Link>
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Add new user</DialogTitle>
                        <DialogDescription>
                            Create a user, admin, or super admin account. It
                            will appear in the dashboard lists instantly.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreate} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="dashboard-user-name">Name</Label>
                            <Input
                                id="dashboard-user-name"
                                value={createForm.data.name}
                                onChange={(event) =>
                                    createForm.setData(
                                        'name',
                                        event.target.value,
                                    )
                                }
                                placeholder="Juan Dela Cruz"
                                autoComplete="name"
                            />
                            {createForm.errors.name && (
                                <p className="text-sm text-destructive">
                                    {createForm.errors.name}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="dashboard-user-email">Email</Label>
                            <Input
                                id="dashboard-user-email"
                                type="email"
                                value={createForm.data.email}
                                onChange={(event) =>
                                    createForm.setData(
                                        'email',
                                        event.target.value,
                                    )
                                }
                                placeholder="juan@clinic.example"
                                autoComplete="email"
                            />
                            {createForm.errors.email && (
                                <p className="text-sm text-destructive">
                                    {createForm.errors.email}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="dashboard-user-role">Role</Label>
                            <Select
                                value={createForm.data.role}
                                onValueChange={(value) =>
                                    createForm.setData('role', value)
                                }
                            >
                                <SelectTrigger
                                    id="dashboard-user-role"
                                    className="w-full"
                                >
                                    <SelectValue placeholder="Select role" />
                                </SelectTrigger>
                                <SelectContent>
                                    {hasRole('super_admin') && (
                                        <SelectItem value="super_admin">
                                            Super Admin
                                        </SelectItem>
                                    )}
                                    {allRoles
                                        .filter(
                                            (name) => name !== 'super_admin',
                                        )
                                        .map((name) => (
                                            <SelectItem key={name} value={name}>
                                                {roleLabel(name)}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                            {createForm.errors.role && (
                                <p className="text-sm text-destructive">
                                    {createForm.errors.role}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="dashboard-user-password">
                                Password
                            </Label>
                            <div className="relative">
                                <Input
                                    id="dashboard-user-password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={createForm.data.password}
                                    onChange={(event) =>
                                        createForm.setData(
                                            'password',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Minimum 8 characters"
                                    autoComplete="new-password"
                                    className="pr-10"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword((value) => !value)
                                    }
                                    aria-label={
                                        showPassword
                                            ? 'Hide password'
                                            : 'Show password'
                                    }
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                                >
                                    {showPassword ? (
                                        <EyeOff className="size-4" />
                                    ) : (
                                        <Eye className="size-4" />
                                    )}
                                </button>
                            </div>
                            {createForm.errors.password && (
                                <p className="text-sm text-destructive">
                                    {createForm.errors.password}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="dashboard-user-password-confirmation">
                                Confirm password
                            </Label>
                            <Input
                                id="dashboard-user-password-confirmation"
                                type={showPassword ? 'text' : 'password'}
                                value={createForm.data.password_confirmation}
                                onChange={(event) =>
                                    createForm.setData(
                                        'password_confirmation',
                                        event.target.value,
                                    )
                                }
                                placeholder="Repeat the password"
                                autoComplete="new-password"
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCreateOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={createForm.processing}
                            >
                                {createForm.processing && (
                                    <Loader2 className="size-4 animate-spin" />
                                )}
                                Create user
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
