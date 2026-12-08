import { Link } from '@inertiajs/react';
import DsscLogo from '@/components/dssc-logo';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="relative min-h-dvh bg-transparent lg:grid lg:grid-cols-[44%_1fr]">
            {/* Left brand panel */}
            <div className="relative hidden lg:block">
                <div className="flex h-full w-full items-stretch p-4 xl:p-5">
                    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-brand-900 bg-brand-950">
                        <div
                            aria-hidden
                            className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-white/[0.08] blur-3xl"
                        />
                        <div className="relative z-10 flex h-full flex-col justify-end p-8 xl:p-10">
                            <Link
                                href={home()}
                                className="flex max-w-[230px] flex-col items-start text-left"
                                aria-label="Back to home"
                            >
                                <span className="block size-24 overflow-hidden rounded-full ring-4 ring-white/25 xl:size-28">
                                    <DsscLogo className="size-full rounded-full" />
                                </span>
                                <h2 className="mt-5 w-full text-2xl font-semibold tracking-tight text-balance text-white xl:text-3xl">
                                    Clinic Portal
                                </h2>
                                <span className="mt-1.5 text-sm text-brand-100">
                                    Clinic team workspace
                                </span>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right sign-in column */}
            <div className="relative flex w-full items-center justify-center overflow-hidden bg-transparent px-6 py-10 sm:px-10 lg:p-12">
                <div className="animate-fade-up relative mx-auto flex w-full max-w-[440px] flex-col justify-center gap-5 rounded-3xl border border-border bg-card p-7 shadow-xl transition-shadow focus-within:shadow-2xl sm:p-9">
                    <Link
                        href={home()}
                        className="flex items-center gap-3 lg:hidden"
                        aria-label="Back to home"
                    >
                        <span className="flex size-12 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 shadow ring-1 ring-border">
                            <DsscLogo className="size-full rounded-full" />
                        </span>
                        <span className="leading-tight">
                            <span className="block text-base font-semibold tracking-tight">
                                Clinic Account Management
                            </span>
                            <span className="block text-xs text-muted-foreground">
                                Clinic Management System
                            </span>
                        </span>
                    </Link>

                    <div className="space-y-1.5">
                        <h1 className="text-3xl font-semibold tracking-tight text-slate-800">
                            {title}
                        </h1>
                        {description ? (
                            <p className="text-sm leading-6 text-muted-foreground">
                                {description}
                            </p>
                        ) : null}
                    </div>

                    {children}

                    <p className="text-center text-xs text-slate-400">
                        ClinicManage · Team workspace
                    </p>
                </div>
            </div>
        </div>
    );
}
