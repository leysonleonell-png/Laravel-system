import { useFlashToast } from '@/hooks/use-flash-toast';
import { useAppearance } from '@/hooks/use-appearance';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

function Toaster({ ...props }: ToasterProps) {
    const { resolvedAppearance } = useAppearance();

    useFlashToast();

    return (
        <Sonner
            theme={resolvedAppearance}
            className="toaster group"
            position="bottom-right"
            richColors
            closeButton
            style={
                {
                    '--normal-bg': 'var(--popover)',
                    '--normal-text': 'var(--popover-foreground)',
                    '--normal-border': 'var(--border)',
                    '--success-bg': 'var(--success-soft)',
                    '--success-text': 'var(--success)',
                    '--success-border': 'var(--success)',
                    '--warning-bg': 'var(--warning-soft)',
                    '--warning-text': 'var(--warning)',
                    '--warning-border': 'var(--warning)',
                    '--info-bg': 'var(--info-soft)',
                    '--info-text': 'var(--info)',
                    '--info-border': 'var(--info)',
                    '--error-bg': 'var(--danger-soft)',
                    '--error-text': 'var(--danger)',
                    '--error-border': 'var(--danger)',
                } as React.CSSProperties
            }
            {...props}
        />
    );
}

export { Toaster };
