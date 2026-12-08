import { Head, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    Eye,
    EyeOff,
    Loader2,
    LockKeyhole,
    Mail,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import PasskeyVerify from '@/components/passkey-verify';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = { status?: string; canResetPassword: boolean };

export default function Login({ status, canResetPassword }: Props) {
    const [showPassword, setShowPassword] = useState(false);
    const [capsLock, setCapsLock] = useState(false);
    const { data, setData, post, processing, errors, clearErrors, reset } =
        useForm({ email: '', password: '', remember: false });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (processing) {
            return;
        }

        post(store.url(), { onFinish: () => reset('password') });
    };
    const fieldClass =
        'h-11 rounded-xl border-input bg-background pl-11 text-base shadow-none transition-colors placeholder:text-muted-foreground/75 focus-visible:border-brand-700 focus-visible:ring-brand-700/15 md:text-sm';
    const passwordDescription =
        [
            errors.password ? 'password-error' : '',
            capsLock ? 'caps-lock-warning' : '',
        ]
            .filter(Boolean)
            .join(' ') || undefined;

    return (
        <>
            <Head title="Sign in | ClinicManage" />
            {status && (
                <div
                    role="status"
                    className="mb-5 flex items-start gap-2.5 rounded-lg border border-success/25 bg-success-soft p-3 text-sm text-success"
                >
                    <CheckCircle2
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden
                    />
                    <span>{status}</span>
                </div>
            )}
            <div className="[&_.bg-background]:bg-card [&_button]:h-11 [&_button]:rounded-lg">
                <PasskeyVerify
                    label="Sign in with a passkey"
                    loadingLabel="Authenticating…"
                    separator="Or continue with email"
                />
            </div>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium">
                        Email address
                    </Label>
                    <div className="relative">
                        <Mail
                            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden
                        />
                        <Input
                            id="email"
                            name="email"
                            type="email"
                            required
                            autoFocus
                            autoComplete="username"
                            inputMode="email"
                            placeholder="you@clinic.example"
                            value={data.email}
                            onChange={(event) => {
                                setData('email', event.target.value);
                                clearErrors('email');
                            }}
                            aria-invalid={Boolean(errors.email)}
                            aria-describedby={
                                errors.email ? 'email-error' : undefined
                            }
                            className={cn(
                                fieldClass,
                                'pr-3',
                                errors.email && 'border-destructive',
                            )}
                        />
                    </div>
                    {errors.email && (
                        <p
                            id="email-error"
                            role="alert"
                            className="text-xs text-destructive"
                        >
                            {errors.email}
                        </p>
                    )}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="password" className="text-sm font-medium">
                        Password
                    </Label>
                    <div className="relative">
                        <LockKeyhole
                            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden
                        />
                        <Input
                            id="password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            placeholder="Enter your password"
                            value={data.password}
                            onChange={(event) => {
                                setData('password', event.target.value);
                                clearErrors('password');
                            }}
                            onKeyDown={(event) =>
                                setCapsLock(event.getModifierState('CapsLock'))
                            }
                            onKeyUp={(event) =>
                                setCapsLock(event.getModifierState('CapsLock'))
                            }
                            onBlur={() => setCapsLock(false)}
                            aria-invalid={Boolean(errors.password)}
                            aria-describedby={passwordDescription}
                            className={cn(
                                fieldClass,
                                'pr-12',
                                errors.password && 'border-destructive',
                            )}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((value) => !value)}
                            aria-label={
                                showPassword ? 'Hide password' : 'Show password'
                            }
                            aria-pressed={showPassword}
                            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            {showPassword ? (
                                <EyeOff className="size-4" aria-hidden />
                            ) : (
                                <Eye className="size-4" aria-hidden />
                            )}
                        </button>
                    </div>
                    {capsLock && (
                        <p
                            id="caps-lock-warning"
                            className="flex items-center gap-1.5 text-xs text-amber-800"
                        >
                            <AlertCircle className="size-3.5" aria-hidden />
                            Caps Lock is on
                        </p>
                    )}
                    {errors.password && (
                        <p
                            id="password-error"
                            role="alert"
                            className="text-xs text-destructive"
                        >
                            {errors.password}
                        </p>
                    )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <Checkbox
                            id="remember"
                            name="remember"
                            checked={data.remember}
                            onCheckedChange={(checked) =>
                                setData('remember', checked === true)
                            }
                        />
                        <Label
                            htmlFor="remember"
                            className="cursor-pointer text-xs font-normal text-muted-foreground"
                        >
                            Remember me
                        </Label>
                    </div>
                    {canResetPassword && (
                        <TextLink
                            href={request()}
                            className="text-xs font-medium text-brand-700 no-underline hover:underline"
                        >
                            Forgot password?
                        </TextLink>
                    )}
                </div>
                <Button
                    type="submit"
                    disabled={processing}
                    aria-busy={processing}
                    data-test="login-button"
                    className={cn(
                        'h-11 w-full rounded-full bg-[#e6f5ac] px-5 font-semibold text-[#24111b] shadow-[0_4px_14px_-8px_rgba(36,17,27,0.3)] hover:bg-[#d8eb94]',
                        processing ? 'justify-center' : 'justify-between',
                    )}
                >
                    {processing ? (
                        <>
                            <Loader2
                                className="size-4 animate-spin"
                                aria-hidden
                            />
                            Signing you in…
                        </>
                    ) : (
                        <>
                            Sign in
                            <span
                                aria-hidden
                                className="flex size-7 items-center justify-center rounded-full bg-[#24111b] text-[#e6f5ac]"
                            >
                                <ArrowRight className="size-3.5" />
                            </span>
                        </>
                    )}
                </Button>
            </form>
            <p className="mt-5 border-t border-border pt-4 text-center text-sm text-muted-foreground">
                New to the workspace?{' '}
                <TextLink
                    href={register()}
                    className="font-medium text-brand-700 no-underline hover:underline"
                >
                    Create an account
                </TextLink>
            </p>
        </>
    );
}

Login.layout = {
    title: 'Welcome back',
    description: 'Sign in with your clinic account to continue.',
};
