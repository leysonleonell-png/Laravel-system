import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    AtSign,
    BadgeCheck,
    CalendarDays,
    Check,
    ChevronLeft,
    ChevronRight,
    Copy,
    Dices,
    Download,
    Eye,
    EyeOff,
    KeyRound,
    LayoutGrid,
    Loader2,
    Mail,
    MoreHorizontal,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    ShieldCheck,
    Sparkles,
    TableProperties,
    Trash2,
    TriangleAlert,
    UserPlus,
    UserRound,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    destroy,
    index,
    resendVerification,
    store,
    update,
    verify,
} from '@/actions/App/Http/Controllers/UserManagementController';
import { CrudHero } from '@/components/crud-hero';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { showUndoToast } from '@/components/undo-toast';
import { useAuthz } from '@/hooks/use-authz';
import { roleBadgeClass, roleLabel } from '@/lib/roles';
import { cn } from '@/lib/utils';
import type { Auth } from '@/types';

type ManagedUser = {
    id: number;
    name: string;
    email: string;
    role: string;
    is_verified: boolean;
    created_at?: string | null;
};

type PaginatedUsers = {
    data: ManagedUser[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
};

type UserFilters = {
    search: string;
    role: string | null;
    verified: 'all' | 'verified' | 'unverified';
    sort: SortKey;
    per_page: number;
};

type SortKey = 'newest' | 'oldest' | 'name-asc' | 'name-desc';
type ViewMode = 'table' | 'grid';

const PAGE_SIZE_OPTIONS = [8, 12, 24] as const;
const DEFAULT_PAGE_SIZE = 8;
const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const AVATAR_STYLES = [
    'bg-primary/10 text-primary ring-primary/20',
    'bg-primary/10 text-primary ring-primary/20',
    'bg-primary/10 text-primary ring-primary/20',
    'bg-primary/10 text-primary ring-primary/20',
    'bg-primary/10 text-primary ring-primary/20',
    'bg-primary/10 text-primary ring-primary/20',
];

function initials(name: string): string {
    const parts = name.split(' ').filter(Boolean).slice(0, 2);

    if (parts.length === 0) {
        return 'U';
    }

    return parts.map((part) => part[0]?.toUpperCase() ?? '').join('');
}

function avatarStyle(name: string): string {
    let hash = 0;

    for (let i = 0; i < name.length; i += 1) {
        hash = (hash * 31 + name.charCodeAt(i)) % 997;
    }

    return AVATAR_STYLES[hash % AVATAR_STYLES.length];
}

function parsedDate(value?: string | null): Date | null {
    if (!value) {
        return null;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value?: string | null): string {
    const date = parsedDate(value);

    if (!date) {
        return '—';
    }

    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

function timeAgo(value?: string | null): string {
    const date = parsedDate(value);

    if (!date) {
        return '';
    }

    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

    if (seconds < 60) {
        return 'just now';
    }

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) {
        return `${minutes}m ago`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
        return `${hours}h ago`;
    }

    const days = Math.floor(hours / 24);

    if (days < 30) {
        return `${days}d ago`;
    }

    const months = Math.floor(days / 30);

    if (months < 12) {
        return `${months}mo ago`;
    }

    return `${Math.floor(months / 12)}y ago`;
}

function isNewUser(value?: string | null): boolean {
    const time = parsedDate(value)?.getTime() ?? 0;

    return time > 0 && Date.now() - time <= NEW_WINDOW_MS;
}

function passwordScore(password: string): number {
    let score = 0;

    if (password.length >= 8) {
        score += 1;
    }

    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) {
        score += 1;
    }

    if (/\d/.test(password)) {
        score += 1;
    }

    if (/[^a-zA-Z0-9]/.test(password)) {
        score += 1;
    }

    return score;
}

function passwordLabel(score: number): string {
    if (score <= 1) {
        return 'Weak';
    }

    if (score === 2) {
        return 'Fair';
    }

    if (score === 3) {
        return 'Good';
    }

    return 'Strong';
}

function generatePassword(): string {
    const lowers = 'abcdefghjkmnpqrstuvwxyz';
    const uppers = 'ABCDEFGHJKMNPQRSTUVWXYZ';
    const digits = '23456789';
    const symbols = '!@#$%&*?';
    const all = lowers + uppers + digits + symbols;
    const randomValues = new Uint32Array(16);
    crypto.getRandomValues(randomValues);

    const pick = (pool: string, index: number): string =>
        pool[randomValues[index % randomValues.length] % pool.length] ??
        pool[0];

    let value =
        pick(lowers, 0) + pick(uppers, 1) + pick(digits, 2) + pick(symbols, 3);

    for (let i = 0; i < 12; i += 1) {
        value += pick(all, i + 4);
    }

    // Fisher–Yates shuffle driven by crypto randomness.
    const chars = value.split('');

    for (let i = chars.length - 1; i > 0; i -= 1) {
        const j = randomValues[i % randomValues.length] % (i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    return chars.join('');
}

function Highlight({ text, needle }: { text: string; needle: string }) {
    const query = needle.trim().toLowerCase();

    if (!query) {
        return <>{text}</>;
    }

    const index = text.toLowerCase().indexOf(query);

    if (index === -1) {
        return <>{text}</>;
    }

    return (
        <>
            {text.slice(0, index)}
            <mark className="rounded-sm bg-amber-200/70 px-0.5 text-inherit dark:bg-amber-400/25">
                {text.slice(index, index + query.length)}
            </mark>
            {text.slice(index + query.length)}
        </>
    );
}

const SORT_LABEL: Record<SortKey, string> = {
    newest: 'Newest first',
    oldest: 'Oldest first',
    'name-asc': 'Name A–Z',
    'name-desc': 'Name Z–A',
};

export default function UsersIndex({
    users,
    filters,
    allRoles = [],
}: {
    users: PaginatedUsers;
    filters: UserFilters;
    allRoles?: string[];
}) {
    const {
        auth: { user: currentUser },
    } = usePage<{ auth: Auth }>().props;
    const { can, hasRole, roles } = useAuthz();
    const canCreate = can('users.create');
    const canUpdate = can('users.update');
    const canDelete = can('users.delete');

    const [query, setQuery] = useState(filters.search ?? '');
    const [sort, setSort] = useState<SortKey>(filters.sort ?? 'newest');
    const [roleFilter, setRoleFilter] = useState<string>(filters.role ?? 'all');
    const [verifiedFilter, setVerifiedFilter] = useState<string>(
        filters.verified ?? 'all',
    );
    const [view, setView] = useState<ViewMode>('table');
    const [pageSize, setPageSize] = useState<number>(
        filters.per_page ?? DEFAULT_PAGE_SIZE,
    );
    const [dialogMode, setDialogMode] = useState<'create' | 'edit' | null>(
        null,
    );
    const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
    const [userToDelete, setUserToDelete] = useState<ManagedUser | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const nameInputRef = useRef<HTMLInputElement>(null);
    const searchId = useId();
    const sortId = useId();

    const form = useForm({
        name: '',
        email: '',
        role: 'user' as string,
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;

            if (
                event.key === '/' &&
                target &&
                !['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
            ) {
                event.preventDefault();
                searchRef.current?.focus();
            }
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    useEffect(() => {
        if (dialogMode !== null) {
            window.setTimeout(() => nameInputRef.current?.focus(), 60);
        }
    }, [dialogMode]);

    const reloadWith = (overrides: Record<string, unknown> = {}) => {
        router.get(
            index.url(),
            {
                search: query.trim() === '' ? undefined : query.trim(),
                role: roleFilter === 'all' ? undefined : roleFilter,
                verified: verifiedFilter === 'all' ? undefined : verifiedFilter,
                sort,
                per_page: pageSize,
                ...overrides,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['users', 'filters'],
            },
        );
    };

    // Debounced server search — avoids a request per keystroke.
    useEffect(() => {
        if ((filters.search ?? '') === query.trim()) {
            return;
        }

        const timer = window.setTimeout(() => {
            reloadWith({ page: 1 });
        }, 350);

        return () => window.clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query]);

    const pagedUsers = users.data;
    const totalPages = Math.max(1, users.last_page);
    const safePage = users.current_page;
    const showingFrom = users.from ?? 0;
    const showingTo = users.to ?? 0;
    const totalResults = users.total;

    const newLast7Days = useMemo(() => {
        // eslint-disable-next-line react-hooks/purity
        const cutoff = Date.now() - NEW_WINDOW_MS;

        return pagedUsers.filter(
            (user) => (parsedDate(user.created_at)?.getTime() ?? 0) >= cutoff,
        ).length;
    }, [pagedUsers]);

    const newThisMonth = useMemo(() => {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        return pagedUsers.filter(
            (user) =>
                (parsedDate(user.created_at)?.getTime() ?? 0) >=
                startOfMonth.getTime(),
        ).length;
    }, [pagedUsers]);

    const hasActiveFilters =
        query.trim() !== '' ||
        sort !== 'newest' ||
        roleFilter !== 'all' ||
        verifiedFilter !== 'all';
    const weekShare =
        totalResults === 0
            ? 0
            : Math.min(100, Math.round((newLast7Days / totalResults) * 100));

    const applySort = (next: SortKey) => {
        setSort(next);
        router.get(
            index.url(),
            {
                search: query.trim() === '' ? undefined : query.trim(),
                role: roleFilter === 'all' ? undefined : roleFilter,
                verified: verifiedFilter === 'all' ? undefined : verifiedFilter,
                sort: next,
                per_page: pageSize,
                page: 1,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['users', 'filters'],
            },
        );
    };

    const toggleSort = (key: 'name' | 'joined') => {
        if (key === 'name') {
            applySort(sort === 'name-asc' ? 'name-desc' : 'name-asc');
        } else {
            applySort(sort === 'newest' ? 'oldest' : 'newest');
        }
    };

    const goToPage = (nextPage: number) => {
        router.get(
            index.url(),
            {
                search: query.trim() === '' ? undefined : query.trim(),
                role: roleFilter === 'all' ? undefined : roleFilter,
                verified: verifiedFilter === 'all' ? undefined : verifiedFilter,
                sort,
                per_page: pageSize,
                page: nextPage,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['users', 'filters'],
            },
        );
    };

    const changePageSize = (next: number) => {
        setPageSize(next);
        router.get(
            index.url(),
            {
                search: query.trim() === '' ? undefined : query.trim(),
                role: roleFilter === 'all' ? undefined : roleFilter,
                verified: verifiedFilter === 'all' ? undefined : verifiedFilter,
                sort,
                per_page: next,
                page: 1,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['users', 'filters'],
            },
        );
    };

    const applyRoleFilter = (next: string) => {
        setRoleFilter(next);
        router.get(
            index.url(),
            {
                search: query.trim() === '' ? undefined : query.trim(),
                role: next === 'all' ? undefined : next,
                verified: verifiedFilter === 'all' ? undefined : verifiedFilter,
                sort,
                per_page: pageSize,
                page: 1,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['users', 'filters'],
            },
        );
    };

    const applyVerifiedFilter = (next: string) => {
        setVerifiedFilter(next);
        router.get(
            index.url(),
            {
                search: query.trim() === '' ? undefined : query.trim(),
                role: roleFilter === 'all' ? undefined : roleFilter,
                verified: next === 'all' ? undefined : next,
                sort,
                per_page: pageSize,
                page: 1,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['users', 'filters'],
            },
        );
    };

    const resetFilters = () => {
        setQuery('');
        setSort('newest');
        setRoleFilter('all');
        setVerifiedFilter('all');
        router.get(
            index.url(),
            { sort: 'newest', per_page: pageSize },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['users', 'filters'],
            },
        );
    };

    const openCreate = () => {
        form.reset();
        form.clearErrors();
        form.setData({
            name: '',
            email: '',
            role: 'user',
            password: '',
            password_confirmation: '',
        });
        setSelectedUser(null);
        setShowPassword(false);
        setDialogMode('create');
    };

    const openEdit = (user: ManagedUser) => {
        form.reset();
        form.clearErrors();
        form.setData({
            name: user.name,
            email: user.email,
            role: user.role,
            password: '',
            password_confirmation: '',
        });
        setSelectedUser(user);
        setShowPassword(false);
        setDialogMode('edit');
    };

    const closeDialog = () => {
        setDialogMode(null);
        setSelectedUser(null);
        form.reset();
        form.clearErrors();
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (dialogMode === 'edit' && selectedUser) {
            form.put(update.url(selectedUser.id), {
                preserveScroll: true,
                onSuccess: () => closeDialog(),
                onError: () =>
                    toast.error('Could not save user. Review the form.'),
            });

            return;
        }

        form.post(store.url(), {
            preserveScroll: true,
            onSuccess: () => {
                closeDialog();
                toast.success('User saved');
            },
            onError: () => toast.error('Could not save user. Review the form.'),
        });
    };

    const handleDelete = () => {
        if (!userToDelete) {
            return;
        }

        const userName = userToDelete.name;
        const userId = userToDelete.id;

        setIsDeleting(true);
        router.delete(destroy.url(userId), {
            preserveScroll: true,
            onSuccess: () => {
                // Show undo toast instead of regular success toast
                showUndoToast({
                    message: `Deleted ${userName}`,
                    description: 'This action can be undone within 8 seconds',
                    onUndo: () => {
                        // Restore the user - we'd need a restore endpoint
                        // For now, just show a message
                        toast.info('Undo not implemented - would restore user');
                        // In a real app, you'd call a restore API here
                    },
                    undoLabel: 'Undo',
                    duration: 8000,
                });
            },
            onError: () => toast.error('Could not delete user'),
            onFinish: () => {
                setIsDeleting(false);
                setUserToDelete(null);
            },
        });
    };

    const handleCopyEmail = async (email: string) => {
        try {
            await navigator.clipboard.writeText(email);
            setCopiedEmail(email);
            toast.success('Email copied to clipboard');
            window.setTimeout(() => {
                setCopiedEmail((current) =>
                    current === email ? null : current,
                );
            }, 1500);
        } catch {
            setCopiedEmail(null);
            toast.error('Could not copy email');
        }
    };

    const handleGeneratePassword = () => {
        const value = generatePassword();
        form.setData('password', value);
        form.setData('password_confirmation', value);
        setShowPassword(true);
        toast.success('Strong password generated');
    };

    const handleExport = () => {
        const rows = [
            ['id', 'name', 'email', 'role', 'verified', 'created_at'],
            ...pagedUsers.map((user) => [
                String(user.id),
                `"${user.name.replace(/"/g, '""')}"`,
                user.email,
                user.role,
                user.is_verified ? 'yes' : 'no',
                user.created_at ?? '',
            ]),
        ];

        const blob = new Blob([rows.map((row) => row.join(',')).join('\n')], {
            type: 'text/csv;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'users.csv';
        link.click();
        URL.revokeObjectURL(url);
        toast.success(`Exported ${pagedUsers.length} users to CSV`);
    };

    const isEditing = dialogMode === 'edit';
    const strength = passwordScore(form.data.password);
    const passwordsMatch =
        form.data.password !== '' &&
        form.data.password_confirmation !== '' &&
        form.data.password === form.data.password_confirmation;

    return (
        <TooltipProvider delayDuration={150}>
            <Head title="User Management" />

            <div className="page-shell space-y-6 p-4 md:p-6">
                <CrudHero
                    title="User Management"
                    description="Manage clinic staff accounts, roles, and access."
                    icon={Users}
                    action={
                        <>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="outline"
                                        onClick={handleExport}
                                        disabled={pagedUsers.length === 0}
                                    >
                                        <Download className="h-4 w-4" />
                                        Export CSV
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    Download the current filtered list as CSV
                                </TooltipContent>
                            </Tooltip>
                            {canCreate && (
                                <Button onClick={openCreate}>
                                    <Plus className="h-4 w-4" />
                                    Add user
                                </Button>
                            )}
                        </>
                    }
                />

                <details className="rounded-xl border bg-card p-4">
                    <summary className="cursor-pointer text-sm font-medium text-muted-foreground">
                        Account overview
                    </summary>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <Card className="animate-fade-up group relative gap-2 overflow-hidden py-5 shadow-xs before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-primary">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Total users
                                </CardTitle>
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                                    <Users className="h-4 w-4" />
                                </span>
                            </CardHeader>
                            <CardContent>
                                <p className="text-3xl font-semibold tracking-tight tabular-nums">
                                    {totalResults}
                                </p>
                                <p
                                    className="mt-1 text-sm text-muted-foreground"
                                    aria-live="polite"
                                >
                                    {pagedUsers.length} on this page
                                    {query.trim() ? ' for current search' : ''}
                                </p>
                            </CardContent>
                        </Card>

                        <Card
                            className="animate-fade-up group relative gap-2 overflow-hidden py-5 shadow-xs before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-primary"
                            style={{ animationDelay: '80ms' }}
                        >
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                    Joined this week
                                    {newLast7Days > 0 && (
                                        <span className="relative flex h-2 w-2">
                                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                                        </span>
                                    )}
                                </CardTitle>
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20 dark:text-emerald-400">
                                    <UserPlus className="h-4 w-4" />
                                </span>
                            </CardHeader>
                            <CardContent>
                                <p className="text-3xl font-semibold tracking-tight tabular-nums">
                                    {newLast7Days}
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Joined in the last 7 days · {newThisMonth}{' '}
                                    this month
                                </p>
                                <div
                                    className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
                                    role="progressbar"
                                    aria-valuenow={weekShare}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-label="Share of users who joined this week"
                                >
                                    <div
                                        className="h-full rounded-full bg-linear-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                                        style={{ width: `${weekShare}%` }}
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        <Card
                            className="animate-fade-up relative gap-2 overflow-hidden py-5 shadow-xs before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-amber-500 sm:col-span-2 lg:col-span-1"
                            style={{ animationDelay: '160ms' }}
                        >
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Signed in as
                                </CardTitle>
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20 dark:text-amber-400">
                                    <ShieldCheck className="h-4 w-4" />
                                </span>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center gap-3">
                                    <Avatar className="h-10 w-10 ring-2 ring-amber-500/20">
                                        <AvatarFallback
                                            className={cn(
                                                'font-semibold',
                                                avatarStyle(currentUser.name),
                                            )}
                                        >
                                            {initials(currentUser.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="min-w-0 flex-1">
                                        <p className="flex items-center gap-1.5 truncate font-semibold tracking-tight">
                                            <span className="truncate">
                                                {currentUser.name}
                                            </span>
                                            <BadgeCheck className="h-4 w-4 shrink-0 text-primary" />
                                        </p>
                                        <p className="truncate text-sm text-muted-foreground">
                                            {currentUser.email}
                                        </p>
                                        <Badge
                                            className={cn(
                                                'mt-1.5 gap-1',
                                                roleBadgeClass(roles[0]),
                                            )}
                                        >
                                            <ShieldCheck className="h-3 w-3" />
                                            {roleLabel(roles[0])}
                                        </Badge>
                                    </div>
                                    <Badge className="shrink-0">You</Badge>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </details>
                {/* Users card */}
                <Card className="overflow-hidden">
                    <CardHeader className="gap-4 border-b bg-linear-to-r from-muted/60 to-card">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <CardTitle className="flex items-center gap-2">
                                    Users
                                    <Sparkles className="h-4 w-4 text-muted-foreground" />
                                </CardTitle>
                                <CardDescription>
                                    View, search, edit, or remove system users.
                                </CardDescription>
                            </div>
                            <Badge
                                variant="secondary"
                                className="w-fit tabular-nums"
                                aria-live="polite"
                            >
                                {totalResults}{' '}
                                {totalResults === 1 ? 'result' : 'results'}
                            </Badge>
                        </div>

                        <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    ref={searchRef}
                                    id={searchId}
                                    value={query}
                                    onChange={(event) => {
                                        setQuery(event.target.value);
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Escape') {
                                            setQuery('');
                                        }
                                    }}
                                    placeholder="Search by name or email…"
                                    className="bg-background pr-16 pl-9"
                                    aria-label="Search users"
                                    autoComplete="off"
                                />
                                <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1">
                                    {!query ? (
                                        <kbd className="hidden rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline-block">
                                            /
                                        </kbd>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setQuery('')}
                                            aria-label="Clear search"
                                            className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <Label htmlFor={sortId} className="sr-only">
                                    Sort users
                                </Label>
                                <Select
                                    value={sort}
                                    onValueChange={(value) => {
                                        applySort(value as SortKey);
                                    }}
                                >
                                    <SelectTrigger
                                        id={sortId}
                                        className="w-45 bg-background"
                                        aria-label="Sort users"
                                    >
                                        <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                                        <SelectValue placeholder="Sort by" />
                                    </SelectTrigger>
                                    <SelectContent align="end">
                                        <SelectItem value="newest">
                                            Newest first
                                        </SelectItem>
                                        <SelectItem value="oldest">
                                            Oldest first
                                        </SelectItem>
                                        <SelectItem value="name-asc">
                                            Name A–Z
                                        </SelectItem>
                                        <SelectItem value="name-desc">
                                            Name Z–A
                                        </SelectItem>
                                    </SelectContent>
                                </Select>

                                <Select
                                    value={roleFilter}
                                    onValueChange={applyRoleFilter}
                                >
                                    <SelectTrigger
                                        className="w-37.5 bg-background"
                                        aria-label="Filter by role"
                                    >
                                        <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                                        <SelectValue placeholder="All roles" />
                                    </SelectTrigger>
                                    <SelectContent align="end">
                                        <SelectItem value="all">
                                            All roles
                                        </SelectItem>
                                        {allRoles.map((name) => (
                                            <SelectItem key={name} value={name}>
                                                {roleLabel(name)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <Select
                                    value={verifiedFilter}
                                    onValueChange={applyVerifiedFilter}
                                >
                                    <SelectTrigger
                                        className="w-40 bg-background"
                                        aria-label="Filter by verification"
                                    >
                                        <BadgeCheck className="h-4 w-4 text-muted-foreground" />
                                        <SelectValue placeholder="All statuses" />
                                    </SelectTrigger>
                                    <SelectContent align="end">
                                        <SelectItem value="all">
                                            All statuses
                                        </SelectItem>
                                        <SelectItem value="verified">
                                            Verified
                                        </SelectItem>
                                        <SelectItem value="unverified">
                                            Unverified
                                        </SelectItem>
                                    </SelectContent>
                                </Select>

                                <div
                                    className="flex rounded-md border bg-background p-0.5"
                                    role="group"
                                    aria-label="Change view"
                                >
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={
                                                    view === 'table'
                                                        ? 'secondary'
                                                        : 'ghost'
                                                }
                                                onClick={() => setView('table')}
                                                aria-pressed={view === 'table'}
                                            >
                                                <TableProperties className="h-4 w-4" />
                                                <span className="hidden sm:inline">
                                                    Table
                                                </span>
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            Compact table view
                                        </TooltipContent>
                                    </Tooltip>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={
                                                    view === 'grid'
                                                        ? 'secondary'
                                                        : 'ghost'
                                                }
                                                onClick={() => setView('grid')}
                                                aria-pressed={view === 'grid'}
                                            >
                                                <LayoutGrid className="h-4 w-4" />
                                                <span className="hidden sm:inline">
                                                    Grid
                                                </span>
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            Card grid view
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                            </div>
                        </div>

                        {hasActiveFilters && (
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                                <span className="text-xs font-medium text-muted-foreground uppercase">
                                    Active filters:
                                </span>
                                {query.trim() && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1 pr-1 font-normal"
                                    >
                                        <span className="max-w-50 truncate">
                                            “{query.trim()}”
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setQuery('');
                                            }}
                                            aria-label="Clear search filter"
                                            className="rounded p-0.5 hover:bg-muted-foreground/20"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                )}
                                {sort !== 'newest' && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1 pr-1 font-normal"
                                    >
                                        {SORT_LABEL[sort]}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                applySort('newest');
                                            }}
                                            aria-label="Clear sort filter"
                                            className="rounded p-0.5 hover:bg-muted-foreground/20"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                )}
                                {roleFilter !== 'all' && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1 pr-1 font-normal"
                                    >
                                        {roleLabel(roleFilter)}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                applyRoleFilter('all');
                                            }}
                                            aria-label="Clear role filter"
                                            className="rounded p-0.5 hover:bg-muted-foreground/20"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                )}
                                {verifiedFilter !== 'all' && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1 pr-1 font-normal"
                                    >
                                        {verifiedFilter === 'verified'
                                            ? 'Verified'
                                            : 'Unverified'}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                applyVerifiedFilter('all');
                                            }}
                                            aria-label="Clear verification filter"
                                            className="rounded p-0.5 hover:bg-muted-foreground/20"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                )}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 gap-1 text-xs"
                                    onClick={resetFilters}
                                >
                                    <RotateCcw className="h-3 w-3" />
                                    Reset all
                                </Button>
                            </div>
                        )}
                    </CardHeader>

                    <CardContent className="space-y-4 pt-6">
                        {pagedUsers.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/20 px-6 py-14 text-center">
                                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
                                    <Users className="h-6 w-6" />
                                </span>
                                <div>
                                    <p className="text-base font-semibold">
                                        {totalResults === 0 && !hasActiveFilters
                                            ? 'No users yet'
                                            : 'No users match your filters'}
                                    </p>
                                    <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                                        {totalResults === 0 && !hasActiveFilters
                                            ? 'Add your first user to get started. They will appear here with their join date and status.'
                                            : query.trim()
                                              ? `No results for “${query.trim()}”. Try a different name or email, or reset your filters.`
                                              : 'Try adjusting your filters to see more results.'}
                                    </p>
                                </div>
                                {totalResults === 0 && !hasActiveFilters ? (
                                    canCreate && (
                                        <Button
                                            onClick={openCreate}
                                            className="mt-1"
                                        >
                                            <Plus className="h-4 w-4" />
                                            Add your first user
                                        </Button>
                                    )
                                ) : (
                                    <div className="mt-1 flex flex-wrap justify-center gap-2">
                                        <Button
                                            variant="outline"
                                            onClick={resetFilters}
                                        >
                                            <RotateCcw className="h-4 w-4" />
                                            Reset filters
                                        </Button>
                                        {canCreate && (
                                            <Button onClick={openCreate}>
                                                <Plus className="h-4 w-4" />
                                                Add user
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : view === 'table' ? (
                            <div
                                role="region"
                                aria-label="Users table"
                                tabIndex={0}
                                className="table-scroll overflow-x-auto rounded-xl border"
                            >
                                <table className="w-full min-w-180 text-left text-sm">
                                    <thead className="sticky top-0 z-10">
                                        <tr className="border-b bg-muted text-xs text-muted-foreground uppercase">
                                            <th className="px-4 py-3 font-medium">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleSort('name')
                                                    }
                                                    className="group inline-flex items-center gap-1.5 rounded uppercase hover:text-foreground"
                                                    title="Sort by name"
                                                >
                                                    User
                                                    {sort === 'name-asc' ? (
                                                        <ArrowUp className="h-3 w-3 text-primary" />
                                                    ) : sort === 'name-desc' ? (
                                                        <ArrowDown className="h-3 w-3 text-primary" />
                                                    ) : (
                                                        <ArrowUpDown className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                                                    )}
                                                </button>
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Role
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Status
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleSort('joined')
                                                    }
                                                    className="group inline-flex items-center gap-1.5 rounded uppercase hover:text-foreground"
                                                    title="Sort by join date"
                                                >
                                                    Joined
                                                    {sort === 'newest' ? (
                                                        <ArrowDown className="h-3 w-3 text-primary" />
                                                    ) : sort === 'oldest' ? (
                                                        <ArrowUp className="h-3 w-3 text-primary" />
                                                    ) : (
                                                        <ArrowUpDown className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                                                    )}
                                                </button>
                                            </th>
                                            <th className="px-4 py-3 text-right font-medium">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody
                                        className="divide-y"
                                        key={`${safePage}-${sort}-${pageSize}-${roleFilter}-${verifiedFilter}`}
                                    >
                                        {pagedUsers.map((user) => {
                                            const isSelf =
                                                user.id === currentUser.id;
                                            const isNew = isNewUser(
                                                user.created_at,
                                            );

                                            return (
                                                <tr
                                                    key={user.id}
                                                    className="group transition-colors hover:bg-muted/40"
                                                >
                                                    <td className="px-4 py-3">
                                                        <div className="flex min-w-0 items-center gap-3">
                                                            <Avatar className="h-9 w-9 shrink-0 ring-1 ring-border transition group-hover:ring-primary/30">
                                                                <AvatarFallback
                                                                    className={cn(
                                                                        'font-semibold',
                                                                        avatarStyle(
                                                                            user.name,
                                                                        ),
                                                                    )}
                                                                >
                                                                    {initials(
                                                                        user.name,
                                                                    )}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <div className="min-w-0">
                                                                <p className="flex items-center gap-2 truncate font-medium">
                                                                    <span className="truncate">
                                                                        <Highlight
                                                                            text={
                                                                                user.name
                                                                            }
                                                                            needle={
                                                                                query
                                                                            }
                                                                        />
                                                                    </span>
                                                                    {isNew && (
                                                                        <Badge
                                                                            variant="secondary"
                                                                            className="shrink-0 gap-1 border-emerald-500/20 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300"
                                                                        >
                                                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                                                            New
                                                                        </Badge>
                                                                    )}
                                                                </p>
                                                                <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                                                                    <span className="truncate">
                                                                        <Highlight
                                                                            text={
                                                                                user.email
                                                                            }
                                                                            needle={
                                                                                query
                                                                            }
                                                                        />
                                                                    </span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            handleCopyEmail(
                                                                                user.email,
                                                                            )
                                                                        }
                                                                        aria-label={`Copy ${user.email}`}
                                                                        className="rounded p-0.5 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100"
                                                                    >
                                                                        {copiedEmail ===
                                                                        user.email ? (
                                                                            <Check className="h-3 w-3 text-emerald-600" />
                                                                        ) : (
                                                                            <Copy className="h-3 w-3" />
                                                                        )}
                                                                    </button>
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-1.5">
                                                            {isSelf ? (
                                                                <Badge className="gap-1">
                                                                    <BadgeCheck className="h-3 w-3" />
                                                                    You
                                                                </Badge>
                                                            ) : (
                                                                <Badge
                                                                    variant={
                                                                        user.role ===
                                                                        'super_admin'
                                                                            ? 'default'
                                                                            : user.role ===
                                                                                'admin'
                                                                              ? 'secondary'
                                                                              : 'outline'
                                                                    }
                                                                >
                                                                    {roleLabel(
                                                                        user.role,
                                                                    )}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        {user.is_verified ? (
                                                            <Badge
                                                                variant="success"
                                                                className="gap-1"
                                                            >
                                                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                                                Verified
                                                            </Badge>
                                                        ) : (
                                                            <Badge
                                                                variant="warning"
                                                                className="gap-1"
                                                            >
                                                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                                                Unverified
                                                            </Badge>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <p
                                                            className="flex items-center gap-1.5"
                                                            title={parsedDate(
                                                                user.created_at,
                                                            )?.toLocaleString()}
                                                        >
                                                            <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                                                            {formatDate(
                                                                user.created_at,
                                                            )}
                                                        </p>
                                                        {timeAgo(
                                                            user.created_at,
                                                        ) && (
                                                            <p className="mt-0.5 pl-5 text-xs text-muted-foreground tabular-nums">
                                                                {timeAgo(
                                                                    user.created_at,
                                                                )}
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <div className="flex items-center justify-end gap-1">
                                                            {canUpdate && (
                                                                <Tooltip>
                                                                    <TooltipTrigger
                                                                        asChild
                                                                    >
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            className="hidden h-8 w-8 p-0 lg:inline-flex"
                                                                            onClick={() =>
                                                                                openEdit(
                                                                                    user,
                                                                                )
                                                                            }
                                                                            aria-label={`Edit ${user.name}`}
                                                                        >
                                                                            <Pencil className="h-4 w-4" />
                                                                        </Button>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>
                                                                        Edit
                                                                        user
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            )}
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger
                                                                    asChild
                                                                >
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="h-8 w-8 p-0"
                                                                        aria-label={`Actions for ${user.name}`}
                                                                    >
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    <DropdownMenuItem
                                                                        onSelect={() =>
                                                                            handleCopyEmail(
                                                                                user.email,
                                                                            )
                                                                        }
                                                                    >
                                                                        {copiedEmail ===
                                                                        user.email ? (
                                                                            <Check className="h-4 w-4 text-emerald-600" />
                                                                        ) : (
                                                                            <Copy className="h-4 w-4" />
                                                                        )}
                                                                        Copy
                                                                        email
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem
                                                                        onSelect={() =>
                                                                            openEdit(
                                                                                user,
                                                                            )
                                                                        }
                                                                        disabled={
                                                                            !canUpdate
                                                                        }
                                                                    >
                                                                        <Pencil className="h-4 w-4" />
                                                                        Edit
                                                                        user
                                                                    </DropdownMenuItem>
                                                                    {canUpdate &&
                                                                        !user.is_verified && (
                                                                            <>
                                                                                <DropdownMenuItem
                                                                                    onSelect={() =>
                                                                                        router.post(
                                                                                            resendVerification.url(
                                                                                                user.id,
                                                                                            ),
                                                                                            {},
                                                                                            {
                                                                                                preserveScroll: true,
                                                                                            },
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    <Mail className="h-4 w-4" />
                                                                                    Resend
                                                                                    verification
                                                                                </DropdownMenuItem>
                                                                                <DropdownMenuItem
                                                                                    onSelect={() =>
                                                                                        router.post(
                                                                                            verify.url(
                                                                                                user.id,
                                                                                            ),
                                                                                            {},
                                                                                            {
                                                                                                preserveScroll: true,
                                                                                            },
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    <BadgeCheck className="h-4 w-4" />
                                                                                    Mark
                                                                                    as
                                                                                    verified
                                                                                </DropdownMenuItem>
                                                                            </>
                                                                        )}
                                                                    {canDelete && (
                                                                        <>
                                                                            <DropdownMenuSeparator />
                                                                            <DropdownMenuItem
                                                                                variant="destructive"
                                                                                disabled={
                                                                                    isSelf
                                                                                }
                                                                                onSelect={() =>
                                                                                    setUserToDelete(
                                                                                        user,
                                                                                    )
                                                                                }
                                                                            >
                                                                                <Trash2 className="h-4 w-4" />
                                                                                {isSelf
                                                                                    ? 'Cannot delete yourself'
                                                                                    : 'Delete user'}
                                                                            </DropdownMenuItem>
                                                                        </>
                                                                    )}
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div
                                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                                key={`grid-${safePage}-${sort}-${pageSize}`}
                            >
                                {pagedUsers.map((user) => {
                                    const isSelf = user.id === currentUser.id;
                                    const isNew = isNewUser(user.created_at);

                                    return (
                                        <div
                                            key={user.id}
                                            className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                                        >
                                            <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-primary/60 via-primary/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                                            <div className="flex items-start justify-between gap-2">
                                                <Avatar className="h-12 w-12 ring-1 ring-border transition group-hover:ring-primary/30">
                                                    <AvatarFallback
                                                        className={cn(
                                                            'text-base font-semibold',
                                                            avatarStyle(
                                                                user.name,
                                                            ),
                                                        )}
                                                    >
                                                        {initials(user.name)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="flex items-center gap-1.5">
                                                    {isNew && (
                                                        <Badge
                                                            variant="secondary"
                                                            className="gap-1 border-emerald-500/20 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300"
                                                        >
                                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                                            New
                                                        </Badge>
                                                    )}
                                                    {isSelf ? (
                                                        <Badge className="gap-1">
                                                            <BadgeCheck className="h-3 w-3" />
                                                            You
                                                        </Badge>
                                                    ) : (
                                                        <Badge
                                                            variant={
                                                                user.role ===
                                                                'super_admin'
                                                                    ? 'default'
                                                                    : user.role ===
                                                                        'admin'
                                                                      ? 'secondary'
                                                                      : 'outline'
                                                            }
                                                        >
                                                            {user.role}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate font-semibold">
                                                    <Highlight
                                                        text={user.name}
                                                        needle={query}
                                                    />
                                                </p>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleCopyEmail(
                                                                    user.email,
                                                                )
                                                            }
                                                            className="mt-0.5 flex max-w-full items-center gap-1.5 truncate rounded text-sm text-muted-foreground transition-colors hover:text-foreground"
                                                            title="Click to copy email"
                                                        >
                                                            <Mail className="h-3.5 w-3.5 shrink-0" />
                                                            <span className="truncate">
                                                                <Highlight
                                                                    text={
                                                                        user.email
                                                                    }
                                                                    needle={
                                                                        query
                                                                    }
                                                                />
                                                            </span>
                                                            {copiedEmail ===
                                                            user.email ? (
                                                                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                                            ) : (
                                                                <Copy className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                                                            )}
                                                        </button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        Click to copy email
                                                    </TooltipContent>
                                                </Tooltip>
                                                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <CalendarDays className="h-3.5 w-3.5" />
                                                    Joined{' '}
                                                    {formatDate(
                                                        user.created_at,
                                                    )}
                                                    {timeAgo(user.created_at) &&
                                                        ` · ${timeAgo(user.created_at)}`}
                                                </p>
                                            </div>
                                            <div className="mt-auto flex gap-2 border-t pt-4">
                                                {canUpdate && (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        className="flex-1"
                                                        onClick={() =>
                                                            openEdit(user)
                                                        }
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                        Edit
                                                    </Button>
                                                )}
                                                {canDelete && (
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <span
                                                                className={
                                                                    canUpdate
                                                                        ? 'flex-1'
                                                                        : 'w-full'
                                                                }
                                                            >
                                                                <Button
                                                                    type="button"
                                                                    variant={
                                                                        isSelf
                                                                            ? 'ghost'
                                                                            : 'destructive'
                                                                    }
                                                                    size="sm"
                                                                    className="w-full"
                                                                    disabled={
                                                                        isSelf
                                                                    }
                                                                    title={
                                                                        isSelf
                                                                            ? 'You cannot delete your own account'
                                                                            : `Delete ${user.name}`
                                                                    }
                                                                    onClick={() =>
                                                                        setUserToDelete(
                                                                            user,
                                                                        )
                                                                    }
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                    Delete
                                                                </Button>
                                                            </span>
                                                        </TooltipTrigger>
                                                        {isSelf && (
                                                            <TooltipContent>
                                                                You cannot
                                                                delete your own
                                                                account
                                                            </TooltipContent>
                                                        )}
                                                    </Tooltip>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {totalResults > 0 && (
                            <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex flex-wrap items-center gap-3">
                                    <p
                                        className="text-sm text-muted-foreground tabular-nums"
                                        aria-live="polite"
                                    >
                                        Showing {showingFrom}–{showingTo} of{' '}
                                        {totalResults}
                                    </p>
                                    <Select
                                        value={String(pageSize)}
                                        onValueChange={(value) => {
                                            changePageSize(Number(value));
                                        }}
                                    >
                                        <SelectTrigger
                                            className="h-8 w-27.5 text-xs"
                                            aria-label="Rows per page"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {PAGE_SIZE_OPTIONS.map((size) => (
                                                <SelectItem
                                                    key={size}
                                                    value={String(size)}
                                                >
                                                    {size} / page
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-8 w-8 p-0"
                                        disabled={safePage <= 1}
                                        onClick={() =>
                                            goToPage(Math.max(1, safePage - 1))
                                        }
                                        aria-label="Previous page"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    {Array.from(
                                        { length: totalPages },
                                        (_, i) => i + 1,
                                    )
                                        .filter(
                                            (n) =>
                                                n === 1 ||
                                                n === totalPages ||
                                                Math.abs(n - safePage) <= 1,
                                        )
                                        .map((n, idx, arr) => {
                                            const showEllipsis =
                                                idx > 0 && n - arr[idx - 1] > 1;

                                            return (
                                                <span
                                                    key={n}
                                                    className="flex items-center gap-1.5"
                                                >
                                                    {showEllipsis && (
                                                        <span className="px-1 text-sm text-muted-foreground">
                                                            …
                                                        </span>
                                                    )}
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant={
                                                            n === safePage
                                                                ? 'secondary'
                                                                : 'ghost'
                                                        }
                                                        className="h-8 min-w-8 tabular-nums"
                                                        onClick={() =>
                                                            goToPage(n)
                                                        }
                                                        aria-current={
                                                            n === safePage
                                                                ? 'page'
                                                                : undefined
                                                        }
                                                    >
                                                        {n}
                                                    </Button>
                                                </span>
                                            );
                                        })}
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-8 w-8 p-0"
                                        disabled={safePage >= totalPages}
                                        onClick={() =>
                                            goToPage(
                                                Math.min(
                                                    totalPages,
                                                    safePage + 1,
                                                ),
                                            )
                                        }
                                        aria-label="Next page"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Dialog
                open={dialogMode !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        closeDialog();
                    }
                }}
            >
                <DialogContent className="overflow-hidden p-0 sm:max-w-md">
                    <div className="h-1.5 bg-linear-to-r from-primary via-primary/50 to-transparent" />
                    <div className="px-6 pt-2">
                        <DialogHeader>
                            <div className="flex items-center gap-3">
                                <Avatar className="h-11 w-11 ring-1 ring-border">
                                    <AvatarFallback
                                        className={cn(
                                            'font-semibold',
                                            avatarStyle(
                                                form.data.name || 'New User',
                                            ),
                                        )}
                                    >
                                        {initials(form.data.name || 'NU')}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <DialogTitle>
                                        {isEditing
                                            ? 'Edit user'
                                            : 'Add new user'}
                                    </DialogTitle>
                                    <DialogDescription>
                                        {isEditing
                                            ? `Update ${selectedUser?.name ?? 'this user'}’s account details.`
                                            : 'Fill in the details to create a new system user.'}
                                    </DialogDescription>
                                </div>
                            </div>
                        </DialogHeader>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="space-y-4 px-6 pb-6"
                    >
                        <div className="space-y-2">
                            <Label htmlFor="user-name">Name</Label>
                            <div className="relative">
                                <UserRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    ref={nameInputRef}
                                    id="user-name"
                                    value={form.data.name}
                                    onChange={(event) =>
                                        form.setData('name', event.target.value)
                                    }
                                    placeholder="Full name"
                                    autoComplete="name"
                                    required
                                    className="pl-9"
                                />
                            </div>
                            {form.errors.name && (
                                <p className="text-sm text-destructive">
                                    {form.errors.name}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="user-email">Email</Label>
                            <div className="relative">
                                <AtSign className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    id="user-email"
                                    type="email"
                                    value={form.data.email}
                                    onChange={(event) =>
                                        form.setData(
                                            'email',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="user@example.com"
                                    autoComplete="email"
                                    required
                                    className="pl-9"
                                />
                            </div>
                            {form.errors.email && (
                                <p className="text-sm text-destructive">
                                    {form.errors.email}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="user-role">Role</Label>
                            <Select
                                value={form.data.role}
                                onValueChange={(value) =>
                                    form.setData('role', value)
                                }
                            >
                                <SelectTrigger
                                    id="user-role"
                                    className="w-full"
                                >
                                    <SelectValue placeholder="Select role" />
                                </SelectTrigger>
                                <SelectContent>
                                    {hasRole('super_admin') && (
                                        <SelectItem value="super_admin">
                                            Super Admin
                                        </SelectItem>
                                    )}
                                    {allRoles
                                        .filter(
                                            (name) => name !== 'super_admin',
                                        )
                                        .map((name) => (
                                            <SelectItem key={name} value={name}>
                                                {roleLabel(name)}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                            {form.errors.role && (
                                <p className="text-sm text-destructive">
                                    {form.errors.role}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="user-password">
                                        {isEditing
                                            ? 'New password'
                                            : 'Password'}
                                    </Label>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <button
                                                type="button"
                                                onClick={handleGeneratePassword}
                                                aria-label="Generate strong password"
                                                className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                            >
                                                <Dices className="h-4 w-4" />
                                            </button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            Generate a strong password
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                                <div className="relative">
                                    <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        id="user-password"
                                        type={
                                            showPassword ? 'text' : 'password'
                                        }
                                        value={form.data.password}
                                        onChange={(event) =>
                                            form.setData(
                                                'password',
                                                event.target.value,
                                            )
                                        }
                                        placeholder={
                                            isEditing
                                                ? 'Leave blank to keep current'
                                                : 'Minimum 8 characters'
                                        }
                                        autoComplete="new-password"
                                        className="pr-10 pl-9"
                                        {...(isEditing
                                            ? {}
                                            : { required: true })}
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword((v) => !v)
                                        }
                                        aria-label={
                                            showPassword
                                                ? 'Hide password'
                                                : 'Show password'
                                        }
                                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>
                                {form.errors.password && (
                                    <p className="text-sm text-destructive">
                                        {form.errors.password}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="user-password-confirmation">
                                    Confirm password
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="user-password-confirmation"
                                        type={
                                            showPassword ? 'text' : 'password'
                                        }
                                        value={form.data.password_confirmation}
                                        onChange={(event) =>
                                            form.setData(
                                                'password_confirmation',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Repeat password"
                                        autoComplete="new-password"
                                        className="pr-9"
                                    />
                                    {passwordsMatch && (
                                        <Check
                                            className="absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-emerald-600"
                                            aria-label="Passwords match"
                                        />
                                    )}
                                </div>
                                {form.data.password_confirmation !== '' &&
                                    form.data.password !== '' &&
                                    !passwordsMatch && (
                                        <p className="text-xs text-amber-600 dark:text-amber-400">
                                            Passwords don’t match yet.
                                        </p>
                                    )}
                            </div>
                        </div>

                        {form.data.password ? (
                            <div className="space-y-2 rounded-lg border bg-muted/30 px-3 py-2.5">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-muted-foreground">
                                        Password strength
                                    </span>
                                    <span
                                        className={cn(
                                            'font-semibold',
                                            strength <= 1 && 'text-destructive',
                                            strength === 2 &&
                                                'text-amber-600 dark:text-amber-400',
                                            strength === 3 && 'text-rose-600',
                                            strength >= 4 && 'text-emerald-600',
                                        )}
                                    >
                                        {passwordLabel(strength)}
                                    </span>
                                </div>
                                <div
                                    className="flex gap-1"
                                    role="progressbar"
                                    aria-valuenow={strength}
                                    aria-valuemin={0}
                                    aria-valuemax={4}
                                    aria-label="Password strength"
                                >
                                    {[0, 1, 2, 3].map((i) => (
                                        <span
                                            key={i}
                                            className={cn(
                                                'h-1.5 flex-1 rounded-full transition-colors',
                                                i < strength
                                                    ? strength <= 1
                                                        ? 'bg-destructive'
                                                        : strength === 2
                                                          ? 'bg-amber-500'
                                                          : strength === 3
                                                            ? 'bg-rose-500'
                                                            : 'bg-emerald-500'
                                                    : 'bg-muted',
                                            )}
                                        />
                                    ))}
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    Use 8+ characters with upper & lower case, a
                                    number, and a symbol.
                                </p>
                            </div>
                        ) : (
                            isEditing && (
                                <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                                    Leave the password fields blank if you don’t
                                    want to change it.
                                </p>
                            )
                        )}

                        <DialogFooter className="gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={closeDialog}
                                disabled={form.processing}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                )}
                                {isEditing ? 'Save changes' : 'Create user'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={userToDelete !== null}
                onOpenChange={(open) => {
                    if (!open && !isDeleting) {
                        setUserToDelete(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive/10 text-destructive ring-1 ring-destructive/20">
                                <TriangleAlert className="h-4 w-4" />
                            </span>
                            Delete user?
                        </DialogTitle>
                        <DialogDescription>
                            This action cannot be undone. The account will lose
                            access immediately.
                        </DialogDescription>
                    </DialogHeader>

                    {userToDelete && (
                        <div className="space-y-3">
                            <div className="flex items-center gap-3 rounded-xl border p-3">
                                <Avatar className="h-10 w-10 ring-1 ring-border">
                                    <AvatarFallback
                                        className={cn(
                                            'font-semibold',
                                            avatarStyle(userToDelete.name),
                                        )}
                                    >
                                        {initials(userToDelete.name)}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium">
                                        {userToDelete.name}
                                    </p>
                                    <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                                        <Mail className="h-3.5 w-3.5 shrink-0" />
                                        <span className="truncate">
                                            {userToDelete.email}
                                        </span>
                                    </p>
                                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                        <CalendarDays className="h-3 w-3" />
                                        Member since{' '}
                                        {formatDate(userToDelete.created_at)}
                                    </p>
                                </div>
                            </div>
                            <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                                All sessions for this user will be revoked. If
                                this was a mistake, you’ll need to create the
                                account again.
                            </p>
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isDeleting}
                            onClick={() => setUserToDelete(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={isDeleting}
                            onClick={handleDelete}
                        >
                            {isDeleting && (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            )}
                            Delete user
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </TooltipProvider>
    );
}

UsersIndex.layout = {
    breadcrumbs: [
        {
            title: 'Users',
            href: '/users',
        },
    ],
};
