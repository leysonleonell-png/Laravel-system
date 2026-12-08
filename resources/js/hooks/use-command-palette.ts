import { router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuthz } from '@/hooks/use-authz';

export interface CommandItem {
    id: string;
    label: string;
    description?: string;
    icon?: React.ReactNode;
    shortcut?: string;
    section?: string;
    action: () => void;
    keywords?: string[];
}

export interface UseCommandPaletteReturn {
    isOpen: boolean;
    open: () => void;
    close: () => void;
    toggle: () => void;
    items: CommandItem[];
    filteredItems: CommandItem[];
    setQuery: (query: string) => void;
    query: string;
    selectedIndex: number;
    setSelectedIndex: (index: number) => void;
    executeSelected: () => void;
}

export function useCommandPalette(
    customItems: CommandItem[] = [],
): UseCommandPaletteReturn {
    const { can } = useAuthz();
    const { url: currentUrl } = usePage();
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);

    const baseItems = useMemo<CommandItem[]>(() => {
        const items: CommandItem[] = [
            {
                id: 'dashboard',
                label: 'Dashboard',
                description: 'Go to dashboard overview',
                shortcut: 'G D',
                section: 'Navigation',
                keywords: ['home', 'overview', 'stats'],
                action: () => router.visit('/dashboard'),
            },
            {
                id: 'users',
                label: 'Users',
                description: 'Manage system users',
                shortcut: 'G U',
                section: 'Navigation',
                keywords: ['people', 'accounts', 'management'],
                action: () => router.visit('/users'),
            },
            {
                id: 'roles',
                label: 'Roles',
                description: 'Manage roles and permissions',
                shortcut: 'G R',
                section: 'Navigation',
                keywords: ['access', 'permissions', 'rbac'],
                action: () => router.visit('/roles'),
            },
            {
                id: 'permissions',
                label: 'Permissions',
                description: 'Browse permission catalog',
                shortcut: 'G P',
                section: 'Navigation',
                keywords: ['access', 'abilities', 'catalog'],
                action: () => router.visit('/permissions'),
            },
            {
                id: 'profile',
                label: 'Profile Settings',
                description: 'Update name and email',
                shortcut: 'G P',
                section: 'Account',
                keywords: ['account', 'name', 'email'],
                action: () => router.visit('/settings/profile'),
            },
            {
                id: 'security',
                label: 'Security Settings',
                description: 'Password, 2FA, passkeys',
                shortcut: 'G S',
                section: 'Account',
                keywords: ['password', '2fa', 'passkey', 'auth'],
                action: () => router.visit('/settings/security'),
            },
            {
                id: 'appearance',
                label: 'Appearance',
                description: 'Theme and display preferences',
                shortcut: 'G A',
                section: 'Account',
                keywords: ['theme', 'dark mode', 'display'],
                action: () => router.visit('/settings/appearance'),
            },
            {
                id: 'new-user',
                label: 'Add New User',
                description: 'Create a new user account',
                shortcut: 'N',
                section: 'Actions',
                keywords: ['create', 'add', 'invite'],
                action: () => {
                    // Trigger the create dialog on users page
                    if (currentUrl === '/users') {
                        window.dispatchEvent(new CustomEvent('command:new-user'));
                    } else {
                        router.visit('/users');
                        // The users page will handle opening the dialog
                    }
                },
            },
            {
                id: 'export-users',
                label: 'Export Users CSV',
                description: 'Download filtered user list',
                shortcut: 'E',
                section: 'Actions',
                keywords: ['download', 'csv', 'export'],
                action: () => {
                    if (currentUrl === '/users') {
                        window.dispatchEvent(new CustomEvent('command:export-users'));
                    } else {
                        router.visit('/users');
                    }
                },
            },
            {
                id: 'toggle-sidebar',
                label: 'Toggle Sidebar',
                description: 'Collapse or expand sidebar',
                shortcut: '⌘ B',
                section: 'UI',
                keywords: ['menu', 'navigation', 'collapse'],
                action: () => window.dispatchEvent(new CustomEvent('sidebar:toggle')),
            },
            {
                id: 'toggle-theme',
                label: 'Toggle Theme',
                description: 'Switch between light and dark mode',
                shortcut: '⌘ Shift L',
                section: 'UI',
                keywords: ['dark mode', 'light mode', 'theme'],
                action: () => window.dispatchEvent(new CustomEvent('theme:toggle')),
            },
            {
                id: 'shortcuts',
                label: 'Keyboard Shortcuts',
                description: 'Show all available shortcuts',
                shortcut: '⌘ /',
                section: 'Help',
                keywords: ['help', 'keys', 'hotkeys'],
                action: () => window.dispatchEvent(new CustomEvent('shortcuts:show')),
            },
        ];

        // Filter based on permissions
        return items.filter((item) => {
            if (item.id === 'users' || item.id === 'new-user' || item.id === 'export-users') {
                return can('users.view');
            }

            if (item.id === 'roles') {
return can('roles.view');
}

            if (item.id === 'permissions') {
return can('permissions.view');
}

            return true;
        });
    }, [can, currentUrl]);

    const allItems = useMemo(() => [...baseItems, ...customItems], [baseItems, customItems]);

    const filteredItems = useMemo(() => {
        if (!query.trim()) {
return allItems;
}

        const searchTerms = query.toLowerCase().trim().split(/\s+/);

        return allItems
            .map((item) => {
                const searchText = [
                    item.label,
                    item.description,
                    item.section,
                    ...(item.keywords ?? []),
                ].join(' ').toLowerCase();

                let score = 0;

                for (const term of searchTerms) {
                    if (item.label.toLowerCase().startsWith(term)) {
score += 10;
}

                    if (searchText.includes(term)) {
score += 5;
}

                    if (item.shortcut?.toLowerCase().includes(term)) {
score += 3;
}
                }

                return { item, score };
            })
            .filter(({ score }) => score > 0)
            .sort((a, b) => b.score - a.score)
            .map(({ item }) => item);
    }, [allItems, query]);

    const open = useCallback(() => {
        setQuery('');
        setSelectedIndex(0);
        setIsOpen(true);
    }, []);

    const close = useCallback(() => {
        setIsOpen(false);
        setQuery('');
        setSelectedIndex(0);
    }, []);

    const toggle = useCallback(() => {
        if (isOpen) {
close();
} else {
open();
}
    }, [isOpen, open, close]);

    const executeSelected = useCallback(() => {
        const item = filteredItems[selectedIndex];

        if (item) {
            item.action();
            close();
        }
    }, [filteredItems, selectedIndex, close]);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            // Cmd/Ctrl + K to open
            if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
                if (
                    !event.shiftKey &&
                    event.target instanceof HTMLElement &&
                    !['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)
                ) {
                    event.preventDefault();
                    toggle();
                }
            }

            if (!isOpen) {
return;
}

            switch (event.key) {
                case 'Escape':
                    event.preventDefault();
                    close();
                    break;
                case 'ArrowDown':
                    event.preventDefault();
                    setSelectedIndex((prev) =>
                        Math.min(prev + 1, filteredItems.length - 1),
                    );
                    break;
                case 'ArrowUp':
                    event.preventDefault();
                    setSelectedIndex((prev) => Math.max(prev - 1, 0));
                    break;
                case 'Enter':
                    event.preventDefault();
                    executeSelected();
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, filteredItems.length, toggle, close, executeSelected]);

    // Focus management
    useEffect(() => {
        if (isOpen) {
            // Small delay to let the portal render
            setTimeout(() => {
                const input = document.querySelector('[data-command-palette-input]') as HTMLInputElement;
                input?.focus();
            }, 10);
        }
    }, [isOpen]);

    return {
        isOpen,
        open,
        close,
        toggle,
        items: allItems,
        filteredItems,
        setQuery,
        query,
        selectedIndex,
        setSelectedIndex,
        executeSelected,
    };
}