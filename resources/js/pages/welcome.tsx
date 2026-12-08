import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowRight,
    ArrowUpRight,
    CalendarDays,
    HeartPulse,
    ShieldCheck,
    Sparkles,
    Stethoscope,
    Users,
} from 'lucide-react';
import DsscLogo from '@/components/dssc-logo';
import { Button } from '@/components/ui/button';
import { dashboard, login } from '@/routes';
import type { Auth } from '@/types';

const services = [
    {
        icon: CalendarDays,
        title: 'Appointment planning',
        description:
            'Make room for better care. Keep visits, schedules, and your team on the same page.',
        detail: 'A clearer day starts here',
        number: '01',
    },
    {
        icon: Users,
        title: 'Patient coordination',
        description:
            'Every patient has a story. Keep their records and contact details together.',
        detail: 'People at the center',
        number: '02',
    },
    {
        icon: Stethoscope,
        title: 'Clinic management',
        description:
            'One place for the moving parts. Connect your clinics and the people who keep them running.',
        detail: 'Built around your team',
        number: '03',
    },
    {
        icon: ShieldCheck,
        title: 'Role-based access',
        description:
            'Give each person access that fits their responsibilities, with extra verification for administrators.',
        detail: 'Confidence in every connection',
        number: '04',
    },
];

