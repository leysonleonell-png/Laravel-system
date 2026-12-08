import { useCallback, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface TrendPoint {
    date: string;
    label: string;
    count: number;
}

interface TrendChartProps {
    points: TrendPoint[];
    onPointSelect?: (point: TrendPoint, index: number) => void;
    ariaLabel?: string;
    className?: string;
}

export function TrendChart({
    points,
    onPointSelect,
    ariaLabel = 'Trend chart',
    className,
}: TrendChartProps) {
    const [focusedIndex, setFocusedIndex] = useState(-1);
    const [hoveredIndex, setHoveredIndex] = useState(-1);
    const containerRef = useRef<HTMLDivElement>(null);

    const max = Math.max(1, ...points.map((p) => p.count));
    const total = points.reduce((sum, p) => sum + p.count, 0);
    const labelStep = points.length > 16 ? 5 : points.length > 10 ? 2 : 1;

    const handleKeyDown = useCallback(
        (event: React.KeyboardEvent) => {
            switch (event.key) {
                case 'ArrowRight':
                    event.preventDefault();
                    setFocusedIndex((prev) =>
                        Math.min(prev + 1, points.length - 1),
                    );
                    break;
                case 'ArrowLeft':
                    event.preventDefault();
                    setFocusedIndex((prev) => Math.max(prev - 1, 0));
                    break;
                case 'Enter':
                case ' ':
                    event.preventDefault();

                    if (focusedIndex >= 0 && onPointSelect) {
                        onPointSelect(points[focusedIndex], focusedIndex);
                    }

                    break;
                case 'Escape':
                    setFocusedIndex(-1);
                    break;
                case 'Home':
                    event.preventDefault();
                    setFocusedIndex(0);
                    break;
                case 'End':
                    event.preventDefault();
                    setFocusedIndex(points.length - 1);
                    break;
            }
        },
        [points, onPointSelect, focusedIndex],
    );

    const handleFocus = useCallback((index: number) => {
        setFocusedIndex(index);
    }, []);

    const handleBlur = useCallback(() => {
        setFocusedIndex(-1);
    }, []);

    const getBarHeight = (count: number) => {
        const minHeight = count > 0 ? 10 : 5;
        const scaledHeight = (count / max) * 100;

        return Math.max(minHeight, scaledHeight);
    };

    return (
        <div className={cn('relative', className)} ref={containerRef}>
            <div
                className="flex h-40 items-end gap-1.5"
                role="img"
                aria-label={`${ariaLabel}, ${total} total`}
                onKeyDown={handleKeyDown}
                tabIndex={0}
            >
                {points.map((point, index) => {
                    const isFocused = index === focusedIndex;
                    const isHovered = index === hoveredIndex;
                    const isActive = isFocused || isHovered;
                    const height = getBarHeight(point.count);

                    return (
                        <div
                            key={point.date}
                            className={cn(
                                'group relative flex h-full flex-1 items-end rounded-t-md transition-all duration-200 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                                isActive && 'z-10',
                            )}
                            tabIndex={0}
                            role="button"
                            aria-label={`${point.label}: ${point.count} new accounts${isActive ? ', selected' : ''}`}
                            aria-selected={isFocused}
                            onFocus={() => handleFocus(index)}
                            onBlur={handleBlur}
                            onMouseEnter={() => setHoveredIndex(index)}
                            onMouseLeave={() => setHoveredIndex(-1)}
                            onClick={() => onPointSelect?.(point, index)}
                        >
                            <div
                                className={cn(
                                    'w-full rounded-t-md transition-all duration-200',
                                    point.count > 0
                                        ? 'bg-gradient-to-t from-brand-800 via-brand-600 to-brand-400 shadow-[0_6px_16px_-8px_rgba(183,53,100,0.35)] dark:from-brand-500 dark:via-brand-500 dark:to-brand-300'
                                        : 'bg-muted dark:bg-muted',
                                    isActive &&
                                        '-translate-y-0.5 scale-y-[1.02] brightness-110',
                                )}
                                style={{
                                    height: `${height}%`,
                                }}
                                role="img"
                                aria-label={`${point.label}: ${point.count} new accounts`}
                            />
                            <span
                                role="tooltip"
                                className={cn(
                                    'pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 rounded-lg border bg-popover px-2 py-1 text-[11px] font-bold whitespace-nowrap text-popover-foreground shadow-md transition-all duration-150',
                                    isActive
                                        ? '-top-1 -translate-y-full opacity-100'
                                        : '-top-1 -translate-y-full opacity-0',
                                )}
                            >
                                {point.label} · {point.count} new
                            </span>
                        </div>
                    );
                })}
            </div>

            <div className="mt-2 flex gap-1.5" aria-hidden="true">
                {points
                    .filter((_, index) => index % labelStep === 0)
                    .map((point) => (
                        <span
                            key={point.date}
                            className={cn(
                                'flex-1 text-center text-[10px] transition-colors',
                                focusedIndex === points.indexOf(point)
                                    ? 'font-bold text-foreground'
                                    : 'text-slate-400',
                            )}
                        >
                            {point.label}
                        </span>
                    ))}
            </div>

            {/* Summary for screen readers */}
            <div className="sr-only" aria-live="polite">
                {focusedIndex >= 0 && (
                    <p>
                        {points[focusedIndex].label}:{' '}
                        {points[focusedIndex].count} new accounts
                    </p>
                )}
            </div>
        </div>
    );
}

/** Compact sparkline version for tight spaces */
export function SparklineChart({
    points,
    className,
}: {
    points: TrendPoint[];
    className?: string;
}) {
    const max = Math.max(1, ...points.map((p) => p.count));

    return (
        <div
            className={cn('relative h-16 w-full', className)}
            aria-hidden="true"
        >
            <svg
                viewBox={`0 0 ${points.length * 4} 64`}
                className="h-full w-full"
                preserveAspectRatio="none"
            >
                <defs>
                    <linearGradient
                        id="sparkline-gradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                    >
                        <stop
                            offset="0%"
                            stopColor="currentColor"
                            stopOpacity="0.8"
                        />
                        <stop
                            offset="100%"
                            stopColor="currentColor"
                            stopOpacity="0.1"
                        />
                    </linearGradient>
                </defs>
                <path
                    d={points
                        .map((point, index) => {
                            const x = index * 4 + 2;
                            const y = 64 - (point.count / max) * 54 - 5;

                            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                        })
                        .join(' ')}
                    stroke="url(#sparkline-gradient)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    className="text-brand-700 dark:text-brand-300"
                />
                {/* Area fill */}
                <path
                    d={[
                        ...points
                            .map((point, index) => {
                                const x = index * 4 + 2;
                                const y = 64 - (point.count / max) * 54 - 5;

                                return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                            })
                            .join(' '),
                        `L ${(points.length - 1) * 4 + 2} 64`,
                        `L 2 64`,
                        'Z',
                    ].join(' ')}
                    fill="url(#sparkline-gradient)"
                    fillOpacity="0.3"
                    className="text-brand-700 dark:text-brand-300"
                />
            </svg>
        </div>
    );
}
