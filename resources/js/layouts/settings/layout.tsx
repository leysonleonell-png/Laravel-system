import { Link } from '@inertiajs/react';
import { Palette, Settings2, ShieldCheck, UserRound } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { NavItem } from '@/types';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profile',
        href: edit(),
        icon: UserRound,
    },
    {
        title: 'Security',
        href: editSecurity(),
        icon: ShieldCheck,
    },
    {
        title: 'Appearance',
        href: editAppearance(),
        icon: Palette,
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <div className="page-shell space-y-4 p-4 md:p-5">
            <div className="relative isolate flex items-start gap-4 overflow-hidden rounded-3xl border border-brand-100 bg-linear-to-br from-card via-brand-50 to-brand-100 p-5 shadow-sm sm:p-6 dark:border-brand-500/20 dark:from-card dark:via-card dark:to-brand-950/50">
                <div
                    aria-hidden
                    className="pointer-events-none absolute -top-24 -right-12 -z-10 size-64 rounded-full border-[32px] border-brand-500/5"
                />
                <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-card/80 text-brand-700 shadow-xs ring-1 ring-brand-100 dark:text-brand-300 dark:ring-brand-500/20"
                    aria-hidden
                >
                    <Settings2 className="size-5" />
                </span>
                <div className="min-w-0 [&_header]:mb-0">
                    <p className="mb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                        Your account
                    </p>
                    <Heading
                        title="Settings"
                        description="Keep your account details, security, and display preferences up to date."
                    />
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
                <aside className="min-w-0">
                    <nav
                        className="flex flex-wrap gap-1 rounded-2xl border bg-card p-2 shadow-xs lg:sticky lg:top-22 lg:flex-col"
                        aria-label="Settings"
                    >
                        {sidebarNavItems.map((item, index) => (
                            <Button
                                key={`${toUrl(item.href)}-${index}`}
                                size="sm"
                                variant="ghost"
                                asChild
                                className={cn(
                                    'h-10 flex-1 justify-start gap-2.5 px-3 lg:w-full lg:flex-none',
                                    {
                                        'bg-brand-50 text-brand-800 hover:bg-brand-50 hover:text-brand-800 dark:bg-brand-700/15 dark:text-brand-200':
                                            isCurrentOrParentUrl(item.href),
                                    },
                                )}
                            >
                                <Link
                                    href={item.href}
                                    prefetch
                                    aria-current={
                                        isCurrentOrParentUrl(item.href)
                                            ? 'page'
                                            : undefined
                                    }
                                >
                                    {item.icon && (
                                        <item.icon className="h-4 w-4" />
                                    )}
                                    {item.title}
                                </Link>
                            </Button>
                        ))}
                    </nav>
                </aside>

                <div className="relative min-w-0 overflow-hidden rounded-2xl border bg-card p-5 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.2)] sm:p-6">
                    <div
                        aria-hidden
                        className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-brand-700 via-brand-500 to-brand-300"
                    />
                    <section className="max-w-2xl space-y-10">
                        {children}
                    </section>
                </div>
            </div>
        </div>
    );
}
