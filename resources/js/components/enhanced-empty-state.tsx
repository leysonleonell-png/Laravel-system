import { Link } from '@inertiajs/react';
import {
    Users,
    UserPlus,
    Search,
    Filter,
    RotateCcw,
    ShieldCheck,
    Megaphone,
    BellRing,
    ClipboardList,
    FolderOpen,
    Database,
} from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface EmptyStateConfig {
    /** Icon to display */
    icon?: React.ReactNode;
    /** Main title */
    title: string;
    /** Descriptive message */
    description?: string;
    /** Primary action button */
    primaryAction?: {
        label: string;
        onClick?: () => void;
        href?: string;
        icon?: React.ReactNode;
        variant?: 'default' | 'outline' | 'secondary';
    };
    /** Secondary action button */
    secondaryAction?: {
        label: string;
        onClick?: () => void;
        href?: string;
        icon?: React.ReactNode;
    };
    /** Additional helpful links */
    helpfulLinks?: Array<{
        label: string;
        href: string;
        description?: string;
        icon?: React.ReactNode;
    }>;
    /** Illustration type for common scenarios */
    illustration?:
        | 'users'
        | 'search'
        | 'filter'
        | 'data'
        | 'notifications'
        | 'permissions'
        | 'announcements'
        | 'generic';
    /** Size variant */
    size?: 'sm' | 'md' | 'lg' | 'xl';
    /** Custom className */
    className?: string;
    /** Show animated background */
    animated?: boolean;
}

/** Predefined illustrations for common empty states */
const ILLUSTRATIONS: Record<string, React.ReactNode> = {
    users: (
        <Users
            className="size-12 text-muted-foreground/30"
            aria-hidden="true"
        />
    ),
    search: (
        <Search
            className="size-12 text-muted-foreground/30"
            aria-hidden="true"
        />
    ),
    filter: (
        <Filter
            className="size-12 text-muted-foreground/30"
            aria-hidden="true"
        />
    ),
    data: (
        <Database
            className="size-12 text-muted-foreground/30"
            aria-hidden="true"
        />
    ),
    notifications: (
        <BellRing
            className="size-12 text-muted-foreground/30"
            aria-hidden="true"
        />
    ),
    permissions: (
        <ShieldCheck
            className="size-12 text-muted-foreground/30"
            aria-hidden="true"
        />
    ),
    announcements: (
        <Megaphone
            className="size-12 text-muted-foreground/30"
            aria-hidden="true"
        />
    ),
    generic: (
        <ClipboardList
            className="size-12 text-muted-foreground/30"
            aria-hidden="true"
        />
    ),
};

const SIZE_CLASSES = {
    sm: 'py-6 px-4',
    md: 'py-10 px-6',
    lg: 'py-14 px-8',
    xl: 'py-18 px-10',
};

const ICON_SIZES = {
    sm: 'size-12',
    md: 'size-14',
    lg: 'size-16',
    xl: 'size-20',
};

