import { Link } from '@inertiajs/react';
import DsscLogo from '@/components/dssc-logo';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="relative isolate flex min-h-svh flex-col items-center justify-center gap-6 overflow-hidden bg-linear-to-br from-brand-50 via-background to-brand-50/70 p-4 sm:p-6 md:p-10 dark:from-brand-950/30 dark:to-brand-950/20">
            <div
                aria-hidden
                className="pointer-events-none absolute -top-40 -right-32 -z-10 size-120 rounded-full border-[64px] border-brand-700/5"
            />
            <div
                aria-hidden
                className="pointer-events-none absolute -bottom-32 -left-24 -z-10 size-96 rounded-full border border-brand-700/10"
            />
            <div className="w-full max-w-md">
                <div className="flex flex-col gap-6">
                    <Link
                        href={home()}
                        className="flex items-center justify-center gap-3 self-center rounded-lg font-medium"
                        aria-label="ClinicManage home"
                    >
                        <span className="flex size-11 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 shadow-xs ring-1 ring-brand-100">
                            <DsscLogo className="size-full rounded-full" />
                        </span>
                        <span>
                            <span className="block text-base font-semibold tracking-tight text-foreground">
                                ClinicManage
                            </span>
                            <span className="block text-xs text-muted-foreground">
                                Clinic Management System
                            </span>
                        </span>
                    </Link>
                    <main className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-[0_24px_70px_-30px_rgba(120,35,74,0.3)] sm:p-7">
                        <div
                            aria-hidden
                            className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-brand-900 via-brand-600 to-brand-400"
                        />
                        <div className="mb-6 space-y-2">
                            <p className="text-[11px] font-medium tracking-wider text-brand-700 uppercase dark:text-brand-300">
                                Account access
                            </p>
                            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                                {title}
                            </h1>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                {description}
                            </p>
                        </div>
                        {children}
                    </main>
                </div>
            </div>
            <p className="text-center text-xs text-muted-foreground">
                Clinic Management System · Account services
            </p>
        </div>
    );
}
