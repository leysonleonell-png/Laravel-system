import { createInertiaApp, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import PagePreloader from '@/components/page-preloader';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

// Guard against double-boot: in dev, Vite HMR can evaluate this module
// twice (plain entry URL + invalidated `?t=` URL). A second setup would
// create a second React root on #app and corrupt the DOM (blank pages).
const bootFlag =
    typeof window !== 'undefined'
        ? (window as unknown as { __inertiaBooted?: boolean })
        : undefined;
const alreadyBooted = bootFlag?.__inertiaBooted === true;

if (bootFlag && !alreadyBooted) {
    bootFlag.__inertiaBooted = true;
}

const INITIAL_SPLASH_MS = 1000;
const FADE_OUT_MS = 500;
const NAV_SHOW_DELAY_MS = 150;
const NAV_MIN_DISPLAY_MS = 400;

function AppWithPreloader({ children }: { children: ReactNode }) {
    const [isVisible, setIsVisible] = useState(true);
    const [isLeaving, setIsLeaving] = useState(false);
    const [message, setMessage] = useState('Starting ClinicManage…');
    const visibleRef = useRef(true);
    const shownAtRef = useRef(0);

    useEffect(() => {
        shownAtRef.current = Date.now();
        let pendingShow: number | undefined;
        let hideTimer: number | undefined;
        let removeTimer: number | undefined;

        const clearTimers = () => {
            if (pendingShow !== undefined) {
                window.clearTimeout(pendingShow);
                pendingShow = undefined;
            }

            if (hideTimer !== undefined) {
                window.clearTimeout(hideTimer);
                hideTimer = undefined;
            }

            if (removeTimer !== undefined) {
                window.clearTimeout(removeTimer);
                removeTimer = undefined;
            }
        };

        const scheduleHide = (delay: number) => {
            hideTimer = window.setTimeout(() => {
                setIsLeaving(true);
            }, delay);

            removeTimer = window.setTimeout(() => {
                visibleRef.current = false;
                setIsVisible(false);
            }, delay + FADE_OUT_MS);
        };

        // Initial splash on first load.
        scheduleHide(INITIAL_SPLASH_MS);

        const offStart = router.on('start', () => {
            clearTimers();
            setMessage('Preparing your next page…');
            pendingShow = window.setTimeout(() => {
                pendingShow = undefined;
                shownAtRef.current = Date.now();
                visibleRef.current = true;
                setIsLeaving(false);
                setIsVisible(true);
            }, NAV_SHOW_DELAY_MS);
        });

        const offFinish = router.on('finish', () => {
            if (pendingShow !== undefined) {
                // Navigation finished before the preloader appeared.
                window.clearTimeout(pendingShow);
                pendingShow = undefined;

                return;
            }

            if (!visibleRef.current) {
                return;
            }

            setMessage('Almost ready…');
            const elapsed = Date.now() - shownAtRef.current;
            const wait = Math.max(0, NAV_MIN_DISPLAY_MS - elapsed);
            scheduleHide(wait);
        });

        return () => {
            clearTimers();
            offStart();
            offFinish();
        };
    }, []);

    return (
        <TooltipProvider delayDuration={0}>
            {isVisible && (
                <PagePreloader
                    isLeaving={isLeaving}
                    message={message}
                    label={message}
                />
            )}
            {children}
            <Toaster />
        </TooltipProvider>
    );
}

if (!alreadyBooted) {
    createInertiaApp({
        title: (title) => (title ? `${title} - ${appName}` : appName),
        layout: (name) => {
            switch (true) {
                case name === 'welcome':
                    return null;
                case name.startsWith('auth/'):
                    return AuthLayout;
                case name.startsWith('settings/'):
                    return [AppLayout, SettingsLayout];
                default:
                    return AppLayout;
            }
        },
        strictMode: true,
        withApp(app) {
            return <AppWithPreloader>{app}</AppWithPreloader>;
        },
        progress: {
            color: '#4B5563',
        },
    });
}

// This will set light / dark mode on load...
initializeTheme();
