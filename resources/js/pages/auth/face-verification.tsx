import { Head, Link, useForm } from '@inertiajs/react';
import {
    Camera,
    CheckCircle2,
    KeyRound,
    ScanFace,
    ShieldCheck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { store } from '@/actions/App/Http/Controllers/AdminFaceVerificationController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { logout } from '@/routes';

export default function FaceVerification({
    enrolling,
    challenge,
}: {
    enrolling: boolean;
    challenge: string;
}) {
    const video = useRef<HTMLVideoElement>(null);
    const stream = useRef<MediaStream | null>(null);
    const mounted = useRef(true);
    const autoTriggered = useRef(false);
    const [ready, setReady] = useState(false);
    const [cameraError, setCameraError] = useState('');
    const form = useForm({
        image: null as File | null,
        challenge,
        password: '',
        consent: false,
    });

    useEffect(() => {
        mounted.current = true;
        void startCamera();

        return () => {
            mounted.current = false;
            stream.current?.getTracks().forEach((track) => track.stop());
        };
    }, []);

    useEffect(() => {
        if (!ready || enrolling || form.processing || autoTriggered.current) {
            return;
        }

        autoTriggered.current = true;
        const timer = window.setTimeout(() => {
            capture();
        }, 1200);

        return () => window.clearTimeout(timer);
    }, [ready, enrolling, form.processing]);

    async function startCamera() {
        setCameraError('');

        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
            setCameraError(
                'Camera access needs HTTPS or localhost. Open the clinic using a secure address.',
            );

            return;
        }

        try {
            const camera = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: 640, height: 480 },
                audio: false,
            });

            if (!mounted.current) {
                camera.getTracks().forEach((track) => track.stop());

                return;
            }

            stream.current?.getTracks().forEach((track) => track.stop());
            stream.current = camera;

            if (video.current) {
                video.current.srcObject = camera;
                await video.current.play();
            }

            setReady(true);
        } catch {
            setCameraError(
                'Camera unavailable. Allow camera access in your browser and try again.',
            );
        }
    }

    function capture() {
        if (!video.current?.videoWidth) {
            return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = Math.round(
            (640 * video.current.videoHeight) / video.current.videoWidth,
        );
        canvas
            .getContext('2d')
            ?.drawImage(video.current, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    setCameraError('Could not capture the image. Try again.');

                    return;
                }

                form.transform((data) => ({
                    ...data,
                    challenge,
                    image: new File([blob], 'capture.jpg', {
                        type: 'image/jpeg',
                    }),
                }));
                form.post(store.url(), {
                    forceFormData: true,
                    onFinish: () => form.reset('password'),
                });
            },
            'image/jpeg',
            0.9,
        );
    }

    return (
        <>
            <Head title="Admin face verification" />
            <div className="mx-auto overflow-hidden rounded-2xl border border-cyan-300/20 bg-[#071326] p-4 text-slate-50 shadow-[0_0_70px_-25px_rgba(6,182,212,0.3)] ring-1 ring-white/5 sm:p-5">
                <div className="relative mb-5 border-b border-white/10 pb-4 pl-12">
                    <span className="absolute top-1 left-0 flex size-9 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-300 shadow-lg shadow-cyan-500/10">
                        <ScanFace className="size-5" />
                    </span>
                    <p className="text-[10px] font-semibold tracking-[0.2em] text-cyan-300 uppercase">
                        Secure identity check
                    </p>
                    <h1 className="mt-1.5 text-lg font-semibold tracking-tight text-white">
                        {enrolling
                            ? 'Set up face verification'
                            : 'Verify your identity'}
                    </h1>
                    <p className="mt-1.5 max-w-lg text-xs leading-5 text-slate-300">
                        {enrolling
                            ? 'Enroll your face once with your password, then take a fresh capture to verify.'
                            : 'Look straight at the camera in good light, with only your face in the frame.'}
                    </p>
                </div>

                <div className="grid items-start gap-5 sm:grid-cols-[1.1fr_1fr]">
                    <div className="min-w-0">
                        <div className="relative overflow-hidden rounded-2xl border border-cyan-300/25 bg-[#061725] p-1.5 shadow-[0_0_35px_-15px_rgba(34,211,238,0.32)]">
                            <div className="relative overflow-hidden rounded-[1.25rem] bg-[#061725]">
                                <video
                                    ref={video}
                                    muted
                                    playsInline
                                    aria-label="Live camera preview for face verification"
                                    className="aspect-[4/3] max-h-64 w-full -scale-x-100 object-contain"
                                />

                                {!ready && (
                                    <div
                                        aria-hidden
                                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(14,116,144,0.25),transparent_75%)]"
                                    >
                                        <svg
                                            viewBox="0 0 320 180"
                                            className="h-full w-full fill-none text-cyan-400"
                                        >
                                            <g
                                                stroke="currentColor"
                                                strokeWidth="0.7"
                                            >
                                                <circle
                                                    cx="160"
                                                    cy="90"
                                                    r="76"
                                                    opacity="0.25"
                                                    strokeDasharray="2 4"
                                                />
                                                <circle
                                                    cx="160"
                                                    cy="90"
                                                    r="69"
                                                    opacity="0.35"
                                                />
                                                <ellipse
                                                    cx="160"
                                                    cy="90"
                                                    rx="82"
                                                    ry="28"
                                                    transform="rotate(-18 160 90)"
                                                    opacity="0.6"
                                                />
                                                <ellipse
                                                    cx="160"
                                                    cy="90"
                                                    rx="29"
                                                    ry="80"
                                                    transform="rotate(-12 160 90)"
                                                    opacity="0.6"
                                                />
                                                <path
                                                    d="M160 34 C132 34 122 57 125 85 L128 112 Q132 136 160 148 Q188 136 192 112 L195 85 C198 57 188 34 160 34Z"
                                                    fill="currentColor"
                                                    fillOpacity="0.05"
                                                    opacity="0.8"
                                                />
                                                <path
                                                    d="M128 71 Q160 86 192 71 M126 92 Q160 108 194 92 M130 114 Q160 126 190 114 M160 36 V145 M139 43 Q124 90 146 140 M181 43 Q196 90 174 140 M154 83 L150 109 H165 M147 123 Q160 129 173 123"
                                                    opacity="0.4"
                                                />
                                                <path
                                                    d="M139 85 H149 M171 85 H181"
                                                    strokeWidth="3"
                                                    strokeLinecap="round"
                                                    className="drop-shadow-[0_0_5px_#22d3ee]"
                                                />
                                                <path
                                                    d="M83 84 Q160 118 237 84"
                                                    strokeWidth="1.5"
                                                    className="drop-shadow-[0_0_5px_#22d3ee]"
                                                />
                                                <path
                                                    d="M22 58 H47 M22 64 H38 M273 120 H298 M282 126 H298"
                                                    opacity="0.4"
                                                />
                                            </g>
                                        </svg>
                                    </div>
                                )}

                                <div className="pointer-events-none absolute inset-0">
                                    <div className="absolute top-4 left-4 h-9 w-9 rounded-tl-xl border-t-2 border-l-2 border-cyan-300 shadow-[-2px_-2px_14px_-5px_rgba(34,211,238,0.9)]" />
                                    <div className="absolute top-4 right-4 h-9 w-9 rounded-tr-xl border-t-2 border-r-2 border-cyan-300 shadow-[2px_-2px_14px_-5px_rgba(34,211,238,0.9)]" />
                                    <div className="absolute bottom-4 left-4 h-9 w-9 rounded-bl-xl border-b-2 border-l-2 border-cyan-300 shadow-[-2px_2px_14px_-5px_rgba(34,211,238,0.9)]" />
                                    <div className="absolute right-4 bottom-4 h-9 w-9 rounded-br-xl border-r-2 border-b-2 border-cyan-300 shadow-[2px_2px_14px_-5px_rgba(34,211,238,0.9)]" />

                                    <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/65 px-2.5 py-1.5 text-[9px] font-semibold tracking-[0.14em] text-cyan-100 uppercase backdrop-blur-sm">
                                        <span
                                            className={
                                                ready
                                                    ? 'size-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]'
                                                    : 'size-1.5 rounded-full bg-slate-400'
                                            }
                                        />
                                        {ready
                                            ? 'Camera live'
                                            : 'Camera offline'}
                                    </div>

                                    <div className="absolute inset-x-[18%] top-[14%] bottom-[12%] rounded-[48%_48%_42%_42%] border border-dashed border-cyan-200/35" />
                                    <div className="absolute inset-x-[24%] top-[20%] bottom-[18%] rounded-[48%_48%_42%_42%] border border-cyan-300/15" />

                                    {ready && (
                                        <div className="animate-face-scan absolute inset-x-[12%] top-[18%] h-px bg-cyan-300 shadow-[0_0_12px_3px_rgba(34,211,238,0.7)] motion-reduce:animate-none" />
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-3">
                            <p className="flex items-center gap-2 text-xs text-slate-300">
                                <Camera className="size-3.5 text-cyan-300" />
                                {ready
                                    ? 'Center your face inside the guide'
                                    : 'Enable your camera to continue'}
                            </p>
                            <span className="shrink-0 rounded-full border border-cyan-300/20 bg-cyan-300/5 px-2.5 py-1 text-[10px] font-medium tracking-wide text-cyan-200">
                                {ready ? 'READY' : 'WAITING'}
                            </span>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] font-medium text-slate-300">
                                <ShieldCheck className="size-3.5 text-cyan-300" />
                                Encrypted template
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] font-medium text-slate-300">
                                <KeyRound className="size-3.5 text-cyan-300" />
                                One-time challenge
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] font-medium text-slate-300">
                                <CheckCircle2 className="size-3.5 text-cyan-300" />
                                Secure check
                            </span>
                        </div>
                    </div>
                    <div className="min-w-0">
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                            <h2 className="text-sm font-medium text-white">
                                Before you capture
                            </h2>
                            <ol className="mt-2 space-y-2 text-xs leading-5 text-slate-300">
                                <li>
                                    1. Keep your entire face inside the oval.
                                </li>
                                <li>
                                    2. Face a light source and look at the
                                    camera.
                                </li>
                                <li>
                                    3. Hold still and keep the camera at eye
                                    level.
                                </li>
                            </ol>
                        </div>

                        {!ready && (
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-4 w-full border-cyan-300/30 bg-cyan-300/5 text-cyan-100 hover:border-cyan-200/50 hover:bg-cyan-300/10 hover:text-white"
                                onClick={startCamera}
                            >
                                <Camera className="size-4" /> Enable camera
                            </Button>
                        )}

                        {enrolling && (
                            <div className="mt-3 space-y-2 rounded-xl border border-white/10 bg-white/5 p-3">
                                <Label
                                    htmlFor="face-password"
                                    className="text-sm text-slate-100"
                                >
                                    Confirm your password
                                </Label>
                                <Input
                                    id="face-password"
                                    type="password"
                                    autoComplete="current-password"
                                    className="border-white/15 bg-slate-950/70 text-white placeholder:text-slate-500 focus-visible:ring-cyan-300"
                                    value={form.data.password}
                                    onChange={(event) =>
                                        form.setData(
                                            'password',
                                            event.target.value,
                                        )
                                    }
                                />
                                <label className="flex items-start gap-2 text-xs leading-5 text-slate-300">
                                    <input
                                        className="mt-1 accent-cyan-300"
                                        type="checkbox"
                                        checked={form.data.consent}
                                        onChange={(event) =>
                                            form.setData(
                                                'consent',
                                                event.target.checked,
                                            )
                                        }
                                    />{' '}
                                    I agree to store an encrypted face template
                                    on this server for admin verification.
                                    Captures are not kept.
                                </label>
                                <p className="text-xs text-slate-400">
                                    Enroll only your own face. This camera check
                                    does not provide certified liveness
                                    detection.
                                </p>
                            </div>
                        )}

                        <div
                            aria-live="polite"
                            className="mt-3 text-sm text-rose-300"
                        >
                            {cameraError ||
                                Object.values(form.errors).join(' ')}
                        </div>

                        <Button
                            type="button"
                            className="mt-3 h-10 w-full rounded-xl bg-cyan-300 font-semibold text-slate-950 shadow-lg shadow-cyan-950/25 transition-colors hover:bg-cyan-200 disabled:bg-slate-700 disabled:text-slate-400"
                            disabled={
                                !ready ||
                                form.processing ||
                                (enrolling &&
                                    (!form.data.consent || !form.data.password))
                            }
                            onClick={capture}
                        >
                            <ScanFace className="size-4" />
                            {form.processing
                                ? 'Checking…'
                                : enrolling
                                  ? 'Capture and enroll'
                                  : 'Verify and continue'}
                        </Button>

                        <p className="mt-3 text-xs leading-5 text-slate-400">
                            If your face template needs resetting, contact the
                            server administrator.
                        </p>

                        <Link
                            href={logout()}
                            as="button"
                            className="mt-3 block w-full text-center text-sm font-medium text-cyan-200 transition-colors hover:text-white hover:underline"
                        >
                            Sign out
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}

FaceVerification.layout = {
    title: 'Admin face verification',
    description:
        'An extra identity check before entering your clinic workspace.',
};
