import type { LucideIcon } from 'lucide-react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { HTMLAttributes } from 'react';
import type { Appearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

export default function AppearanceToggleTab({
    className = '',
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    const { appearance, updateAppearance } = useAppearance();

    const tabs: { value: Appearance; icon: LucideIcon; label: string }[] = [
        { value: 'light', icon: Sun, label: 'Light' },
        { value: 'dark', icon: Moon, label: 'Dark' },
        { value: 'system', icon: Monitor, label: 'System' },
    ];

    return (
        <div
            className={cn(
                'grid w-full grid-cols-1 gap-3 sm:grid-cols-3',
                className,
            )}
            {...props}
        >
            {tabs.map(({ value, icon: Icon, label }) => (
                <button
                    key={value}
                    type="button"
                    aria-pressed={appearance === value}
                    onClick={() => updateAppearance(value)}
                    className={cn(
                        'flex min-h-24 flex-col items-start justify-center gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                        appearance === value
                            ? 'border-brand-700 bg-brand-50 text-brand-800 ring-1 ring-brand-700 dark:bg-brand-700/15 dark:text-brand-200'
                            : 'border-border bg-card text-muted-foreground hover:border-brand-700/40 hover:bg-muted hover:text-foreground',
                    )}
                >
                    <span
                        aria-hidden
                        className={cn(
                            'flex h-14 w-full gap-1.5 overflow-hidden rounded-md border p-1.5',
                            {
                                'border-slate-200 bg-slate-50':
                                    value === 'light',
                                'border-slate-600 bg-slate-900':
                                    value === 'dark',
                                'border-slate-300 bg-linear-to-r from-slate-50 from-50% to-slate-900 to-50%':
                                    value === 'system',
                            },
                        )}
                    >
                        <span
                            className={cn(
                                'w-1/4 rounded-xs',
                                value === 'dark'
                                    ? 'bg-slate-700'
                                    : 'bg-brand-200',
                            )}
                        />
                        <span className="flex flex-1 flex-col gap-1.5">
                            <span
                                className={cn(
                                    'h-2 rounded-xs',
                                    value === 'dark'
                                        ? 'bg-slate-600'
                                        : 'bg-brand-200',
                                )}
                            />
                            <span className="grid flex-1 grid-cols-2 gap-1.5">
                                <span
                                    className={cn(
                                        'rounded-xs',
                                        value === 'dark'
                                            ? 'bg-slate-800'
                                            : 'bg-white',
                                    )}
                                />
                                <span
                                    className={cn(
                                        'rounded-xs',
                                        value === 'light'
                                            ? 'bg-white'
                                            : 'bg-slate-800',
                                    )}
                                />
                            </span>
                        </span>
                    </span>
                    <Icon className="size-5" aria-hidden />
                    <span className="text-sm font-medium">{label}</span>
                </button>
            ))}
        </div>
    );
}
