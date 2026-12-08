import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Skeleton for the dashboard stat cards */
export function DashboardStatsSkeleton({ count = 4 }: { count?: number } = {}) {
    return (
        <div
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            aria-hidden="true"
        >
            {Array.from({ length: count }).map((_, index) => (
                <div
                    key={index}
                    className={cn(
                        'animate-pulse rounded-[1.1rem] bg-card p-5 shadow-[0_10px_30px_-24px_rgba(15,42,82,0.7)] ring-1 ring-border',
                        index === 0 && 'ring-brand-100 dark:ring-border',
                        index === 1 && 'ring-brand-100 dark:ring-border',
                        index === 2 && 'ring-brand-100 dark:ring-border',
                        index === 3 && 'ring-brand-100 dark:ring-border',
                    )}
                >
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <Skeleton className="h-4 w-3/4 rounded" />
                            <Skeleton className="mt-3 h-8 w-1/2 rounded" />
                        </div>
                        <Skeleton className="size-12 rounded-2xl ring-1" />
                    </div>
                    <Skeleton className="mt-3 h-4 w-5/6 rounded" />
                </div>
            ))}
        </div>
    );
}

/** Skeleton for the trend chart section */
export function TrendChartSkeleton({ range = 7 }: { range?: number } = {}) {
    return (
        <div
            className="animate-pulse rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6"
            aria-hidden="true"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <Skeleton className="h-6 w-40 rounded" />
                    <Skeleton className="mt-1 h-4 w-48 rounded" />
                </div>
                <div className="flex items-center gap-1 rounded-xl border bg-muted/60 p-1">
                    {[7, 14, 30].map((option) => (
                        <Skeleton
                            key={option}
                            className="h-8 w-16 rounded-lg"
                        />
                    ))}
                </div>
            </div>
            <div className="mt-4">
                <div className="flex h-40 items-end gap-1.5">
                    {Array.from({ length: range }).map((_, index) => (
                        <Skeleton
                            key={index}
                            className="w-full flex-1 rounded-t-md"
                            style={{
                                height: `${18 + ((index * 37) % 70)}%`,
                            }}
                        />
                    ))}
                </div>
                <Skeleton className="mt-3 h-6 w-60 rounded" />
            </div>
        </div>
    );
}

