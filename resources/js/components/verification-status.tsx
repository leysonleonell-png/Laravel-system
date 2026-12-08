import { BadgeCheck, CircleAlert, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

export function VerificationStatus({
    total,
    verified,
}: {
    total: number;
    verified: number;
}) {
    const pending = Math.max(0, total - verified);
    const tone = total === 0 ? 'info' : pending > 0 ? 'warning' : 'success';
    const Icon = total === 0 ? Users : pending > 0 ? CircleAlert : BadgeCheck;

    return (
        <div
            className={cn(
                'flex items-start gap-2 rounded-xl border p-3 text-xs leading-5',
                {
                    'border-info/20 bg-info-soft text-info': tone === 'info',
                    'border-warning/20 bg-warning-soft text-warning':
                        tone === 'warning',
                    'border-success/20 bg-success-soft text-success':
                        tone === 'success',
                },
            )}
        >
            <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>
                {total === 0
                    ? 'No accounts to verify yet.'
                    : pending > 0
                      ? `${pending.toLocaleString()} ${pending === 1 ? 'account needs' : 'accounts need'} email verification.`
                      : 'All account emails are verified.'}
            </p>
        </div>
    );
}