export function EnhancedEmptyState({
    icon,
    title,
    description,
    primaryAction,
    secondaryAction,
    helpfulLinks = [],
    illustration = 'generic',
    size = 'md',
    className,
    animated = false,
}: EmptyStateConfig) {
    const illustrationIcon =
        icon ?? ILLUSTRATIONS[illustration] ?? ILLUSTRATIONS.generic;
    const iconSizeClass = ICON_SIZES[size];
    const paddingClass = SIZE_CLASSES[size];
    const titleSize = {
        sm: 'text-base',
        md: 'text-lg',
        lg: 'text-xl',
        xl: 'text-2xl',
    }[size];
    const descSize = {
        sm: 'text-sm',
        md: 'text-sm',
        lg: 'text-sm',
        xl: 'text-base',
    }[size];
    const gapSize = {
        sm: 'gap-3',
        md: 'gap-4',
        lg: 'gap-5',
        xl: 'gap-6',
    }[size];

    const id = useId();
    const descId = `${id}-desc`;

    return (
        <div
            className={cn(
                'relative flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/15 text-center',
                paddingClass,
                gapSize,
                className,
            )}
            role="status"
            aria-labelledby={id}
            aria-describedby={description ? descId : undefined}
        >
            {/* Animated background pattern */}
            {animated && (
                <div
                    aria-hidden="true"
                    className={cn(
                        'pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.03)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_50%,black,transparent)] bg-[size:24px_24px] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)]',
                    )}
                />
            )}

            {/* Decorative floating elements for specific illustrations */}
            {animated && illustration !== 'generic' && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                >
                    {[1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className={cn(
                                'absolute rounded-full border opacity-20',
                                illustration === 'users' && 'border-brand-500',
                                illustration === 'search' && 'border-brand-500',
                                illustration === 'filter' && 'border-brand-500',
                                illustration === 'data' && 'border-brand-500',
                                illustration === 'notifications' &&
                                    'border-brand-500',
                                illustration === 'permissions' &&
                                    'border-brand-500',
                                illustration === 'announcements' &&
                                    'border-brand-500',
                            )}
                            style={{
                                width: `${60 + i * 40}px`,
                                height: `${60 + i * 40}px`,
                                top: `${20 + i * 10}%`,
                                left: `${30 + i * 5}%`,
                                animationDelay: `${i * 2}s`,
                            }}
                        />
                    ))}
                </div>
            )}

            {/* Icon */}
            <div
                className={cn(
                    'relative flex shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground ring-1 ring-border [&_svg]:size-6 [&_svg]:text-muted-foreground',
                    iconSizeClass,
                )}
            >
                {illustrationIcon}
                {/* Accent ring for specific types */}
                {animated &&
                    [
                        'users',
                        'search',
                        'filter',
                        'data',
                        'notifications',
                        'permissions',
                        'announcements',
                    ].includes(illustration) && (
                        <span
                            className={cn(
                                'absolute inset-0 rounded-2xl ring-2 motion-safe:animate-pulse',
                                illustration === 'users' && 'ring-brand-500/30',
                                illustration === 'search' &&
                                    'ring-brand-500/30',
                                illustration === 'filter' &&
                                    'ring-brand-500/30',
                                illustration === 'data' && 'ring-brand-500/30',
                                illustration === 'notifications' &&
                                    'ring-brand-500/30',
                                illustration === 'permissions' &&
                                    'ring-brand-500/30',
                                illustration === 'announcements' &&
                                    'ring-brand-500/30',
                            )}
                        />
                    )}
            </div>

            {/* Content */}
            <div className="relative w-full max-w-md">
                <h2
                    id={id}
                    className={cn(
                        'font-semibold tracking-tight text-foreground',
                        titleSize,
                    )}
                >
                    {title}
                </h2>
                {description && (
                    <p
                        id={descId}
                        className={cn('mt-2 text-muted-foreground', descSize)}
                    >
                        {description}
                    </p>
                )}

                {/* Actions */}
                {(primaryAction || secondaryAction) && (
                    <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                        {primaryAction && (
                            <Button
                                onClick={primaryAction.onClick}
                                asChild={!!primaryAction.href}
                                variant={primaryAction.variant ?? 'default'}
                                size={
                                    size === 'sm'
                                        ? 'sm'
                                        : size === 'lg'
                                          ? 'lg'
                                          : 'default'
                                }
                                className="w-full gap-2 sm:w-auto"
                            >
                                {primaryAction.href ? (
                                    <Link href={primaryAction.href} prefetch>
                                        {primaryAction.icon}
                                        {primaryAction.label}
                                    </Link>
                                ) : (
                                    <>
                                        {primaryAction.icon}
                                        {primaryAction.label}
                                    </>
                                )}
                            </Button>
                        )}
                        {secondaryAction && (
                            <Button
                                onClick={secondaryAction.onClick}
                                asChild={!!secondaryAction.href}
                                variant="outline"
                                size={
                                    size === 'sm'
                                        ? 'sm'
                                        : size === 'lg'
                                          ? 'lg'
                                          : 'default'
                                }
                                className="w-full gap-2 sm:w-auto"
                            >
                                {secondaryAction.href ? (
                                    <Link href={secondaryAction.href} prefetch>
                                        {secondaryAction.icon}
                                        {secondaryAction.label}
                                    </Link>
                                ) : (
                                    <>
                                        {secondaryAction.icon}
                                        {secondaryAction.label}
                                    </>
                                )}
                            </Button>
                        )}
                    </div>
                )}

                {/* Helpful links */}
                {helpfulLinks.length > 0 && (
                    <div className="mt-6 w-full">
                        <p className="mb-3 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            You might also like
                        </p>
                        <div className="flex flex-col gap-2">
                            {helpfulLinks.map((link, index) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    prefetch
                                    className={cn(
                                        'flex items-center gap-3 rounded-xl border p-3 text-left transition hover:border-border hover:bg-muted',
                                        index === 0 &&
                                            'border-primary/30 bg-primary/5',
                                    )}
                                >
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground ring-1 ring-border">
                                        {link.icon ?? (
                                            <FolderOpen className="size-4" />
                                        )}
                                    </span>
                                    <div className="min-w-0 flex-1 text-sm">
                                        <p className="truncate font-medium text-foreground">
                                            {link.label}
                                        </p>
                                        {link.description && (
                                            <p className="truncate text-xs text-muted-foreground">
                                                {link.description}
                                            </p>
                                        )}
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

/** Specialized empty states for common scenarios */
export const EmptyStates = {
    noUsers: (onAddUser?: () => void, canCreate = true) => (
        <EnhancedEmptyState
            illustration="users"
            title="No users yet"
            description="Add your first user to get started. They'll appear here with their role, status, and join date."
            primaryAction={
                canCreate
                    ? {
                          label: 'Add your first user',
                          icon: <UserPlus className="size-4" />,
                          onClick: onAddUser,
                      }
                    : undefined
            }
        />
    ),

    noUsersFiltered: (
        onResetFilters: () => void,
        onAddUser?: () => void,
        canCreate = true,
    ) => (
        <EnhancedEmptyState
            illustration="filter"
            title="No users match your filters"
            description="Try adjusting your filters to see more results."
            primaryAction={{
                label: 'Reset filters',
                icon: <RotateCcw className="size-4" />,
                onClick: onResetFilters,
                variant: 'outline',
            }}
            secondaryAction={
                canCreate
                    ? {
                          label: 'Add user',
                          icon: <UserPlus className="size-4" />,
                          onClick: onAddUser,
                      }
                    : undefined
            }
        />
    ),

    noSearchResults: (query: string, onResetSearch: () => void) => (
        <EnhancedEmptyState
            illustration="search"
            title={`No results for “${query}”`}
            description="Try a different name or email, or reset your search."
            primaryAction={{
                label: 'Clear search',
                icon: <RotateCcw className="size-4" />,
                onClick: onResetSearch,
                variant: 'outline',
            }}
        />
    ),

    noData: (title = 'No data available', description?: string) => (
        <EnhancedEmptyState
            illustration="data"
            title={title}
            description={
                description ??
                "There's nothing here yet. Data will appear when available."
            }
        />
    ),

    noNotifications: () => (
        <EnhancedEmptyState
            illustration="notifications"
            title="No notifications"
            description="When there are updates, announcements, or alerts, they'll appear here."
        />
    ),

    noPermissions: () => (
        <EnhancedEmptyState
            illustration="permissions"
            title="No permissions found"
            description="Permissions will appear here once roles are configured."
        />
    ),

    noAnnouncements: () => (
        <EnhancedEmptyState
            illustration="announcements"
            title="No announcements yet"
            description="When the announcements module is enabled, the latest clinic updates will appear here."
        />
    ),
};