/** Skeleton for the verification ring section */
export function VerificationRingSkeleton() {
    return (
        <div
            className="flex animate-pulse flex-col justify-between gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6"
            aria-hidden="true"
        >
            <div>
                <Skeleton className="h-6 w-48 rounded" />
                <Skeleton className="mt-1 h-4 w-56 rounded" />
            </div>
            <div className="flex items-center gap-4">
                <Skeleton className="size-28 rounded-full ring-1" />
                <ul className="space-y-2">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <li key={index} className="flex items-center gap-2">
                            <Skeleton className="size-2 rounded-full" />
                            <Skeleton className="h-4 w-24 rounded" />
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

/** Skeleton for recent users table */
export function RecentUsersSkeleton({ rows = 4 }: { rows?: number } = {}) {
    return (
        <div
            className="animate-pulse rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6"
            aria-hidden="true"
        >
            <div className="flex items-start justify-between gap-3">
                <div>
                    <Skeleton className="h-6 w-32 rounded" />
                    <Skeleton className="mt-0.5 h-4 w-48 rounded" />
                </div>
                <Skeleton className="h-10 w-24 rounded-xl" />
            </div>
            <div className="table-scroll mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                        <tr className="text-xs text-muted-foreground/70">
                            <th className="rounded-l-xl bg-muted/70 px-4 py-2.5">
                                <Skeleton className="h-4 w-16" />
                            </th>
                            <th className="bg-muted/70 px-4 py-2.5">
                                <Skeleton className="h-4 w-20" />
                            </th>
                            <th className="bg-muted/70 px-4 py-2.5">
                                <Skeleton className="h-4 w-16" />
                            </th>
                            <th className="bg-muted/70 px-4 py-2.5">
                                <Skeleton className="h-4 w-20" />
                            </th>
                            <th className="rounded-r-xl bg-muted/70 px-4 py-2.5">
                                <Skeleton className="h-4 w-24" />
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {Array.from({ length: rows }).map((_, index) => (
                            <tr key={index} className="transition-colors">
                                <td className="px-4 py-3">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <Skeleton className="size-9 rounded-full ring-1" />
                                        <div className="min-w-0">
                                            <Skeleton className="h-4 w-32 rounded" />
                                            <Skeleton className="mt-1 h-3 w-40 rounded" />
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <Skeleton className="h-6 w-28 rounded-lg" />
                                </td>
                                <td className="px-4 py-3">
                                    <Skeleton className="h-6 w-20 rounded-lg" />
                                </td>
                                <td className="px-4 py-3">
                                    <Skeleton className="h-4 w-24 rounded" />
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                    <Skeleton className="h-4 w-28 rounded" />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

/** Skeleton for quick actions */
export function QuickActionsSkeleton({ count = 5 }: { count?: number } = {}) {
    return (
        <div
            className="animate-pulse rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6"
            aria-hidden="true"
        >
            <div className="mb-4">
                <Skeleton className="h-6 w-32 rounded" />
                <Skeleton className="mt-0.5 h-4 w-56 rounded" />
            </div>
            <div className="space-y-3">
                {Array.from({ length: count }).map((_, index) => (
                    <div
                        key={index}
                        className="flex items-center gap-3 rounded-2xl border p-3.5"
                    >
                        <Skeleton className="size-10 rounded-xl" />
                        <div className="min-w-0 flex-1">
                            <Skeleton className="h-4 w-24 rounded" />
                            <Skeleton className="mt-1 h-3 w-40 rounded" />
                        </div>
                        <Skeleton className="size-5" />
                    </div>
                ))}
            </div>
        </div>
    );
}

/** Skeleton for attention queue */
export function AttentionQueueSkeleton({ items = 3 }: { items?: number } = {}) {
    return (
        <div
            className="animate-pulse rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6"
            aria-hidden="true"
        >
            <div className="mb-4">
                <Skeleton className="h-6 w-40 rounded" />
                <Skeleton className="mt-1 h-4 w-48 rounded" />
            </div>
            <div className="space-y-3">
                {Array.from({ length: items }).map((_, index) => (
                    <div key={index} className="flex items-center gap-3">
                        <Skeleton className="size-9 rounded-full ring-1" />
                        <div className="min-w-0 flex-1">
                            <Skeleton className="h-4 w-32 rounded" />
                            <Skeleton className="mt-1 h-3 w-48 rounded" />
                        </div>
                    </div>
                ))}
            </div>
            <Skeleton className="mt-4 h-10 w-full rounded-xl" />
        </div>
    );
}

/** Skeleton for recent announcements */
export function AnnouncementsSkeleton() {
    return (
        <div
            className="animate-pulse rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6"
            aria-hidden="true"
        >
            <div className="mb-4">
                <Skeleton className="h-6 w-40 rounded" />
                <Skeleton className="mt-0.5 h-4 w-56 rounded" />
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-dashed bg-muted/30 p-5">
                <Skeleton className="size-10 rounded-xl" />
                <Skeleton className="h-4 w-full rounded" />
            </div>
        </div>
    );
}

/** Full dashboard skeleton */
export function DashboardSkeleton() {
    return (
        <div
            className="page-shell animate-fade-up min-h-screen space-y-4 bg-muted/40 p-4 text-foreground md:p-6 dark:bg-background"
            aria-busy="true"
            aria-label="Loading dashboard"
        >
            {/* Header skeleton */}
            <div className="flex items-center justify-between gap-4">
                <div>
                    <Skeleton className="h-3 w-24 rounded" />
                    <Skeleton className="mt-1 h-4 w-48 rounded" />
                </div>
                <Skeleton className="hidden h-8 w-36 rounded-full sm:flex" />
            </div>

            {/* Welcome banner skeleton */}
            <div
                className="relative mt-5 flex animate-pulse flex-col gap-5 overflow-hidden rounded-[1.25rem] bg-brand-950 p-6 text-white sm:p-8 lg:flex-row lg:items-center lg:justify-between"
                aria-hidden="true"
            >
                <div>
                    <Skeleton className="h-3 w-32 rounded bg-white/20" />
                    <Skeleton className="mt-3 h-8 w-56 rounded bg-white/20" />
                    <Skeleton className="mt-2 h-4 w-48 rounded bg-white/20" />
                </div>
                <div className="lg:border-l lg:border-white/15 lg:pl-10 lg:text-right">
                    <Skeleton className="h-4 w-36 rounded bg-white/20" />
                    <Skeleton className="mt-1 h-4 w-48 rounded bg-white/20" />
                </div>
            </div>

            {/* Stat cards */}
            <DashboardStatsSkeleton />

            {/* Trend + verification */}
            <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
                <TrendChartSkeleton />
                <VerificationRingSkeleton />
            </div>

            {/* Recent users + quick actions */}
            <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
                <RecentUsersSkeleton />
                <div className="space-y-4">
                    <QuickActionsSkeleton />
                    <AttentionQueueSkeleton />
                </div>
            </div>

            {/* Announcements */}
            <AnnouncementsSkeleton />
        </div>
    );
}
