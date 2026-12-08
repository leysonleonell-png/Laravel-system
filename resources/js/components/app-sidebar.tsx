import { Link, usePage } from '@inertiajs/react';
import {
    KeyRound,
    LayoutGrid,
    LogOut,
    ShieldCheck,
    Users,
    Stethoscope,
    CalendarDays,
    ClipboardList,
} from 'lucide-react';
import { index as clinicManagement } from '@/actions/App/Http/Controllers/ClinicManagementController';
import DsscLogo from '@/components/dssc-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useAuthz } from '@/hooks/use-authz';
import { cn } from '@/lib/utils';
import { dashboard, logout } from '@/routes';
import { index as permissionsIndex } from '@/routes/permissions';
import { index as rolesIndex } from '@/routes/roles';
import { index as usersIndex } from '@/routes/users';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { can, hasAnyRole } = useAuthz();
    const clinicAccess =
        hasAnyRole('super_admin', 'admin') || can('clinics.manage');
    const { url } = usePage();
    const currentTab =
        new URL(url, 'http://local').searchParams.get('tab') ?? 'clinics';

    const platformNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: dashboard(),
            icon: LayoutGrid,
        },
        ...(clinicAccess
            ? [
                  {
                      title: 'Clinics',
                      href: clinicManagement({ query: { tab: 'clinics' } }),
                      isActive:
                          url.startsWith('/clinic-management') &&
                          currentTab === 'clinics',
                      icon: Stethoscope,
                  },
                  {
                      title: 'Patients',
                      href: clinicManagement({ query: { tab: 'patients' } }),
                      icon: ClipboardList,
                      isActive:
                          url.startsWith('/clinic-management') &&
                          currentTab === 'patients',
                  },
                  {
                      title: 'Appointments',
                      href: clinicManagement({
                          query: { tab: 'appointments' },
                      }),
                      icon: CalendarDays,
                      isActive:
                          url.startsWith('/clinic-management') &&
                          currentTab === 'appointments',
                  },
                  {
                      title: 'Staff assignments',
                      href: clinicManagement({ query: { tab: 'staff' } }),
                      icon: Users,
                      isActive:
                          url.startsWith('/clinic-management') &&
                          currentTab === 'staff',
                  },
              ]
            : []),
    ];

    const userManagementNavItems: NavItem[] = [
        ...(can('users.view')
            ? [
                  {
                      title: 'Users',
                      href: usersIndex(),
                      icon: Users,
                  } as NavItem,
              ]
            : []),
        ...(can('roles.view')
            ? [
                  {
                      title: 'Roles',
                      href: rolesIndex(),
                      icon: ShieldCheck,
                  } as NavItem,
              ]
            : []),
        ...(can('permissions.view')
            ? [
                  {
                      title: 'Permissions',
                      href: permissionsIndex(),
                      icon: KeyRound,
                  } as NavItem,
              ]
            : []),
    ];

    return (
        <Sidebar
            collapsible="icon"
            variant="sidebar"
            className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground [&_[data-sidebar=sidebar]]:bg-linear-to-b [&_[data-sidebar=sidebar]]:from-sidebar [&_[data-sidebar=sidebar]]:to-brand-950 dark:[&_[data-sidebar=sidebar]]:to-sidebar"
        >
            <SidebarHeader className="relative overflow-hidden border-b border-sidebar-border bg-white/[0.025] px-4 py-4">
                <div
                    aria-hidden
                    className="pointer-events-none absolute -top-14 -right-10 size-36 rounded-full border-[20px] border-white/[0.035]"
                />
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size="lg"
                            asChild
                            className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        >
                            <Link href={dashboard()} prefetch>
                                <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 shadow-md">
                                    <DsscLogo className="size-full rounded-full" />
                                </span>
                                <span className="grid flex-1 text-left text-[13px] leading-tight">
                                    <span className="truncate font-semibold">
                                        ClinicManage
                                    </span>
                                    <span className="mt-1 truncate text-xs text-sidebar-foreground/70">
                                        Management System
                                    </span>
                                </span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="sidebar-scrollbar gap-6 bg-transparent px-2 py-5 [&_[data-sidebar=group-label]]:mb-2 [&_[data-sidebar=group-label]]:text-[10px] [&_[data-sidebar=group-label]]:tracking-widest [&_[data-sidebar=group-label]]:text-sidebar-foreground/60 [&_[data-sidebar=group-label]]:uppercase [&_a]:h-10 [&_a]:rounded-xl [&_a]:font-medium [&_a]:text-sidebar-foreground/80 [&_a]:hover:bg-sidebar-accent [&_a]:hover:text-sidebar-accent-foreground [&_a[data-active=true]]:bg-sidebar-primary [&_a[data-active=true]]:text-sidebar-primary-foreground [&_a[data-active=true]]:shadow-sm [&_a[data-active=true]]:ring-1 [&_a[data-active=true]]:ring-white/10">
                <NavMain items={platformNavItems} label="Clinic workspace" />
                {userManagementNavItems.length > 0 && (
                    <NavMain
                        items={userManagementNavItems}
                        label="Access management"
                    />
                )}
            </SidebarContent>

            <SidebarFooter className="bg-transparent">
                <NavUser />
                <Link
                    href={logout()}
                    method="post"
                    as="button"
                    className={cn(
                        'mt-1 flex w-full items-center gap-2 rounded-xl border border-sidebar-border bg-white/5 px-3 py-2 text-sm font-medium text-sidebar-foreground transition group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none active:scale-[.98]',
                    )}
                >
                    <LogOut className="size-4 shrink-0" />
                    <span className="group-data-[collapsible=icon]:hidden">
                        Logout
                    </span>
                </Link>
            </SidebarFooter>
        </Sidebar>
    );
}
