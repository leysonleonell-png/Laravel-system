import { useEffect, useRef, useState } from 'react';

/**
 * Renders the SSR-safe final value on first paint, then counts up from
 * zero once scrolled into view. Post-hydration updates only, so the
 * server HTML and the first client render always match.
 */
export default function AnimatedNumber({
    value,
    suffix = '',
    duration = 1200,
}: {
    value: number;
    suffix?: string;
    duration?: number;
}) {
    const ref = useRef<HTMLSpanElement>(null);
    const [display, setDisplay] = useState(value);

    useEffect(() => {
        const el = ref.current;

        if (!el || typeof window === 'undefined') {
            return;
        }

        if (
            !('IntersectionObserver' in window) ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            return;
        }

        let raf = 0;
        let started = false;

        const run = () => {
            if (started) {
                return;
            }

            started = true;
            const startedAt = performance.now();
            setDisplay(0);

            const tick = (now: number) => {
                const progress = Math.min(1, (now - startedAt) / duration);
                const eased = 1 - Math.pow(1 - progress, 3);
                setDisplay(Math.round(value * eased));

                if (progress < 1) {
                    raf = requestAnimationFrame(tick);
                }
            };

            raf = requestAnimationFrame(tick);
        };

        const io = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    run();
                    io.disconnect();
                }
            },
            { threshold: 0.4 },
        );
        io.observe(el);

        return () => {
            io.disconnect();
            cancelAnimationFrame(raf);
        };
    }, [value, duration]);

    return (
        <span ref={ref}>
            {display.toLocaleString()}
            {suffix}
        </span>
    );
}
