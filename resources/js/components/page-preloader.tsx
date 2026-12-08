import { HeartPulse } from 'lucide-react';
import DsscLogo from '@/components/dssc-logo';
import { cn } from '@/lib/utils';

export default function PagePreloader({
    isLeaving = false,
    message = 'Preparing your clinic workspace...',
    label = 'Loading page',
}: {
    isLeaving?: boolean;
    message?: string;
    label?: string;
}) {
    return (
        <div
            role="status"
            aria-label={label}
            aria-live="polite"
            aria-atomic="true"
            aria-hidden={isLeaving || undefined}
            className={cn(
                'fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#190f16] px-6 text-[#fcf4f0] transition-opacity duration-500 motion-reduce:transition-none',
                isLeaving ? 'pointer-events-none opacity-0' : 'opacity-100',
            )}
        >
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(183,53,100,0.13),transparent_65%)]"
            />
            <div
                aria-hidden
                className="pointer-events-none absolute inset-5 rounded-2xl border border-white/[0.06] sm:inset-8"
            >
                <span className="absolute -top-px -left-px size-6 rounded-tl-2xl border-t border-l border-[#efaac2]/35" />
                <span className="absolute -right-px -bottom-px size-6 rounded-br-2xl border-r border-b border-[#efaac2]/35" />
            </div>
            <div className="animate-fade-up relative flex w-full max-w-sm flex-col items-center text-center motion-reduce:animate-none">
                <div
                    aria-hidden
                    className="relative mb-8 flex size-36 items-center justify-center"
                >
                    <span className="absolute inset-0 rounded-full border border-[#efaac2]/10" />
                    <span className="absolute inset-3 rounded-full border border-[#efaac2]/15" />
                    <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-[#efaac2] [animation-duration:2.4s] motion-reduce:animate-none" />
                    <span className="absolute inset-3 animate-spin rounded-full border border-transparent border-b-[#e6f5ac]/70 [animation-direction:reverse] [animation-duration:3.2s] motion-reduce:animate-none" />
                    <span className="relative flex size-20 items-center justify-center rounded-[1.4rem] border border-white/80 bg-[#fcf4f0] shadow-[0_0_50px_-12px_rgba(239,170,194,0.25)]">
                        <DsscLogo className="size-14" />
                    </span>
                </div>
                <p className="text-3xl font-semibold tracking-[-0.045em]">
                    ClinicManage<span className="text-[#e6f5ac]">.</span>
                </p>
                <p className="mt-2 font-serif text-xl text-[#efaac2] italic">
                    Care, connected.
                </p>
                <div className="mt-7 flex w-full max-w-56 flex-col items-center gap-3">
                    <div
                        role="progressbar"
                        aria-label="Loading progress"
                        aria-valuetext={message}
                        className="h-0.5 w-full overflow-hidden rounded-full bg-white/10"
                    >
                        <span className="animate-preloader-slide block h-full w-1/3 rounded-full bg-[#e6f5ac] motion-reduce:mx-auto motion-reduce:animate-none" />
                    </div>
                    <p className="text-xs leading-5 text-[#d7c2cd]">
                        {message}
                    </p>
                </div>
            </div>
            <div
                aria-hidden
                className="absolute bottom-10 flex items-center gap-2 text-[10px] tracking-[0.12em] text-[#d7c2cd] uppercase sm:bottom-12"
            >
                <HeartPulse className="size-3.5 text-[#efaac2]" />
                Your clinic. One connected workspace.
            </div>
        </div>
    );
}
