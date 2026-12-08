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
    Trash2,
    Users,
    X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    destroy,
    store,
    update,
} from '@/actions/App/Http/Controllers/RoleManagementController';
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
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useAuthz } from '@/hooks/use-authz';

type ManagedRole = {
    id: number;
    name: string;
    guard_name: string;
    permissions: string[];
    users_count: number;
    is_system: boolean;
    created_at?: string | null;
};

function moduleOf(name: string): string {
    const parts = name.split('.');

    if (parts.length < 2 || parts[0] === '') {
        return 'General';
    }

    return parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
}

export default function RolesIndex({
    roles,
    allPermissions,
}: {
    roles: ManagedRole[];
    allPermissions: string[];
}) {
    const { can } = useAuthz();
    const canCreate = can('roles.create');
    const canUpdate = can('roles.update');
    const canDelete = can('roles.delete');

    const [query, setQuery] = useState('');
    const [page, setPage] = useState(1);
    const [dialogMode, setDialogMode] = useState<'create' | 'edit' | null>(
        null,
    );
    const [selectedRole, setSelectedRole] = useState<ManagedRole | null>(null);
    const [roleToDelete, setRoleToDelete] = useState<ManagedRole | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const searchRef = useRef<HTMLInputElement>(null);

    const form = useForm({
        name: '',
        permissions: [] as string[],
    });

    const groupedPermissions = useMemo(() => {
        const groups = new Map<string, string[]>();

        for (const name of [...allPermissions].sort()) {
            const module = moduleOf(name);

            if (!groups.has(module)) {
                groups.set(module, []);
            }

            groups.get(module)?.push(name);
        }

        return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
    }, [allPermissions]);

    const filteredRoles = useMemo(() => {
        const needle = query.trim().toLowerCase();

        if (!needle) {
            return roles;
        }

        return roles.filter(
            (role) =>
                role.name.toLowerCase().includes(needle) ||
                role.permissions.some((permission) =>
                    permission.toLowerCase().includes(needle),
                ),
        );
    }, [query, roles]);

    const totalPermissions = allPermissions.length;
    const assignedUsers = roles.reduce(
        (total, role) => total + role.users_count,
        0,
    );
    const hasActiveFilters = query.trim() !== '';
    const PAGE_SIZE = 10;
    const totalPages = Math.max(1, Math.ceil(filteredRoles.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const pagedRoles = filteredRoles.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE,
    );
    const showingFrom =
        filteredRoles.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
    const showingTo = Math.min(safePage * PAGE_SIZE, filteredRoles.length);

    const togglePermission = (name: string, checked: boolean) => {
        form.setData(
            'permissions',
            checked
                ? [...form.data.permissions, name]
                : form.data.permissions.filter((item) => item !== name),
        );
    };

    const openCreate = () => {
        form.reset();
        form.clearErrors();
        form.setData({ name: '', permissions: [] });
        setSelectedRole(null);
        setDialogMode('create');
    };

    const openEdit = (role: ManagedRole) => {
        form.reset();
        form.clearErrors();
        form.setData({ name: role.name, permissions: role.permissions });
        setSelectedRole(role);
        setDialogMode('edit');
    };

    const closeDialog = () => {
        setDialogMode(null);
        setSelectedRole(null);
        form.reset();
        form.clearErrors();
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (dialogMode === 'edit' && selectedRole) {
            form.put(update.url(selectedRole.id), {
                preserveScroll: true,
                onSuccess: () => {
                    closeDialog();
                    toast.success('Role saved');
                },
                onError: () =>
                    toast.error('Could not save role. Review the form.'),
            });

            return;
        }

        form.post(store.url(), {
            preserveScroll: true,
            onSuccess: () => {
                closeDialog();
                toast.success('Role created');
            },
            onError: () =>
                toast.error('Could not create role. Review the form.'),
        });
    };

    const handleDelete = () => {
        if (!roleToDelete) {
            return;
        }

        setIsDeleting(true);
        router.delete(destroy.url(roleToDelete.id), {
            preserveScroll: true,
            onSuccess: () => toast.success('Role deleted'),
            onError: () => toast.error('Could not delete role'),
            onFinish: () => {
                setIsDeleting(false);
                setRoleToDelete(null);
            },
        });
    };

    const deleteDisabledReason = (role: ManagedRole): string | null => {
        if (role.is_system) {
            return 'System roles cannot be deleted';
        }

        if (role.users_count > 0) {
            return 'Reassign its users first';
        }

        return null;
    };

    const isEditing = dialogMode === 'edit';

    return (
        <TooltipProvider delayDuration={150}>
            <Head title="Role management" />

            <div className="page-shell space-y-6 p-4 md:p-6">
                <CrudHero
                    title="Role management"
                    description="Define roles and decide exactly what each one is allowed to do."
                    icon={ShieldCheck}
                    action={
                        canCreate ? (
                            <Button onClick={openCreate}>
                                <Plus className="h-4 w-4" />
                                Add role
                            </Button>
                        ) : undefined
                    }
                />

                {/* Stats */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Card className="animate-fade-up relative gap-2 overflow-hidden py-5 shadow-xs before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-primary">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total roles
                            </CardTitle>
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                                <ShieldCheck className="h-4 w-4" />
                            </span>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold tracking-tight tabular-nums">
                                {roles.length}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {filteredRoles.length} shown
                                {query.trim() ? ' for current search' : ''}
                            </p>
                        </CardContent>
                    </Card>

                    <Card
                        className="animate-fade-up relative gap-2 overflow-hidden py-5 shadow-xs before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-primary"
                        style={{ animationDelay: '80ms' }}
                    >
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
                                {totalPermissions}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Assignable across all roles
                            </p>
                        </CardContent>
                    </Card>

                    <Card
                        className="animate-fade-up relative gap-2 overflow-hidden py-5 shadow-xs before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-primary sm:col-span-2 lg:col-span-1"
                        style={{ animationDelay: '160ms' }}
                    >
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Role assignments
                            </CardTitle>
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                                <Users className="h-4 w-4" />
                            </span>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold tracking-tight tabular-nums">
                                {assignedUsers}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Users currently holding a role
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Roles card */}
                <Card className="overflow-hidden">
                    <CardHeader className="gap-4 border-b bg-linear-to-r from-muted/60 to-card">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <CardTitle>Roles</CardTitle>
                                <CardDescription>
                                    View, search, edit, or remove access roles.
                                </CardDescription>
                            </div>
                            <Badge
                                variant="secondary"
                                className="w-fit tabular-nums"
                                aria-live="polite"
                            >
                                {filteredRoles.length}{' '}
                                {filteredRoles.length === 1
                                    ? 'result'
                                    : 'results'}
                            </Badge>
                        </div>

                        <div className="relative max-w-xl">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                ref={searchRef}
                                value={query}
                                onChange={(event) =>
                                    setQuery(event.target.value)
                                }
                                onKeyDown={(event) => {
                                    if (event.key === 'Escape') {
                                        setQuery('');
                                    }
                                }}
                                placeholder="Search by role or permission…"
                                className="bg-background pr-9 pl-9"
                                aria-label="Search roles"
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

                        {hasActiveFilters && (
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                                <span className="text-xs font-medium text-muted-foreground uppercase">
                                    Active filters:
                                </span>
                                <Badge
                                    variant="secondary"
                                    className="gap-1 pr-1 font-normal"
                                >
                                    <span className="max-w-[200px] truncate">
                                        “{query.trim()}”
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setQuery('')}
                                        aria-label="Clear search filter"
                                        className="rounded p-0.5 hover:bg-muted-foreground/20"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </Badge>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 gap-1 text-xs"
                                    onClick={() => setQuery('')}
                                >
                                    <RotateCcw className="h-3 w-3" />
                                    Reset all
                                </Button>
                            </div>
                        )}
                    </CardHeader>

                    <CardContent className="space-y-4 pt-6">
                        {filteredRoles.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/20 px-6 py-14 text-center">
                                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
                                    <ShieldCheck className="h-6 w-6" />
                                </span>
                                <div>
                                    <p className="text-base font-semibold">
                                        {roles.length === 0
                                            ? 'No roles yet'
                                            : 'No roles match your filters'}
                                    </p>
                                    <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                                        {roles.length === 0
                                            ? 'Add your first role to start organizing access.'
                                            : `No results for “${query.trim()}”. Try a different search term or reset your filters.`}
                                    </p>
                                </div>
                                {roles.length === 0 && canCreate ? (
                                    <Button
                                        onClick={openCreate}
                                        className="mt-1"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Add your first role
                                    </Button>
                                ) : (
                                    roles.length > 0 && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="mt-1"
                                            onClick={() => {
                                                setQuery('');
                                                setPage(1);
                                            }}
                                        >
                                            <RotateCcw className="h-3 w-3" />
                                            Reset filters
                                        </Button>
                                    )
                                )}
                            </div>
                        ) : (
                            <div
                                role="region"
                                aria-label="Roles table"
                                tabIndex={0}
                                className="table-scroll overflow-x-auto rounded-xl border"
                            >
                                <table className="w-full min-w-[720px] text-left text-sm">
                                    <thead className="sticky top-0 z-10">
                                        <tr className="border-b bg-muted text-xs text-muted-foreground uppercase">
                                            <th className="px-4 py-3 font-medium">
                                                Role
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Permissions
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Users
                                            </th>
                                            <th className="px-4 py-3 text-right font-medium">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {pagedRoles.map((role) => {
                                            const reason =
                                                deleteDisabledReason(role);
                                            const visiblePermissions =
                                                role.permissions.slice(0, 3);
                                            const hiddenCount =
                                                role.permissions.length -
                                                visiblePermissions.length;

                                            return (
                                                <tr
                                                    key={role.id}
                                                    className="group transition-colors hover:bg-muted/40"
                                                >
                                                    <td className="px-4 py-3">
                                                        <p className="flex items-center gap-2 font-medium">
                                                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                                                                <ShieldCheck className="h-4 w-4" />
                                                            </span>
                                                            <span>
                                                                {role.name}
                                                            </span>
                                                            {role.is_system && (
                                                                <Badge
                                                                    variant="secondary"
                                                                    className="text-[11px]"
                                                                >
                                                                    System
                                                                </Badge>
                                                            )}
                                                        </p>
                                                        <p className="mt-1 pl-10 text-xs text-muted-foreground">
                                                            Guard:{' '}
                                                            {role.guard_name}
                                                        </p>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {role.permissions
                                                            .length === 0 ? (
                                                            <span className="text-xs text-muted-foreground">
                                                                No permissions
                                                            </span>
                                                        ) : (
                                                            <div className="flex max-w-[420px] flex-wrap gap-1.5">
                                                                {visiblePermissions.map(
                                                                    (name) => (
                                                                        <Badge
                                                                            key={
                                                                                name
                                                                            }
                                                                            variant="outline"
                                                                            className="gap-1 border-primary/20 bg-primary/5 font-normal text-primary"
                                                                        >
                                                                            <KeyRound className="h-3 w-3" />
                                                                            {
                                                                                name
                                                                            }
                                                                        </Badge>
                                                                    ),
                                                                )}
                                                                {hiddenCount >
                                                                    0 && (
                                                                    <Badge variant="secondary">
                                                                        +
                                                                        {
                                                                            hiddenCount
                                                                        }{' '}
                                                                        more
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <Badge
                                                            variant="secondary"
                                                            className="gap-1 tabular-nums"
                                                        >
                                                            <Users className="h-3 w-3" />
                                                            {role.users_count}
                                                        </Badge>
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
                                                                                    role,
                                                                                )
                                                                            }
                                                                            aria-label={`Edit ${role.name}`}
                                                                        >
                                                                            <Pencil className="h-4 w-4" />
                                                                        </Button>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>
                                                                        Edit
                                                                        role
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
                                                                        aria-label={`Actions for ${role.name}`}
                                                                    >
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    <DropdownMenuItem
                                                                        onSelect={() =>
                                                                            openEdit(
                                                                                role,
                                                                            )
                                                                        }
                                                                        disabled={
                                                                            !canUpdate
                                                                        }
                                                                    >
                                                                        <Pencil className="h-4 w-4" />
                                                                        Edit
                                                                        role
                                                                    </DropdownMenuItem>
                                                                    {canDelete && (
                                                                        <>
                                                                            <DropdownMenuSeparator />
                                                                            <DropdownMenuItem
                                                                                variant="destructive"
                                                                                disabled={
                                                                                    reason !==
                                                                                    null
                                                                                }
                                                                                title={
                                                                                    reason ??
                                                                                    `Delete ${role.name}`
                                                                                }
                                                                                onSelect={() =>
                                                                                    setRoleToDelete(
                                                                                        role,
                                                                                    )
                                                                                }
                                                                            >
                                                                                <Trash2 className="h-4 w-4" />
                                                                                {reason ??
                                                                                    'Delete role'}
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
                        )}

                        {filteredRoles.length > 0 && (
                            <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                                <p
                                    className="text-sm text-muted-foreground tabular-nums"
                                    aria-live="polite"
                                >
                                    Showing {showingFrom}–{showingTo} of{' '}
                                    {filteredRoles.length}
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
                                        onClick={() => setPage(safePage - 1)}
                                        aria-label="Previous page"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <span
                                        className="px-2 text-sm text-muted-foreground tabular-nums"
                                        aria-live="polite"
                                    >
                                        Page {safePage} of {totalPages}
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-8 w-8 p-0"
                                        disabled={safePage >= totalPages}
                                        onClick={() => setPage(safePage + 1)}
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
                                ? `Edit ${selectedRole?.name}`
                                : 'Add role'}
                        </DialogTitle>
                        <DialogDescription>
                            {isEditing
                                ? 'Rename the role (custom roles only) and choose exactly which permissions it grants.'
                                : 'Name the role, then choose exactly which permissions it grants.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2">
                            <Label htmlFor="role-name">Role name</Label>
                            <Input
                                id="role-name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="event_technical"
                                autoComplete="off"
                                required
                                disabled={isEditing && selectedRole?.is_system}
                            />
                            {isEditing && selectedRole?.is_system ? (
                                <p className="text-xs text-muted-foreground">
                                    System roles cannot be renamed.
                                </p>
                            ) : (
                                <p className="text-xs text-muted-foreground">
                                    Lowercase letters, numbers, dashes, or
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
                                    Permissions ({form.data.permissions.length}{' '}
                                    selected)
                                </Label>
                                <div className="flex gap-1">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 text-xs"
                                        onClick={() =>
                                            form.setData(
                                                'permissions',
                                                allPermissions,
                                            )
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
                                            form.setData('permissions', [])
                                        }
                                    >
                                        Clear
                                    </Button>
                                </div>
                            </div>
                            <div className="max-h-[320px] space-y-4 overflow-y-auto rounded-xl border bg-muted/20 p-4">
                                {groupedPermissions.map(([module, names]) => (
                                    <fieldset key={module}>
                                        <legend className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                            {module}
                                        </legend>
                                        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                                            {names.map((name) => {
                                                const checked =
                                                    form.data.permissions.includes(
                                                        name,
                                                    );

                                                return (
                                                    <label
                                                        key={name}
                                                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-transparent bg-background px-3 py-2 text-sm transition-colors hover:border-border"
                                                    >
                                                        <Checkbox
                                                            checked={checked}
                                                            onCheckedChange={(
                                                                value,
                                                            ) =>
                                                                togglePermission(
                                                                    name,
                                                                    value ===
                                                                        true,
                                                                )
                                                            }
                                                        />
                                                        <span className="flex min-w-0 items-center gap-1.5">
                                                            {checked ? (
                                                                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                                            ) : (
                                                                <KeyRound className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                            )}
                                                            <span className="truncate font-mono text-[13px]">
                                                                {name}
                                                            </span>
                                                        </span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </fieldset>
                                ))}
                            </div>
                            {form.errors.permissions && (
                                <InputError message={form.errors.permissions} />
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
                                    'Create role'
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete dialog */}
            <Dialog
                open={roleToDelete !== null}
                onOpenChange={(open) => {
                    if (!open && !isDeleting) {
                        setRoleToDelete(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete role?</DialogTitle>
                        <DialogDescription>
                            “{roleToDelete?.name}” will be removed permanently.
                            This cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setRoleToDelete(null)}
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
                                'Delete role'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </TooltipProvider>
    );
}
