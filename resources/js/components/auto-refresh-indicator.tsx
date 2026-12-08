import { RotateCw, Pause, Play, Clock, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatTimeRemaining, useAutoRefresh } from '@/hooks/use-auto-refresh';
import { cn } from '@/lib/utils';

interface AutoRefreshIndicatorProps {
    /** Auto-refresh interval in ms */
    interval?: number;
    /** Whether auto-refresh is enabled by default */
    enabled?: boolean;
    /** Data keys to refresh */
    only?: string[];
    /** Callback when refresh occurs */
    onRefresh?: () => void;
    /** Show as compact badge */
    compact?: boolean;
    /** Custom className */
    className?: string;
}

export function AutoRefreshIndicator({
    interval = 60000,
    enabled = true,
    only = [],
    onRefresh,
    compact = false,
    className,
}: AutoRefreshIndicatorProps) {
    const {
        isEnabled,
        toggle,
        refresh,
        lastRefreshed,
        timeUntilNext,
        isRefreshing,
    } = useAutoRefresh({
        interval,
        enabled,
        only,
        onRefresh,
    });

    const statusText = useMemo(() => {
        if (isRefreshing) {
            return 'Refreshing…';
        }

        if (!isEnabled) {
            return 'Paused';
        }

        return `Next in ${formatTimeRemaining(timeUntilNext)}`;
    }, [isRefreshing, isEnabled, timeUntilNext]);

    const lastRefreshText = useMemo(() => {
        if (!lastRefreshed) {
            return 'Never';
        }

        const elapsed = Math.max(0, interval - timeUntilNext);

        if (elapsed < 60000) {
            return 'Just now';
        }

        if (elapsed < 3600000) {
            return `${Math.floor(elapsed / 60000)}m ago`;
        }

        return `${Math.floor(elapsed / 3600000)}h ago`;
    }, [interval, lastRefreshed, timeUntilNext]);

    if (compact) {
        return (
            <div className={cn('flex items-center gap-1.5', className)}>
                <button
                    onClick={toggle}
                    className={cn(
                        'flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition',
                        isEnabled
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20'
                            : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20',
                    )}
                    aria-pressed={isEnabled}
                    aria-label={
                        isEnabled ? 'Pause auto-refresh' : 'Resume auto-refresh'
                    }
                >
                    {isEnabled ? (
                        <>
                            {isRefreshing ? (
                                <RotateCw className="size-3 animate-spin" />
                            ) : (
                                <Pause className="size-3" />
                            )}
                            <span className="hidden sm:inline">
                                {statusText}
                            </span>
                        </>
                    ) : (
                        <>
                            <Play className="size-3" />
                            <span className="hidden sm:inline">Paused</span>
                        </>
                    )}
                </button>
                <button
                    onClick={refresh}
                    disabled={isRefreshing}
                    className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    aria-label="Refresh now"
                >
                    <RotateCw
                        className={cn('size-4', isRefreshing && 'animate-spin')}
                    />
                </button>
            </div>
        );
    }

    return (
        <div
            className={cn(
                'flex items-center gap-3 rounded-xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md',
                className,
            )}
            role="status"
            aria-live="polite"
            aria-label="Auto-refresh status"
        >
            <div
                className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-colors',
                    isEnabled
                        ? 'bg-emerald-50 text-emerald-600 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20'
                        : 'bg-amber-50 text-amber-600 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20',
                )}
            >
                {isRefreshing ? (
                    <RotateCw className="size-5 animate-spin" />
                ) : isEnabled ? (
                    <Wifi className="size-5" />
                ) : (
                    <WifiOff className="size-5" />
                )}
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">
                        {isEnabled
                            ? 'Auto-refresh active'
                            : 'Auto-refresh paused'}
                    </span>
                    {isEnabled && (
                        <span className="text-xs text-muted-foreground">
                            · Every {interval / 1000}s
                        </span>
                    )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                        <Clock className="size-3.5" />
                        {statusText}
                    </span>
                    <span className="flex items-center gap-1">
                        <RotateCw className="size-3.5" />
                        Last updated: {lastRefreshText}
                    </span>
                </div>
            </div>

            <div className="flex items-center gap-2">
                <button
                    onClick={toggle}
                    className={cn(
                        'rounded-lg px-3 py-1.5 text-sm font-medium transition',
                        isEnabled
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20'
                            : 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20',
                    )}
                    aria-pressed={isEnabled}
                >
                    {isEnabled ? 'Pause' : 'Resume'}
                </button>
                <button
                    onClick={refresh}
                    disabled={isRefreshing}
                    className="rounded-lg border bg-background px-3 py-1.5 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
                    aria-label="Refresh now"
                >
                    <RotateCw
                        className={cn('size-4', isRefreshing && 'animate-spin')}
                    />
                    <span className="ml-1 hidden sm:inline">Refresh</span>
                </button>
            </div>
        </div>
    );
}

/** Minimal inline indicator for tight spaces */
export function InlineRefreshIndicator({
    isEnabled = true,
    isRefreshing = false,
    lastRefreshed,
    onToggle,
    onRefresh,
}: {
    isEnabled?: boolean;
    isRefreshing?: boolean;
    lastRefreshed?: Date | null;
    onToggle?: () => void;
    onRefresh?: () => void;
}) {
    const [now, setNow] = useState<number | null>(null);

    useEffect(() => {
        if (!lastRefreshed) {
            return;
        }

        const timer = setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => clearInterval(timer);
    }, [lastRefreshed]);

    return (
        <div
            className="flex items-center gap-2"
            role="group"
            aria-label="Dashboard refresh controls"
        >
            <button
                type="button"
                onClick={onToggle}
                className={cn(
                    'flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition',
                    isEnabled
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20'
                        : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20',
                )}
                aria-pressed={isEnabled}
                aria-label={
                    isEnabled ? 'Pause auto-refresh' : 'Resume auto-refresh'
                }
            >
                {isRefreshing ? (
                    <RotateCw className="size-3 animate-spin" />
                ) : isEnabled ? (
                    <Pause className="size-3" />
                ) : (
                    <Play className="size-3" />
                )}
                <span>
                    {isRefreshing
                        ? 'Refreshing…'
                        : isEnabled
                          ? 'Live'
                          : 'Paused'}
                </span>
            </button>
            {lastRefreshed && (
                <span
                    className="hidden text-xs text-muted-foreground lg:inline"
                    aria-live="off"
                >
                    Updated{' '}
                    {formatTimeRemaining(
                        Math.max(
                            0,
                            (now ?? lastRefreshed.getTime()) -
                                lastRefreshed.getTime(),
                        ),
                    )}{' '}
                    ago
                </span>
            )}
            {onRefresh && (
                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={isRefreshing}
                    className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                    aria-label="Refresh now"
                >
                    <RotateCw
                        className={cn('size-4', isRefreshing && 'animate-spin')}
                    />
                </button>
            )}
        </div>
    );
}
