import type { LucideIcon } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import DsscLogo from '@/components/dssc-logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type CrudHeroProps = {
    eyebrow?: string;
    title: string;
    description: string;
    icon?: LucideIcon;
    action?: ReactNode;
    className?: string;
};

export function CrudHero({
    eyebrow = 'Clinic Management System',
    title,
    description,
    icon: Icon,
    action,
    className,
}: CrudHeroProps) {
    return (
        <header
            className={cn(
                'relative isolate flex flex-col gap-4 overflow-hidden rounded-2xl border border-brand-200/60 bg-linear-to-br from-card via-brand-50/60 to-brand-100/80 p-5 shadow-[0_6px_24px_-18px_rgba(126,37,68,0.3)] sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-brand-800/60 dark:via-card dark:to-brand-950/50',
                className,
            )}
        >
            <div
                aria-hidden
                className="pointer-events-none absolute -top-20 -right-16 -z-10 size-64 rounded-full border-[40px] border-primary/5"
            />
            <svg
                aria-hidden
                viewBox="0 0 220 140"
                className="pointer-events-none absolute top-0 right-0 -z-10 h-full w-60 text-brand-700 opacity-[0.07] dark:text-brand-200"
            >
                <circle
                    cx="170"
                    cy="65"
                    r="65"
                    fill="none"
                    stroke="currentColor"
                />
                <circle
                    cx="170"
                    cy="65"
                    r="48"
                    fill="none"
                    stroke="currentColor"
                />
                <path
                    d="M157 29h26v23h23v26h-23v23h-26V78h-23V52h23Z"
                    fill="currentColor"
                />
                <path
                    d="M0 110h50l12-20 12 35 15-50 14 35h45"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                />
            </svg>
            <div className="flex items-center gap-4">
                <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-card text-primary shadow-sm ring-1 ring-primary/10 sm:size-11"
                >
                    {Icon ? (
                        <Icon className="size-6" aria-hidden />
                    ) : (
                        <DsscLogo className="size-9" />
                    )}
                </span>
                <div className="min-w-0">
                    <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                        {eyebrow}
                    </p>
                    <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                        {title}
                    </h1>
                    <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
                        {description}
                    </p>
                </div>
            </div>
            {action && (
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {action}
                </div>
            )}
        </header>
    );
}
type EmptyStateProps = {
    icon: LucideIcon;
    title: string;
    description: string;
    action?: ReactNode;
};

export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
}: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/20 px-6 py-14 text-center transition-colors hover:border-primary/30 hover:bg-muted/30">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-primary/15 to-primary/5 text-primary ring-1 ring-primary/20">
                <Icon className="h-6 w-6" aria-hidden />
            </span>
            <div>
                <p className="text-base font-semibold">{title}</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                    {description}
                </p>
            </div>
            {action ? <div className="mt-1">{action}</div> : null}
        </div>
    );
}

export function ConfirmSubmitButton({
    processing,
    label,
    pendingLabel,
}: {
    processing: boolean;
    label: string;
    pendingLabel: string;
}) {
    return (
        <Button
            type="submit"
            disabled={processing}
            aria-busy={processing}
            className="min-w-24"
        >
            {processing && (
                <Loader2 className="size-4 animate-spin" aria-hidden />
            )}
            {processing ? pendingLabel : label}
        </Button>
    );
}
