import { Link } from '@inertiajs/react';
import type { InertiaLinkProps } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function DashboardMetric({
    title,
    value,
    description,
    icon: Icon,
    iconClass,
    href,
}: {
    title: string;
    value: number;
    description: string;
    icon: LucideIcon;
    iconClass: string;
    href?: InertiaLinkProps['href'];
}) {
    const content = (
        <>
            <span
                aria-hidden
                className="pointer-events-none absolute -top-12 -right-10 size-36 rounded-full border-[18px] border-primary/[0.035]"
            />
            <span
                aria-hidden
                className="absolute inset-x-5 bottom-0 h-0.5 bg-linear-to-r from-brand-500/70 to-brand-500/0"
            />
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-muted-foreground">
                    {title}
                </p>
                <span
                    className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-current/10 ring-inset',
                        iconClass,
                    )}
                >
                    <Icon className="size-4.5" aria-hidden />
                </span>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                {value.toLocaleString('en-US')}
            </p>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                <p className="text-xs leading-5 text-muted-foreground">
                    {description}
                </p>
                {href && (
                    <ArrowUpRight
                        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
                        aria-hidden
                    />
                )}
            </div>
        </>
    );
    const className =
        'relative overflow-hidden rounded-2xl border border-border bg-linear-to-br from-card via-card to-brand-50/50 p-4 shadow-xs dark:to-brand-950/20';

    return href ? (
        <Link
            href={href}
            prefetch
            className={cn(
                className,
                'group block transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-1 hover:border-brand-700/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transform-none',
            )}
            aria-label={`${title}: ${value.toLocaleString('en-US')}. View users`}
        >
            {content}
        </Link>
    ) : (
        <article className={className}>{content}</article>
    );
}
