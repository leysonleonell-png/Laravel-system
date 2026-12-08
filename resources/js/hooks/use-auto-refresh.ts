import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseAutoRefreshOptions {
    /** Refresh interval in milliseconds */
    interval?: number;
    /** Whether auto-refresh is enabled */
    enabled?: boolean;
    /** Callback when refresh occurs */
    onRefresh?: () => void;
    /** Only refresh when tab is visible */
    onlyWhenVisible?: boolean;
    /** Data keys to refresh */
    only?: string[];
}

export interface UseAutoRefreshReturn {
    /** Whether auto-refresh is currently enabled */
    isEnabled: boolean;
    /** Toggle auto-refresh on/off */
    toggle: () => void;
    /** Enable auto-refresh */
    enable: () => void;
    /** Disable auto-refresh */
    disable: () => void;
    /** Manually trigger a refresh */
    refresh: () => void;
    /** Time of last refresh */
    lastRefreshed: Date | null;
    /** Time until next refresh (ms) */
    timeUntilNext: number;
    /** Whether a refresh is in progress */
    isRefreshing: boolean;
}

export function useAutoRefresh(
    options: UseAutoRefreshOptions = {},
): UseAutoRefreshReturn {
    const {
        interval = 60000, // 1 minute default
        enabled: initialEnabled = true,
        onRefresh,
        onlyWhenVisible = true,
        only = [],
    } = options;

    const [isEnabled, setIsEnabled] = useState(initialEnabled);
    const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [timeUntilNext, setTimeUntilNext] = useState(0);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const nextRefreshRef = useRef<number>(0);
    const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const refresh = useCallback(() => {
        setIsRefreshing(true);
        const now = Date.now();
        nextRefreshRef.current = now + interval;

        router.reload({
            only,
            onFinish: () => {
                setLastRefreshed(new Date(now));
                setIsRefreshing(false);
                onRefresh?.();
            },
        });
    }, [interval, only, onRefresh]);

    const scheduleNext = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
        }

        if (countdownRef.current) {
            clearInterval(countdownRef.current);
        }

        if (!isEnabled) {
return;
}

        const now = Date.now();
        nextRefreshRef.current = now + interval;

        // Update countdown every second
        countdownRef.current = setInterval(() => {
            setTimeUntilNext(
                Math.max(0, nextRefreshRef.current - Date.now()),
            );
        }, 1000);

        intervalRef.current = setInterval(() => {
            // Check visibility if required
            if (onlyWhenVisible && document.hidden) {
                return;
            }

            refresh();
        }, interval);
    }, [isEnabled, interval, onlyWhenVisible, refresh]);

    const enable = useCallback(() => {
        setIsEnabled(true);
    }, []);

    const disable = useCallback(() => {
        setIsEnabled(false);
    }, []);

    const toggle = useCallback(() => {
        setIsEnabled((prev) => !prev);
    }, []);

    // Initialize and cleanup
    useEffect(() => {
        scheduleNext();

        return () => {
            if (intervalRef.current) {
clearInterval(intervalRef.current);
}

            if (countdownRef.current) {
clearInterval(countdownRef.current);
}
        };
    }, [scheduleNext]);

    // Pause when tab hidden
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden && intervalRef.current) {
                // Don't clear, just let the check in the interval handle it
            } else if (!document.hidden && isEnabled && !intervalRef.current) {
                scheduleNext();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () =>
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange,
            );
    }, [isEnabled, scheduleNext]);

    return {
        isEnabled,
        toggle,
        enable,
        disable,
        refresh,
        lastRefreshed,
        timeUntilNext,
        isRefreshing,
    };
}

/** Format time remaining as human-readable string */
export function formatTimeRemaining(ms: number): string {
    if (ms <= 0) {
return 'now';
}

    const seconds = Math.ceil(ms / 1000);

    if (seconds < 60) {
return `${seconds}s`;
}

    const minutes = Math.ceil(seconds / 60);

    if (minutes < 60) {
return `${minutes}m`;
}

    const hours = Math.ceil(minutes / 60);

    return `${hours}h`;
}
