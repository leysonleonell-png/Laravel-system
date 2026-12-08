import { router, usePage } from '@inertiajs/react';
import { ChevronDown, Search } from 'lucide-react';
import { useState } from 'react';
import { index as clinicIndex } from '@/actions/App/Http/Controllers/ClinicManagementController';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { UserInfo } from '@/components/user-info';
import { UserMenuContent } from '@/components/user-menu-content';
import { useAuthz } from '@/hooks/use-authz';
import { index as usersIndex } from '@/routes/users';
import type { BreadcrumbItem } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItem[];
}) {
    const { auth } = usePage().props;
    const { can, hasAnyRole } = useAuthz();
    const [search, setSearch] = useState('');
    const clinicAccess =
        hasAnyRole('admin', 'super_admin') || can('clinics.manage');

    return (
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-border/80 bg-card/85 px-4 backdrop-blur-xl sm:gap-4 md:px-6">
            <SidebarTrigger className="-ml-1" />
            <div className="hidden border-l pl-4 lg:block">
                <p className="text-sm font-semibold tracking-tight">
                    Clinic workspace
                </p>
            </div>
            {clinicAccess || can('users.view') ? (
                <form
                    className="relative ml-auto max-w-md min-w-0 flex-1"
                    onSubmit={(event) => {
                        event.preventDefault();
                        router.get(
                            clinicAccess ? clinicIndex.url() : usersIndex.url(),
                            {
                                search,
                                ...(clinicAccess ? { tab: 'patients' } : {}),
                            },
                        );
                    }}
                >
                    <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
                    <Input
                        aria-label={
                            clinicAccess ? 'Search patients' : 'Search users'
                        }
                        placeholder={
                            clinicAccess ? 'Search patients…' : 'Search users…'
                        }
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className="h-10 rounded-full border-transparent bg-muted/60 pl-10 shadow-none hover:border-border focus-visible:border-input focus-visible:bg-card"
                    />
                </form>
            ) : (
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            )}
            {auth.user && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            className="ml-auto h-11 shrink-0 gap-2 rounded-xl px-2 sm:px-3 [&_.grid]:hidden sm:[&_.grid]:grid"
                        >
                            <UserInfo user={auth.user} />
                            <ChevronDown className="size-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-64">
                        <UserMenuContent user={auth.user} />
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </header>
    );
}
