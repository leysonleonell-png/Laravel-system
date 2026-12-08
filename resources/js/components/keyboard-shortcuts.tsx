import { Portal } from '@radix-ui/react-portal';
import { X, Keyboard } from 'lucide-react';
import { useEffect, useRef } from 'react';

export interface ShortcutItem {
    keys: string[];
    description: string;
    category?: string;
}

const SHORTCUTS: ShortcutItem[] = [
    // Global
    { keys: ['⌘', 'K'], description: 'Open command palette', category: 'Global' },
    { keys: ['⌘', '/'], description: 'Show keyboard shortcuts', category: 'Global' },
    { keys: ['⌘', 'B'], description: 'Toggle sidebar', category: 'Global' },
    { keys: ['⌘', 'Shift', 'L'], description: 'Toggle theme (light/dark)', category: 'Global' },

    // Navigation
    { keys: ['G', 'D'], description: 'Go to dashboard', category: 'Navigation' },
    { keys: ['G', 'U'], description: 'Go to users', category: 'Navigation' },
    { keys: ['G', 'R'], description: 'Go to roles', category: 'Navigation' },
    { keys: ['G', 'P'], description: 'Go to permissions', category: 'Navigation' },
    { keys: ['G', 'S'], description: 'Go to security settings', category: 'Navigation' },
    { keys: ['G', 'A'], description: 'Go to appearance', category: 'Navigation' },

    // Actions
    { keys: ['N'], description: 'Create new user (on users page)', category: 'Actions' },
    { keys: ['E'], description: 'Export users CSV (on users page)', category: 'Actions' },
    { keys: ['/'], description: 'Focus search (on users page)', category: 'Actions' },

    // Forms & Dialogs
    { keys: ['Esc'], description: 'Close dialog / dismiss toast', category: 'Forms' },
    { keys: ['Enter'], description: 'Submit form / select item', category: 'Forms' },
    { keys: ['Tab'], description: 'Next focusable element', category: 'Forms' },
    { keys: ['Shift', 'Tab'], description: 'Previous focusable element', category: 'Forms' },

    // Table/Grid Navigation
    { keys: ['↑', '↓'], description: 'Navigate rows/items', category: 'Table' },
    { keys: ['←', '→'], description: 'Navigate columns', category: 'Table' },
    { keys: ['Home'], description: 'First row/item', category: 'Table' },
    { keys: ['End'], description: 'Last row/item', category: 'Table' },
    { keys: ['Page Up'], description: 'Page up', category: 'Table' },
    { keys: ['Page Down'], description: 'Page down', category: 'Table' },

    // Accessibility
    { keys: ['⌘', 'Option', '1'], description: 'Skip to main content', category: 'Accessibility' },
    { keys: ['⌘', 'Option', '2'], description: 'Skip to navigation', category: 'Accessibility' },
];

function Kbd({ children }: { children: React.ReactNode }) {
    return (
        <kbd className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 font-mono text-[12px] text-foreground ring-1 ring-border">
            {children}
        </kbd>
    );
}

function Keys({ keys }: { keys: string[] }) {
    return (
        <span className="flex items-center gap-1">
            {keys.map((key, index) => (
                <span key={key}>
                    <Kbd>{key}</Kbd>
                    {index < keys.length - 1 && <span className="text-muted-foreground">+</span>}
                </span>
            ))}
        </span>
    );
}

export function KeyboardShortcutsHelp({
    isOpen,
    onClose,
}: {
    isOpen: boolean;
    onClose: () => void;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const previousActiveElement = useRef<HTMLElement | null>(null);

    useEffect(() => {
        if (isOpen) {
            previousActiveElement.current = document.activeElement as HTMLElement;
            dialogRef.current?.showModal();
            // Focus the close button for accessibility
            setTimeout(() => {
                dialogRef.current?.querySelector('button')?.focus();
            }, 10);
        } else {
            dialogRef.current?.close();
            previousActiveElement.current?.focus();
        }
    }, [isOpen]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (!isOpen) {
return;
}

            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const grouped = SHORTCUTS.reduce<Record<string, ShortcutItem[]>>((acc, item) => {
        const category = item.category ?? 'Other';

        if (!acc[category]) {
acc[category] = [];
}

        acc[category].push(item);

        return acc;
    }, {});

    if (!isOpen) {
return null;
}

    return (
        <Portal>
            <dialog
                ref={dialogRef}
                className="relative w-full max-w-2xl rounded-2xl border bg-popover p-6 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.4)]"
                onClose={onClose}
            >
                <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <Keyboard className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold">Keyboard Shortcuts</h2>
                            <p className="text-sm text-muted-foreground">
                                Boost your productivity with these shortcuts
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                        aria-label="Close shortcuts help"
                    >
                        <X className="size-5" />
                    </button>
                </div>

                <div className="mt-6 max-h-[60vh] overflow-auto">
                    {Object.entries(grouped).map(([category, items]) => (
                        <div key={category} className="mb-6 last:mb-0">
                            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                {category}
                            </h3>
                            <dl className="grid gap-3 sm:grid-cols-[auto_1fr]">
                                {items.map((item) => (
                                    <div key={item.description} className="flex items-center gap-4 py-2">
                                        <dt className="shrink-0 w-[200px] sm:w-[240px] text-right text-sm text-muted-foreground">
                                            <Keys keys={item.keys} />
                                        </dt>
                                        <dd className="text-sm text-foreground">{item.description}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    ))}
                </div>

                <div className="mt-6 flex items-center justify-end gap-2 border-t pt-4">
                    <button
                        onClick={onClose}
                        className="rounded-lg border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted"
                    >
                        Got it
                    </button>
                </div>
            </dialog>
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose} />
        </Portal>
    );
}