import { Head, router, useForm } from '@inertiajs/react';
import {
    Check,
    ChevronLeft,
    ChevronRight,
    KeyRound,
    Loader2,
    MoreHorizontal,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    ShieldCheck,
    Tags,
    Trash2,
    X,
} from 'lucide-react';
import { useId, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    destroy,
    store,
    update,
} from '@/actions/App/Http/Controllers/PermissionManagementController';
import { CrudHero } from '@/components/crud-hero';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { useAuthz } from '@/hooks/use-authz';
import { cn } from '@/lib/utils';

type ManagedPermission = {
    id: number;
    name: string;
    guard_name: string;
    module: string;
    roles: string[];
    is_core: boolean;
};

const PAGE_SIZE = 10;

export default function PermissionsIndex({
    permissions,
    allRoles,
}: {
    permissions: ManagedPermission[];
    allRoles: string[];
}) {
    const { can } = useAuthz();
    const canCreate = can('permissions.create');
    const canUpdate = can('permissions.update');
    const canDelete = can('permissions.delete');

    const [query, setQuery] = useState('');
    const [guard, setGuard] = useState('all');
    const [module, setModule] = useState('all');
    const [page, setPage] = useState(1);
    const [dialogMode, setDialogMode] = useState<'create' | 'edit' | null>(
        null,
    );
    const [selectedPermission, setSelectedPermission] =
        useState<ManagedPermission | null>(null);
    const [permissionToDelete, setPermissionToDelete] =
        useState<ManagedPermission | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const searchRef = useRef<HTMLInputElement>(null);
    const searchId = useId();
    const guardId = useId();
    const moduleId = useId();

    const form = useForm({
        name: '',
        roles: [] as string[],
    });

    const guards = useMemo(
        () => [...new Set(permissions.map((item) => item.guard_name))].sort(),
        [permissions],
    );
    const modules = useMemo(
        () => [...new Set(permissions.map((item) => item.module))].sort(),
        [permissions],
    );

    const filteredPermissions = useMemo(() => {
        const needle = query.trim().toLowerCase();

        return permissions.filter((item) => {
            if (guard !== 'all' && item.guard_name !== guard) {
                return false;
            }

            if (module !== 'all' && item.module !== module) {
                return false;
            }

            if (!needle) {
                return true;
            }

            return (
                item.name.toLowerCase().includes(needle) ||
                item.roles.some((role) => role.toLowerCase().includes(needle))
            );
        });
    }, [query, guard, module, permissions]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredPermissions.length / PAGE_SIZE),
    );
    const safePage = Math.min(page, totalPages);
    const pagedPermissions = filteredPermissions.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE,
    );
    const showingFrom =
        filteredPermissions.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
    const showingTo = Math.min(
        safePage * PAGE_SIZE,
        filteredPermissions.length,
    );
    const hasActiveFilters =
        query.trim() !== '' || guard !== 'all' || module !== 'all';

    const resetFilters = () => {
        setQuery('');
        setGuard('all');
        setModule('all');
        setPage(1);
    };

    const toggleRole = (name: string, checked: boolean) => {
        form.setData(
            'roles',
            checked
                ? [...form.data.roles, name]
                : form.data.roles.filter((item) => item !== name),
        );
    };

    const openCreate = () => {
        form.reset();
        form.clearErrors();
        form.setData({ name: '', roles: [] });
        setSelectedPermission(null);
        setDialogMode('create');
    };

    const openEdit = (permission: ManagedPermission) => {
        form.reset();
        form.clearErrors();
        form.setData({ name: permission.name, roles: permission.roles });
        setSelectedPermission(permission);
        setDialogMode('edit');
    };

    const closeDialog = () => {
        setDialogMode(null);
        setSelectedPermission(null);
        form.reset();
        form.clearErrors();
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (dialogMode === 'edit' && selectedPermission) {
            form.put(update.url(selectedPermission.id), {
                preserveScroll: true,
                onSuccess: () => {
                    closeDialog();
                    toast.success('Permission saved');
                },
                onError: () =>
                    toast.error('Could not save permission. Review the form.'),
            });

            return;
        }

        form.post(store.url(), {
            preserveScroll: true,
            onSuccess: () => {
                closeDialog();
                toast.success('Permission created');
            },
            onError: () =>
                toast.error('Could not create permission. Review the form.'),
        });
    };

    const handleDelete = () => {
        if (!permissionToDelete) {
            return;
        }

        setIsDeleting(true);
        router.delete(destroy.url(permissionToDelete.id), {
            preserveScroll: true,
            onSuccess: () => toast.success('Permission deleted'),
            onError: () => toast.error('Could not delete permission'),
            onFinish: () => {
                setIsDeleting(false);
                setPermissionToDelete(null);
            },
        });
    };

    const isEditing = dialogMode === 'edit';

    return (
        <TooltipProvider delayDuration={150}>
            <Head title="Permission management" />

            <div className="page-shell space-y-6 p-4 md:p-6">
                <CrudHero
                    title="Permission management"
                    description="Browse every permission, see which roles hold it, and manage access in one place."
                    icon={KeyRound}
                    action={
                        canCreate ? (
                            <Button onClick={openCreate}>
                                <Plus className="h-4 w-4" />
                                Add permission
                            </Button>
                        ) : undefined
                    }
                />

                {/* Stats */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Card className="animate-fade-up relative gap-2 overflow-hidden py-5 shadow-xs before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-primary">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total permissions
                            </CardTitle>
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                                <KeyRound className="h-4 w-4" />
                            </span>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold tracking-tight tabular-nums">
                                {permissions.length}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {filteredPermissions.length} shown
                                {hasActiveFilters ? ' for current filters' : ''}
                            </p>
                        </CardContent>
                    </Card>

                    <Card
                        className="animate-fade-up relative gap-2 overflow-hidden py-5 shadow-xs before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-primary"
                        style={{ animationDelay: '80ms' }}
                    >
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Active guards
                            </CardTitle>
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                                <ShieldCheck className="h-4 w-4" />
                            </span>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold tracking-tight tabular-nums">
                                {guards.length}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {guards.join(', ') || '—'}
                            </p>
                        </CardContent>
                    </Card>

                    <Card
                        className="animate-fade-up relative gap-2 overflow-hidden py-5 shadow-xs before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-primary sm:col-span-2 lg:col-span-1"
                        style={{ animationDelay: '160ms' }}
                    >
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Categories
                            </CardTitle>
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                                <Tags className="h-4 w-4" />
                            </span>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold tracking-tight tabular-nums">
                                {modules.length}
                            </p>
                            <p className="mt-1 truncate text-sm text-muted-foreground">
                                {modules.join(', ') || '—'}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Permissions card */}
                <Card className="overflow-hidden">
                    <CardHeader className="gap-4 border-b bg-linear-to-r from-muted/60 to-card">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <CardTitle>Permissions</CardTitle>
                                <CardDescription>
                                    Search, filter, and manage every permission.
                                </CardDescription>
                            </div>
                            <Badge
                                variant="secondary"
                                className="w-fit tabular-nums"
                                aria-live="polite"
                            >
                                {filteredPermissions.length}{' '}
                                {filteredPermissions.length === 1
                                    ? 'result'
                                    : 'results'}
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
                                        setPage(1);
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Escape') {
                                            setQuery('');
                                        }
                                    }}
                                    placeholder="Search permissions by name or role…"
                                    className="bg-background pr-9 pl-9"
                                    aria-label="Search permissions"
                                    autoComplete="off"
                                />
                                {query && (
                                    <button
                                        type="button"
                                        onClick={() => setQuery('')}
                                        aria-label="Clear search"
                                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <Label htmlFor={moduleId} className="sr-only">
                                    Filter by category
                                </Label>
                                <Select
                                    value={module}
                                    onValueChange={(value) => {
                                        setModule(value);
                                        setPage(1);
                                    }}
                                >
                                    <SelectTrigger
                                        id={moduleId}
                                        className="w-[170px] bg-background"
                                        aria-label="Filter by category"
                                    >
                                        <SelectValue placeholder="Category" />
                                    </SelectTrigger>
                                    <SelectContent align="end">
                                        <SelectItem value="all">
                                            All categories
                                        </SelectItem>
                                        {modules.map((name) => (
                                            <SelectItem key={name} value={name}>
                                                {name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <Label htmlFor={guardId} className="sr-only">
                                    Filter by guard
                                </Label>
                                <Select
                                    value={guard}
                                    onValueChange={(value) => {
                                        setGuard(value);
                                        setPage(1);
                                    }}
                                >
                                    <SelectTrigger
                                        id={guardId}
                                        className="w-[150px] bg-background"
                                        aria-label="Filter by guard"
                                    >
                                        <SelectValue placeholder="Guard" />
                                    </SelectTrigger>
                                    <SelectContent align="end">
                                        <SelectItem value="all">
                                            All guards
                                        </SelectItem>
                                        {guards.map((name) => (
                                            <SelectItem key={name} value={name}>
                                                {name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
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
                                        <span className="max-w-[200px] truncate">
                                            “{query.trim()}”
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setQuery('');
                                                setPage(1);
                                            }}
                                            aria-label="Clear search filter"
                                            className="rounded p-0.5 hover:bg-muted-foreground/20"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                )}
                                {module !== 'all' && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1 pr-1 font-normal"
                                    >
                                        {module}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setModule('all');
                                                setPage(1);
                                            }}
                                            aria-label="Clear category filter"
                                            className="rounded p-0.5 hover:bg-muted-foreground/20"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                )}
                                {guard !== 'all' && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1 pr-1 font-normal"
                                    >
                                        {guard}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setGuard('all');
                                                setPage(1);
                                            }}
                                            aria-label="Clear guard filter"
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
                        {filteredPermissions.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/20 px-6 py-14 text-center">
                                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
                                    <KeyRound className="h-6 w-6" />
                                </span>
                                <div>
                                    <p className="text-base font-semibold">
                                        {permissions.length === 0
                                            ? 'No permissions yet'
                                            : 'No permissions match your filters'}
                                    </p>
                                    <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                                        {permissions.length === 0
                                            ? 'Add your first permission to start controlling access.'
                                            : 'Try a different search term or reset your filters.'}
                                    </p>
                                </div>
                                {permissions.length === 0 && canCreate ? (
                                    <Button
                                        onClick={openCreate}
                                        className="mt-1"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Add your first permission
                                    </Button>
                                ) : (
                                    permissions.length > 0 && (
                                        <Button
                                            variant="outline"
                                            onClick={resetFilters}
                                            className="mt-1"
                                        >
                                            <RotateCcw className="h-4 w-4" />
                                            Reset filters
                                        </Button>
                                    )
                                )}
                            </div>
                        ) : (
                            <>
                                <div
                                    role="region"
                                    aria-label="Permissions table"
                                    tabIndex={0}
                                    className="table-scroll overflow-x-auto rounded-xl border"
                                >
                                    <table className="w-full min-w-[760px] text-left text-sm">
                                        <thead className="sticky top-0 z-10">
                                            <tr className="border-b bg-muted text-xs text-muted-foreground uppercase">
                                                <th className="px-4 py-3 font-medium">
                                                    Permission
                                                </th>
                                                <th className="px-4 py-3 font-medium">
                                                    Module
                                                </th>
                                                <th className="px-4 py-3 font-medium">
                                                    Roles
                                                </th>
                                                <th className="px-4 py-3 text-right font-medium">
                                                    Actions
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {pagedPermissions.map((item) => (
                                                <tr
                                                    key={item.id}
                                                    className="group transition-colors hover:bg-muted/40"
                                                >
                                                    <td className="px-4 py-3">
                                                        <p className="flex items-center gap-2 font-medium">
                                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                                                                <KeyRound className="h-4 w-4" />
                                                            </span>
                                                            <span className="font-mono text-[13px]">
                                                                {item.name}
                                                            </span>
                                                            {item.is_core && (
                                                                <Badge
                                                                    variant="secondary"
                                                                    className="text-[11px]"
                                                                >
                                                                    Core
                                                                </Badge>
                                                            )}
                                                        </p>
                                                        <p className="mt-1 pl-10 text-xs text-muted-foreground">
                                                            Guard:{' '}
                                                            {item.guard_name}
                                                        </p>
                                                    </td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <Badge variant="outline">
                                                            {item.module}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {item.roles.length ===
                                                        0 ? (
                                                            <span className="text-xs text-muted-foreground">
                                                                Unassigned
                                                            </span>
                                                        ) : (
                                                            <div className="flex max-w-[360px] flex-wrap gap-1.5">
                                                                {item.roles.map(
                                                                    (role) => (
                                                                        <Badge
                                                                            key={
                                                                                role
                                                                            }
                                                                            variant={
                                                                                role ===
                                                                                'super_admin'
                                                                                    ? 'default'
                                                                                    : role ===
                                                                                        'admin'
                                                                                      ? 'secondary'
                                                                                      : 'outline'
                                                                            }
                                                                            className="font-normal"
                                                                        >
                                                                            {
                                                                                role
                                                                            }
                                                                        </Badge>
                                                                    ),
                                                                )}
                                                            </div>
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
                                                                                    item,
                                                                                )
                                                                            }
                                                                            aria-label={`Edit ${item.name}`}
                                                                        >
                                                                            <Pencil className="h-4 w-4" />
                                                                        </Button>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>
                                                                        Edit
                                                                        permission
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
                                                                        aria-label={`Actions for ${item.name}`}
                                                                    >
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    <DropdownMenuItem
                                                                        onSelect={() =>
                                                                            openEdit(
                                                                                item,
                                                                            )
                                                                        }
                                                                        disabled={
                                                                            !canUpdate
                                                                        }
                                                                    >
                                                                        <Pencil className="h-4 w-4" />
                                                                        Edit
                                                                        permission
                                                                    </DropdownMenuItem>
                                                                    {canDelete && (
                                                                        <>
                                                                            <DropdownMenuSeparator />
                                                                            <DropdownMenuItem
                                                                                variant="destructive"
                                                                                disabled={
                                                                                    item.is_core
                                                                                }
                                                                                title={
                                                                                    item.is_core
                                                                                        ? 'Core permissions cannot be deleted'
                                                                                        : `Delete ${item.name}`
                                                                                }
                                                                                onSelect={() =>
                                                                                    setPermissionToDelete(
                                                                                        item,
                                                                                    )
                                                                                }
                                                                            >
                                                                                <Trash2 className="h-4 w-4" />
                                                                                {item.is_core
                                                                                    ? 'Protected core permission'
                                                                                    : 'Delete permission'}
                                                                            </DropdownMenuItem>
                                                                        </>
                                                                    )}
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                                    <p
                                        className="text-sm text-muted-foreground tabular-nums"
                                        aria-live="polite"
                                    >
                                        Showing {showingFrom}–{showingTo} of{' '}
                                        {filteredPermissions.length}
                                    </p>
                                    <div
                                        className="flex items-center gap-1"
                                        role="group"
                                        aria-label="Pagination"
                                    >
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-8 w-8 p-0"
                                            disabled={safePage <= 1}
                                            onClick={() =>
                                                setPage(safePage - 1)
                                            }
                                            aria-label="Previous page"
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </Button>
                                        {Array.from(
                                            { length: totalPages },
                                            (_, index) => index + 1,
                                        ).map((pageNumber) => (
                                            <Button
                                                key={pageNumber}
                                                type="button"
                                                variant={
                                                    pageNumber === safePage
                                                        ? 'default'
                                                        : 'ghost'
                                                }
                                                size="sm"
                                                className={cn(
                                                    'h-8 w-8 p-0 tabular-nums',
                                                    pageNumber !== safePage &&
                                                        'text-muted-foreground',
                                                )}
                                                onClick={() =>
                                                    setPage(pageNumber)
                                                }
                                                aria-label={`Page ${pageNumber}`}
                                                aria-current={
                                                    pageNumber === safePage
                                                        ? 'page'
                                                        : undefined
                                                }
                                            >
                                                {pageNumber}
                                            </Button>
                                        ))}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-8 w-8 p-0"
                                            disabled={safePage >= totalPages}
                                            onClick={() =>
                                                setPage(safePage + 1)
                                            }
                                            aria-label="Next page"
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Create / Edit dialog */}
            <Dialog
                open={dialogMode !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        closeDialog();
                    }
                }}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            {isEditing
                                ? `Edit ${selectedPermission?.name}`
                                : 'Add permission'}
                        </DialogTitle>
                        <DialogDescription>
                            {isEditing
                                ? 'Rename the permission (custom permissions only) and choose which roles hold it.'
                                : 'Name the permission, then choose which roles hold it.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2">
                            <Label htmlFor="permission-name">
                                Permission name
                            </Label>
                            <Input
                                id="permission-name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="events.create"
                                autoComplete="off"
                                required
                                disabled={
                                    isEditing && selectedPermission?.is_core
                                }
                                className="font-mono text-[13px]"
                            />
                            {isEditing && selectedPermission?.is_core ? (
                                <p className="text-xs text-muted-foreground">
                                    Core permissions cannot be renamed.
                                </p>
                            ) : (
                                <p className="text-xs text-muted-foreground">
                                    Lowercase letters, numbers, dots, dashes, or
                                    underscores.
                                </p>
                            )}
                            {form.errors.name && (
                                <InputError message={form.errors.name} />
                            )}
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <Label>
                                    Roles ({form.data.roles.length} selected)
                                </Label>
                                <div className="flex gap-1">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 text-xs"
                                        onClick={() =>
                                            form.setData('roles', allRoles)
                                        }
                                    >
                                        Select all
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 text-xs"
                                        onClick={() =>
                                            form.setData('roles', [])
                                        }
                                    >
                                        Clear
                                    </Button>
                                </div>
                            </div>
                            <div className="grid max-h-[280px] gap-1.5 overflow-y-auto rounded-xl border bg-muted/20 p-4 sm:grid-cols-2">
                                {allRoles.map((name) => {
                                    const checked =
                                        form.data.roles.includes(name);

                                    return (
                                        <label
                                            key={name}
                                            className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-transparent bg-background px-3 py-2 text-sm transition-colors hover:border-border"
                                        >
                                            <Checkbox
                                                checked={checked}
                                                onCheckedChange={(value) =>
                                                    toggleRole(
                                                        name,
                                                        value === true,
                                                    )
                                                }
                                            />
                                            <span className="flex min-w-0 items-center gap-1.5">
                                                {checked ? (
                                                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                                ) : (
                                                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                )}
                                                <span className="truncate">
                                                    {name}
                                                </span>
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                            {form.errors.roles && (
                                <InputError message={form.errors.roles} />
                            )}
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={closeDialog}
                                disabled={form.processing}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing ? (
                                    <span className="inline-flex items-center gap-2">
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Saving…
                                    </span>
                                ) : isEditing ? (
                                    'Save changes'
                                ) : (
                                    'Create permission'
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete dialog */}
            <Dialog
                open={permissionToDelete !== null}
                onOpenChange={(open) => {
                    if (!open && !isDeleting) {
                        setPermissionToDelete(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete permission?</DialogTitle>
                        <DialogDescription>
                            “{permissionToDelete?.name}” will be removed from
                            all roles permanently. This cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPermissionToDelete(null)}
                            disabled={isDeleting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={isDeleting}
                            onClick={handleDelete}
                        >
                            {isDeleting ? (
                                <span className="inline-flex items-center gap-2">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Deleting…
                                </span>
                            ) : (
                                'Delete permission'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </TooltipProvider>
    );
}