export default function Welcome() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const destination = auth.user ? dashboard() : login();

    return (
        <>
            <Head title="ClinicManage | A new rhythm of care" />
            <div
                id="home"
                className="min-h-screen overflow-hidden bg-[#190f16] text-[#fcf4f0] selection:bg-[#e6f5ac] selection:text-[#24111b]"
            >
                <a
                    href="#main-content"
                    className="sr-only z-50 rounded-full bg-[#e6f5ac] px-5 py-3 text-[#24111b] focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
                >
                    Skip to content
                </a>
                <header className="relative z-20 mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-12">
                    <Link
                        href={destination}
                        aria-label="ClinicManage home"
                        className="flex items-center gap-2.5 rounded-xl focus-visible:ring-2 focus-visible:ring-[#e6f5ac] focus-visible:outline-none"
                    >
                        <span className="flex size-10 items-center justify-center rounded-full bg-[#fcf4f0] p-1">
                            <DsscLogo className="size-full" />
                        </span>
                        <span className="text-lg font-semibold tracking-tight">
                            ClinicManage
                            <span className="text-[#e6f5ac]">.</span>
                        </span>
                    </Link>
                    <nav
                        aria-label="Main navigation"
                        className="hidden items-center gap-7 text-xs font-medium text-[#d7c2cd] md:flex"
                    >
                        <a
                            href="#about"
                            className="transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-[#e6f5ac]"
                        >
                            Our approach
                        </a>
                        <a
                            href="#features"
                            className="transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-[#e6f5ac]"
                        >
                            The workspace
                        </a>
                        <a
                            href="#workflow"
                            className="transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-[#e6f5ac]"
                        >
                            How it flows
                        </a>
                    </nav>
                    <Button
                        asChild
                        variant="outline"
                        className="h-10 rounded-full border-white/25 bg-transparent px-5 text-[#fcf4f0] hover:border-[#e6f5ac] hover:bg-[#e6f5ac] hover:text-[#24111b]"
                    >
                        <Link href={destination}>
                            {auth.user ? 'Workspace' : 'Log in'}
                            <ArrowUpRight className="size-4" aria-hidden />
                        </Link>
                    </Button>
                </header>
                <main id="main-content">
                    <section
                        id="about"
                        className="relative isolate mx-auto grid max-w-[1440px] items-center gap-12 px-5 pt-8 pb-14 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-8 lg:px-12 lg:pt-12 lg:pb-20"
                    >
                        <div
                            aria-hidden
                            className="pointer-events-none absolute -top-40 right-0 -z-10 size-[700px] rounded-full bg-[#ae315b]/15 blur-[120px]"
                        />
                        <div className="relative z-10">
                            <p className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.2em] text-[#e6f5ac] uppercase">
                                <span className="size-1.5 rounded-full bg-[#e6f5ac]" />{' '}
                                A new rhythm of care
                            </p>
                            <h1 className="mt-6 text-[clamp(3.25rem,6.5vw,6.75rem)] leading-[0.96] font-semibold tracking-[-0.065em]">
                                Less chaos.
                                <br />
                                More{' '}
                                <span className="relative inline-block font-serif font-normal text-[#efaac2] italic">
                                    care.
                                    <svg
                                        aria-hidden
                                        viewBox="0 0 260 18"
                                        className="absolute -bottom-3 left-0 h-4 w-full fill-none text-[#e6f5ac]"
                                    >
                                        <path
                                            d="M3 13Q100-5 255 8M15 17Q140 2 232 14"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                </span>
                            </h1>
                            <p className="mt-8 max-w-md text-sm leading-7 text-[#d7c2cd] sm:text-base">
                                Bring your people, patients, and plans together.
                                A thoughtfully connected clinic workspace, so
                                you can focus on what matters most.
                            </p>
                            <div className="mt-7 flex flex-wrap items-center gap-4">
                                <Button
                                    asChild
                                    size="lg"
                                    className="group h-12 rounded-full bg-[#e6f5ac] px-6 text-[#24111b] shadow-[0_6px_35px_-12px_rgba(230,245,172,0.5)] hover:bg-[#f0ffc2]"
                                >
                                    <Link href={destination}>
                                        Enter the workspace
                                        <span className="ml-2 flex size-7 items-center justify-center rounded-full bg-[#24111b] text-[#e6f5ac]">
                                            <ArrowUpRight
                                                className="size-4 transition-transform group-hover:rotate-45 motion-reduce:transform-none"
                                                aria-hidden
                                            />
                                        </span>
                                    </Link>
                                </Button>
                                <a
                                    href="#features"
                                    className="flex h-12 items-center gap-2 rounded-full px-2 text-sm text-[#fcf4f0] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-[#e6f5ac]"
                                >
                                    Explore services
                                    <ArrowDown className="size-4" aria-hidden />
                                </a>
                            </div>
                            <div className="mt-9 flex items-center gap-3 border-t border-white/10 pt-5">
                                <span className="flex size-9 items-center justify-center rounded-full border border-white/15 text-[#efaac2]">
                                    <HeartPulse
                                        className="size-4"
                                        aria-hidden
                                    />
                                </span>
                                <p className="text-xs leading-5 text-[#d7c2cd]">
                                    Made for connected teams.
                                    <br />
                                    <span className="text-[#fcf4f0]">
                                        Designed around real care.
                                    </span>
                                </p>
                            </div>
                        </div>
                        <div className="relative mx-auto w-full max-w-lg px-4 pb-10 sm:px-8 lg:px-4">
                            <div
                                aria-hidden
                                className="absolute inset-x-10 top-8 bottom-8 rotate-6 rounded-t-[45%] rounded-b-[2rem] border border-[#efaac2]/30"
                            />
                            <div className="relative overflow-hidden rounded-t-[44%] rounded-b-[2rem] border border-white/15 bg-[#3b2230]">
                                <img
                                    src="/images/clinic-reception.jpg"
                                    alt="A welcoming clinic reception with warm wood, comfortable seating, and greenery"
                                    fetchPriority="high"
                                    className="aspect-[1/1.06] w-full object-cover"
                                />
                                <div
                                    aria-hidden
                                    className="absolute inset-0 bg-linear-to-t from-[#24111b]/80 via-transparent to-transparent"
                                />
                                <p className="absolute bottom-6 left-6 max-w-56 font-serif text-3xl leading-tight text-white italic">
                                    A little more calm.
                                    <br />A lot more possibility.
                                </p>
                            </div>
                        </div>
                    </section>
                    <div className="-rotate-1 border-y border-[#e6f5ac]/30 bg-[#e6f5ac] px-5 py-4 text-[#24111b]">
                        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-semibold tracking-[0.14em] uppercase sm:justify-between">
                            {[
                                'People first',
                                'Clinics connected',
                                'Less admin',
                                'More attention',
                            ].map((label) => (
                                <span
                                    key={label}
                                    className="flex items-center gap-3"
                                >
                                    <Sparkles className="size-4" aria-hidden />
                                    {label}
                                </span>
                            ))}
                        </div>
                    </div>
                    <section
                        id="features"
                        className="scroll-mt-6 bg-[#f7f0ed] px-5 py-16 text-[#321b27] sm:px-8 lg:px-12 lg:py-20"
                    >
                        <div className="mx-auto max-w-7xl">
                            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                                <div>
                                    <p className="text-[10px] font-semibold tracking-[0.2em] text-[#8e3759] uppercase">
                                        The art of working together
                                    </p>
                                    <h2 className="mt-4 text-4xl leading-[1.05] font-semibold tracking-[-0.045em] sm:text-5xl">
                                        Big on care.
                                        <br />
                                        <span className="font-serif font-normal text-[#a0355c] italic">
                                            Light on the busywork.
                                        </span>
                                    </h2>
                                </div>
                                <p className="max-w-xs text-sm leading-6 text-[#68505c]">
                                    Four essentials. One shared workspace. A
                                    little more clarity in every part of your
                                    day.
                                </p>
                            </div>
                            <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-12">
                                {services.map(
                                    (
                                        {
                                            icon: Icon,
                                            title,
                                            description,
                                            detail,
                                            number,
                                        },
                                        index,
                                    ) => (
                                        <article
                                            key={title}
                                            className={`group relative isolate flex min-h-60 flex-col overflow-hidden rounded-[1.5rem] border p-6 transition-shadow hover:shadow-xl sm:p-7 ${index === 0 ? 'border-[#4b172b] bg-[#4b172b] text-[#fff6fa] lg:col-span-7' : index === 1 ? 'border-[#e5d4da] bg-[#ecdadf] text-[#321b27] lg:col-span-5' : index === 2 ? 'border-[#e5d4da] bg-[#fffaf7] text-[#321b27] lg:col-span-5' : 'border-[#dce4be] bg-[#eaf0d6] text-[#321b27] lg:col-span-7'}`}
                                        >
                                            <span
                                                aria-hidden
                                                className="absolute top-2 right-5 -z-10 font-serif text-9xl leading-none opacity-[0.07]"
                                            >
                                                {number}
                                            </span>
                                            <div className="flex items-center justify-between">
                                                <span className="flex size-11 items-center justify-center rounded-2xl border border-current/15">
                                                    <Icon
                                                        className="size-5"
                                                        aria-hidden
                                                    />
                                                </span>
                                                <span className="text-[10px] tracking-[0.18em] uppercase">
                                                    {number} / The essentials
                                                </span>
                                            </div>
                                            <div className="mt-6 max-w-sm">
                                                <h3 className="text-xl font-semibold tracking-tight">
                                                    {title}
                                                </h3>
                                                <p
                                                    className={`mt-2 text-sm leading-6 ${index === 0 ? 'text-[#e6cbd6]' : 'text-[#68505c]'}`}
                                                >
                                                    {description}
                                                </p>
                                            </div>
                                            <p
                                                className={`mt-auto pt-6 text-[10px] font-semibold tracking-widest uppercase ${index === 0 ? 'text-[#e6f5ac]' : 'text-[#8e3759]'}`}
                                            >
                                                {detail}
                                            </p>
                                        </article>
                                    ),
                                )}
                            </div>
                        </div>
                    </section>
                    <section
                        id="workflow"
                        className="relative isolate px-5 py-16 sm:px-8 lg:px-12 lg:py-20"
                    >
                        <div
                            aria-hidden
                            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_bottom,rgba(174,49,91,0.2),transparent_70%)]"
                        />
                        <div className="mx-auto max-w-7xl">
                            <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
                                <div>
                                    <p className="text-[10px] font-semibold tracking-[0.2em] text-[#e6f5ac] uppercase">
                                        Find your flow
                                    </p>
                                    <h2 className="mt-4 text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">
                                        Great care starts
                                        <br />
                                        with a{' '}
                                        <span className="font-serif font-normal text-[#efaac2] italic">
                                            clearer day.
                                        </span>
                                    </h2>
                                    <p className="mt-5 max-w-sm text-sm leading-7 text-[#d7c2cd]">
                                        Bring the details together, give your
                                        team a shared view, and create more
                                        space for the human side of care.
                                    </p>
                                </div>
                                <ol className="divide-y divide-white/15 border-t border-white/15">
                                    {[
                                        [
                                            'Connect your clinics',
                                            'Bring your clinics and staff assignments into one shared workspace.',
                                        ],
                                        [
                                            'Bring people together',
                                            'Keep patient details organized and make account responsibilities clear.',
                                        ],
                                        [
                                            'Make each visit count',
                                            'Plan appointments and keep the day moving with a coordinated team.',
                                        ],
                                    ].map(([title, description], index) => (
                                        <li
                                            key={title}
                                            className="flex gap-5 py-5"
                                        >
                                            <span className="pt-1 font-serif text-3xl text-[#efaac2] italic">
                                                0{index + 1}
                                            </span>
                                            <div>
                                                <h3 className="text-base font-medium">
                                                    {title}
                                                </h3>
                                                <p className="mt-1.5 max-w-md text-sm leading-6 text-[#d7c2cd]">
                                                    {description}
                                                </p>
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                            <div className="mt-14 flex flex-col justify-between gap-6 rounded-3xl border border-white/15 bg-white/[0.035] p-6 sm:flex-row sm:items-center sm:p-8">
                                <div>
                                    <p className="text-[10px] font-semibold tracking-widest text-[#e6f5ac] uppercase">
                                        Your next chapter in care
                                    </p>
                                    <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                                        Ready for a better kind of busy?
                                    </h2>
                                </div>
                                <Button
                                    asChild
                                    size="lg"
                                    className="h-12 shrink-0 rounded-full bg-[#e6f5ac] px-6 text-[#24111b] hover:bg-[#f0ffc2]"
                                >
                                    <Link href={destination}>
                                        {auth.user
                                            ? 'Go to workspace'
                                            : 'Get started'}
                                        <ArrowRight
                                            className="size-4"
                                            aria-hidden
                                        />
                                    </Link>
                                </Button>
                            </div>
                        </div>
                    </section>
                </main>
                <footer className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
                    <div
                        aria-hidden
                        className="overflow-hidden border-t border-white/10 pt-6 text-center text-[clamp(3rem,12vw,11rem)] leading-none font-semibold tracking-[-0.07em] text-[#efaac2]/10"
                    >
                        CARE, CONNECTED.
                    </div>
                    <div className="flex flex-wrap justify-between gap-3 py-6 text-[11px] text-[#d7c2cd]">
                        <span>ClinicManage / Clinic Management System</span>
                        <span>Thoughtful tools. A human touch.</span>
                        <a
                            href="#home"
                            className="flex items-center gap-2 rounded-sm hover:text-white focus-visible:outline-2 focus-visible:outline-[#e6f5ac]"
                        >
                            Back to top
                            <ArrowUpRight className="size-3" aria-hidden />
                        </a>
                    </div>
                </footer>
            </div>
        </>
    );
}
