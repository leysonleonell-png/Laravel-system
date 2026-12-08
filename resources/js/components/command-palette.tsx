import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
    ArrowDown,
    ArrowUp,
    Command,
    ChevronRight,
    Search,
    X,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { CommandItem } from '@/hooks/use-command-palette';
import { useCommandPalette } from '@/hooks/use-command-palette';
import { cn } from '@/lib/utils';

interface CommandPaletteProps {
    customItems?: CommandItem[];
}

export function CommandPalette({ customItems = [] }: CommandPaletteProps) {
    const {
        isOpen,
        close,
        filteredItems,
        query,
        setQuery,
        selectedIndex,
        setSelectedIndex,
        executeSelected,
    } = useCommandPalette(customItems);

    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const selectedElement = listRef.current?.querySelector(
            `[data-selected="true"]`,
        );
        selectedElement?.scrollIntoView({ block: 'nearest' });
    }, [selectedIndex, filteredItems]);

    if (!isOpen) {
return null;
}

    const groupedItems = filteredItems.reduce<Record<string, CommandItem[]>>(
        (acc, item) => {
            const section = item.section ?? 'Other';

            if (!acc[section]) {
acc[section] = [];
}

            acc[section].push(item);

            return acc;
        },
        {},
    );

    return (
        <DialogPrimitive.Root
            open={isOpen}
            onOpenChange={(open) => {
                if (!open) {
                    close();
                }
            }}
        >
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="animate-fade-in fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
                <DialogPrimitive.Content
                    className="fixed inset-x-0 top-16 z-50 flex justify-center px-4 outline-none"
                    onOpenAutoFocus={(event) => {
                        event.preventDefault();
                        inputRef.current?.focus();
                    }}
                >
                    <DialogPrimitive.Title className="sr-only">
                        Command palette
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Description className="sr-only">
                        Search and run available commands.
                    </DialogPrimitive.Description>
                    <div className="animate-slide-down w-full max-w-2xl">
                        {/* Search Input */}
                        <div className="relative">
                            <div className="absolute inset-0 overflow-hidden rounded-xl bg-popover/95 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.4)] ring-1 ring-border backdrop-blur-xl" />
                            <div className="relative flex items-center gap-3 rounded-xl bg-popover/95 p-3 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.4)] ring-1 ring-border backdrop-blur-xl">
                                <Search
                                    className="size-5 shrink-0 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <input
                                    ref={inputRef}
                                    data-command-palette-input
                                    type="text"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Escape') {
close();
}
                                    }}
                                    placeholder="Type a command or search…"
                                    className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                                    aria-label="Search commands"
                                    autoComplete="off"
                                    spellCheck={false}
                                />
                                <kbd className="hidden shrink-0 rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline-flex">
                                    ⌘K
                                </kbd>
                                <button
                                    onClick={close}
                                    className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                    aria-label="Close command palette"
                                >
                                    <X className="size-4" />
                                </button>
                            </div>
                        </div>

                        {/* Results */}
                        <div
                            ref={listRef}
                            className="mt-2 max-h-[50vh] overflow-hidden rounded-xl bg-popover/95 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.4)] ring-1 ring-border backdrop-blur-xl"
                            role="listbox"
                            aria-label="Commands"
                        >
                            {filteredItems.length === 0 ? (
                                <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
                                    <Command className="size-10 text-muted-foreground/50" />
                                    <p className="text-sm text-muted-foreground">
                                        {query.trim()
                                            ? `No commands found for “${query}”`
                                            : 'No commands available'}
                                    </p>
                                    {query.trim() && (
                                        <button
                                            onClick={() => setQuery('')}
                                            className="text-sm text-primary hover:underline"
                                        >
                                            Clear search
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="max-h-[50vh] overflow-auto">
                                    {Object.entries(groupedItems).map(
                                        ([section, items]) => (
                                            <div key={section} className="py-1">
                                                <div className="px-3 py-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                                    {section}
                                                </div>
                                                <ul
                                                    role="group"
                                                    aria-label={section}
                                                >
                                                    {items.map(
                                                        (item, index) => {
                                                            const isSelected =
                                                                selectedIndex ===
                                                                index;
                                                            const globalIndex =
                                                                filteredItems.indexOf(
                                                                    item,
                                                                );

                                                            return (
                                                                <li
                                                                    key={
                                                                        item.id
                                                                    }
                                                                    role="option"
                                                                    aria-selected={
                                                                        isSelected
                                                                    }
                                                                    data-selected={
                                                                        isSelected
                                                                    }
                                                                    className={cn(
                                                                        'relative flex items-center gap-3 px-3 py-2 text-sm transition-colors outline-none',
                                                                        isSelected
                                                                            ? 'bg-accent text-accent-foreground'
                                                                            : 'text-foreground hover:bg-accent/50',
                                                                    )}
                                                                    onClick={() => {
                                                                        setSelectedIndex(
                                                                            globalIndex,
                                                                        );
                                                                        executeSelected();
                                                                    }}
                                                                    onMouseEnter={() =>
                                                                        setSelectedIndex(
                                                                            globalIndex,
                                                                        )
                                                                    }
                                                                >
                                                                    {item.icon && (
                                                                        <span
                                                                            className="flex size-5 shrink-0 items-center justify-center"
                                                                            aria-hidden="true"
                                                                        >
                                                                            {
                                                                                item.icon
                                                                            }
                                                                        </span>
                                                                    )}
                                                                    <div className="min-w-0 flex-1">
                                                                        <p className="truncate font-medium">
                                                                            {
                                                                                item.label
                                                                            }
                                                                        </p>
                                                                        {item.description && (
                                                                            <p className="truncate text-[12px] text-muted-foreground/80">
                                                                                {
                                                                                    item.description
                                                                                }
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                    {item.shortcut && (
                                                                        <kbd className="shrink-0 rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground/80">
                                                                            {
                                                                                item.shortcut
                                                                            }
                                                                        </kbd>
                                                                    )}
                                                                    {isSelected && (
                                                                        <ChevronRight
                                                                            className="size-4 shrink-0 text-current"
                                                                            aria-hidden="true"
                                                                        />
                                                                    )}
                                                                </li>
                                                            );
                                                        },
                                                    )}
                                                </ul>
                                            </div>
                                        ),
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Hint */}
                        <div className="mt-3 flex items-center justify-center gap-4 text-[11px] text-muted-foreground">
                            <kbd className="flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono">
                                <ArrowUp className="size-3" />{' '}
                                <ArrowDown className="size-3" />
                            </kbd>
                            <span>Navigate</span>
                            <kbd className="flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono">
                                Enter
                            </kbd>
                            <span>Select</span>
                            <kbd className="flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono">
                                Esc
                            </kbd>
                            <span>Close</span>
                        </div>
                    </div>
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}
