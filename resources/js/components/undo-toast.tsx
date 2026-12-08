import { RotateCcw, X } from 'lucide-react';
import { useCallback } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface UndoToastOptions {
    message: string;
    onUndo: () => void;
    undoLabel?: string;
    duration?: number;
    description?: string;
}

let undoTimeoutRef: ReturnType<typeof setTimeout> | null = null;
let currentUndoFn: (() => void) | null = null;

export function showUndoToast({
    message,
    onUndo,
    undoLabel = 'Undo',
    duration = 8000,
    description,
}: UndoToastOptions): string | number {
    // Clear any existing undo toast
    if (undoTimeoutRef) {
        clearTimeout(undoTimeoutRef);
        undoTimeoutRef = null;
    }

    if (currentUndoFn) {
        currentUndoFn = null;
    }

    currentUndoFn = onUndo;

    const toastId = toast(message, {
        description,
        duration,
        action: {
            label: undoLabel,
            onClick: () => {
                if (undoTimeoutRef) {
                    clearTimeout(undoTimeoutRef);
                    undoTimeoutRef = null;
                }

                onUndo();
                currentUndoFn = null;
            },
        },
        onDismiss: () => {
            if (undoTimeoutRef) {
                clearTimeout(undoTimeoutRef);
                undoTimeoutRef = null;
            }

            currentUndoFn = null;
        },
        className: cn(
            'border-l-4 border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-100 dark:border-amber-400',
        ),
        actionButtonStyle: {
            backgroundColor: 'transparent',
            color: 'inherit',
            border: 'none',
            padding: '0',
            font: 'inherit',
            cursor: 'pointer',
        },
    });

    return toastId;
}

export function dismissUndoToast(toastId: string | number): void {
    if (undoTimeoutRef) {
        clearTimeout(undoTimeoutRef);
        undoTimeoutRef = null;
    }

    currentUndoFn = null;
    toast.dismiss(toastId);
}

export function useUndoToast() {
    const show = useCallback((options: UndoToastOptions) => {
        return showUndoToast(options);
    }, []);
    const dismiss = useCallback((toastId: string | number) => {
        dismissUndoToast(toastId);
    }, []);

    return { show, dismiss };
}

/* Alternative: Custom render for more control */
export function UndoToast({
    message,
    onUndo,
    undoLabel = 'Undo',
    description,
}: UndoToastOptions) {
    return (
        <div
            className="group flex w-full items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-lg dark:border-amber-800 dark:bg-amber-900/30"
            role="alert"
            aria-live="polite"
        >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-800 dark:text-amber-400">
                <RotateCcw className="size-5" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="font-medium text-amber-900 dark:text-amber-100">{message}</p>
                {description && (
                    <p className="mt-0.5 text-sm text-amber-700 dark:text-amber-300">
                        {description}
                    </p>
                )}
                <div className="mt-3 flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        className="bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200 dark:bg-amber-800 dark:text-amber-100 dark:border-amber-700"
                        onClick={onUndo}
                    >
                        <RotateCcw className="size-3.5 mr-1.5" />
                        {undoLabel}
                    </Button>
                    <button
                        className="rounded-lg p-1 text-amber-600 hover:bg-amber-200 dark:text-amber-400 dark:hover:bg-amber-800"
                        onClick={() => toast.dismiss()}
                        aria-label="Dismiss"
                    >
                        <X className="size-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}