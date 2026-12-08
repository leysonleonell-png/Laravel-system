/**
 * Shared role display helpers. Spatie role names are the source of truth
 * (see `auth.roles` shared on every Inertia response).
 */
export function roleLabel(role?: string | null): string {
    const normalized = (role ?? '').trim().toLowerCase();

    switch (normalized) {
        case 'super_admin':
        case 'superadmin':
            return 'Super Admin';
        case 'admin':
        case 'manager':
            return 'Admin';
        case 'user':
        case 'member':
        case 'student':
        case '':
            return 'User';
        case 'teacher':
        case 'staff':
            return 'Staff';
        default:
            return normalized
                .split('_')
                .map((part) =>
                    part ? part.charAt(0).toUpperCase() + part.slice(1) : part,
                )
                .join(' ');
    }
}

export function roleBadgeClass(role?: string | null): string {
    const normalized = (role ?? '').trim().toLowerCase();

    if (normalized === 'super_admin' || normalized === 'superadmin') {
        return 'bg-brand-100 text-brand-900 ring-brand-700/15 dark:bg-brand-700/20 dark:text-brand-200 dark:ring-brand-400/20';
    }

    if (normalized === 'admin' || normalized === 'manager') {
        return 'bg-brand-100 text-brand-800 ring-brand-700/15 dark:bg-brand-700/20 dark:text-brand-200 dark:ring-brand-400/20';
    }

    if (normalized === 'teacher' || normalized === 'staff') {
        return 'bg-brand-50 text-brand-700 ring-brand-500/20 dark:bg-brand-700/15 dark:text-brand-300 dark:ring-brand-400/20';
    }

    if (normalized === 'cids_officer') {
        return 'bg-brand-50 text-brand-700 ring-brand-500/20 dark:bg-brand-700/15 dark:text-brand-300 dark:ring-brand-400/20';
    }

    return 'bg-secondary text-secondary-foreground ring-border dark:bg-secondary dark:text-secondary-foreground';
}
