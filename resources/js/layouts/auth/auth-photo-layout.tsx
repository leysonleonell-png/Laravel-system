import { Link } from '@inertiajs/react';
import { ArrowLeft, HeartPulse, ShieldCheck } from 'lucide-react';
import DsscLogo from '@/components/dssc-logo';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthPhotoLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-[#190f16] text-[#fcf4f0] selection:bg-[#e6f5ac] selection:text-[#24111b]">
            <div
                aria-hidden
                className="pointer-events-none absolute -top-64 -left-40 -z-10 size-[700px] rounded-full bg-[#ae315b]/15 blur-[120px]"
            />
            <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
                <Link
                    href={home()}
                    aria-label="ClinicManage home"
                    className="flex items-center gap-2.5 rounded-xl focus-visible:ring-2 focus-visible:ring-[#e6f5ac] focus-visible:outline-none"
                >
                    <span className="flex size-9 items-center justify-center rounded-full bg-[#fcf4f0] p-1">
                        <DsscLogo className="size-full" />
                    </span>
                    <span className="text-base font-semibold tracking-tight">
                        ClinicManage<span className="text-[#e6f5ac]">.</span>
                    </span>
                </Link>
                <Link
                    href={home()}
                    className="flex items-center gap-2 rounded-full border border-white/15 px-3 py-2 text-xs text-[#d7c2cd] transition-colors hover:border-[#e6f5ac]/50 hover:text-[#e6f5ac] focus-visible:ring-2 focus-visible:ring-[#e6f5ac] focus-visible:outline-none"
                >
                    <ArrowLeft className="size-3.5" aria-hidden />
                    Back to home
                </Link>
            </header>
            <main className="flex flex-1 items-center justify-center px-4 py-4 sm:px-8">
                <div className="grid w-full max-w-5xl overflow-hidden rounded-[1.75rem] border border-white/15 shadow-[0_30px_100px_-40px_rgba(0,0,0,0.6)] lg:grid-cols-[1.05fr_1fr]">
                    <aside className="relative isolate hidden flex-col justify-between overflow-hidden bg-[#351b29] p-7 lg:flex">
                        <img
                            src="/images/clinic-reception.jpg"
                            alt="Clinic care team"
                            className="absolute inset-0 -z-20 h-full w-full object-cover"
                        />
                        <div
                            aria-hidden
                            className="absolute inset-0 -z-10 bg-linear-to-t from-[#24111b] via-[#24111b]/80 to-[#24111b]/35"
                        />
                        <div className="flex items-start justify-between gap-3">
                            <span className="flex items-center gap-2 rounded-full border border-white/25 bg-[#24111b]/50 px-3 py-2 text-[9px] font-semibold tracking-widest text-[#e6f5ac] uppercase backdrop-blur">
                                <HeartPulse className="size-3.5" aria-hidden />A
                                new rhythm of care
                            </span>
                        </div>
                        <div className="pt-20">
                            <p className="mb-4 text-[10px] font-semibold tracking-[0.18em] text-[#e6f5ac] uppercase">
                                Your people. Your purpose.
                            </p>
                            <h2 className="text-[3.25rem] leading-[1.02] font-semibold tracking-[-0.055em]">
                                Better care.
                                <br />
                                <span className="relative inline-block font-serif font-normal text-[#efaac2] italic">
                                    Starts with you.
                                    <svg
                                        aria-hidden
                                        viewBox="0 0 260 18"
                                        className="absolute -bottom-3 left-0 h-3 w-full fill-none text-[#e6f5ac]"
                                    >
                                        <path
                                            d="M3 13Q110-5 255 8"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                </span>
                            </h2>
                            <p className="mt-7 max-w-xs text-sm leading-6 text-[#e6cbd6]">
                                A little less admin. A little more connection.
                                Your team and your next chapter of care are
                                waiting.
                            </p>
                            <div className="mt-7 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3 backdrop-blur-sm">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e6f5ac]/10 text-[#e6f5ac]">
                                    <ShieldCheck
                                        className="size-4"
                                        aria-hidden
                                    />
                                </span>
                                <div>
                                    <p className="text-xs font-medium text-[#fcf4f0]">
                                        Connected teams. Thoughtful access.
                                    </p>
                                    <p className="mt-1 text-[10px] text-[#d7c2cd]">
                                        Administrator face verification
                                    </p>
                                </div>
                            </div>
                        </div>
                    </aside>
                    <section className="flex flex-col justify-center bg-[#f7f0ed] px-6 py-7 text-[#321b27] [--background:#fffaf7] [--border:#e5d4da] [--card:#fffaf7] [--destructive:#a02c42] [--foreground:#321b27] [--input:#ddcbd3] [--muted-foreground:#68505c] [--primary:#a0355c] [--success-soft:#edf4ed] [--success:#35644a] sm:px-9 sm:py-8">
                        <p className="mb-3 flex items-center gap-2 text-[10px] font-semibold tracking-[0.18em] text-[#8e3759] uppercase">
                            <span className="h-px w-5 bg-[#a0355c]" />
                            Your clinic workspace
                        </p>
                        <h1 className="text-3xl font-semibold tracking-[-0.045em]">
                            {title}
                            <span className="text-[#a0355c]">.</span>
                        </h1>
                        {description && (
                            <p className="mt-2 mb-6 text-sm leading-6 text-[#68505c]">
                                {description}
                            </p>
                        )}
                        {children}
                    </section>
                </div>
            </main>
            <footer className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-2 px-5 py-4 text-[10px] text-[#d7c2cd] sm:px-8">
                <span>&copy; {new Date().getFullYear()} ClinicManage</span>
                <span>Thoughtful tools. A human touch.</span>
            </footer>
        </div>
    );
}
