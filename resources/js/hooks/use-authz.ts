import { usePage } from '@inertiajs/react';
import type { Auth } from '@/types';

export function useAuthz() {
    const {
        auth: { roles = [], permissions = [] },
    } = usePage<{ auth: Auth }>().props;

    const can = (permission: string): boolean =>
        permissions.includes(permission);

    const hasRole = (role: string): boolean => roles.includes(role);

    const hasAnyRole = (...wanted: string[]): boolean =>
        wanted.some((role) => roles.includes(role));

    return { roles, permissions, can, hasRole, hasAnyRole };
}
