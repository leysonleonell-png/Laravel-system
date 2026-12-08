import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Building2,
    CalendarDays,
    ClipboardList,
    Pencil,
    Plus,
    Search,
    Trash2,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { toast } from 'sonner';
import {
    assignClinic,
    destroyClinic,
    destroyPatient,
    index,
    storeAppointment,
    storeClinic,
    storePatient,
    updateAppointment,
    updateClinic,
    updatePatient,
} from '@/actions/App/Http/Controllers/ClinicManagementController';
import { CrudHero } from '@/components/crud-hero';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type Tab = 'clinics' | 'patients' | 'appointments' | 'staff';
type Option = { id: number; name: string; clinic_id?: number };
type ClinicRecord = {
    id: number;
    name?: string;
    can_assign?: boolean;
    clinic_id?: number | null;
    clinic?: Option | null;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
    date_of_birth?: string | null;
    patients_count?: number;
    staff_count?: number;
    patient_id?: number;
    patient?: Option;
    user_id?: number | null;
    user?: Option | null;
    starts_at?: string;
    ends_at?: string;
    status?: string;
    reason?: string | null;
};
type Props = {
    activeTab: Tab;
    records: {
        data: ClinicRecord[];
        current_page: number;
        last_page: number;
        total: number;
    };
    clinics: Option[];
    patients: Option[];
    staff: Option[];
    stats: { clinics: number; patients: number; today: number; staff: number };
    filters: { search: string; clinic_id: number | null; status: string };
    timezone: string;
};
const sections = [
    { key: 'clinics', label: 'Clinics', singular: 'clinic', icon: Building2 },
    {
        key: 'patients',
        label: 'Patients',
        singular: 'patient',
        icon: ClipboardList,
    },
    {
        key: 'appointments',
        label: 'Appointments',
        singular: 'appointment',
        icon: CalendarDays,
    },
    {
        key: 'staff',
        label: 'Staff assignments',
        singular: 'assignment',
        icon: Users,
    },
] as const;
const statuses = {
    scheduled: 'Scheduled',
    checked_in: 'Checked in',
    completed: 'Completed',
    cancelled: 'Cancelled',
};
const selectClass =
    'h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:ring-2 focus:ring-ring focus:outline-none disabled:opacity-50';
const emptyForm = {
    name: '',
    address: '',
    phone: '',
    email: '',
    date_of_birth: '',
    clinic_id: '',
    patient_id: '',
    user_id: '',
    starts_at: '',
    ends_at: '',
    status: 'scheduled',
    reason: '',
};

function Field({
    label,
    id,
    error,
    children,
}: {
    label: string;
    id: string;
    error?: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>
            {children}
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
}

export default function ClinicManagement({
    activeTab,
    records,
    clinics,
    patients,
    staff,
    stats,
    filters,
    timezone,
}: Props) {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selected, setSelected] = useState<ClinicRecord | null>(null);
    const [deleting, setDeleting] = useState<ClinicRecord | null>(null);
    const [deleteError, setDeleteError] = useState('');
    const [deleteBusy, setDeleteBusy] = useState(false);
    const [search, setSearch] = useState(filters.search);
    const [clinicFilter, setClinicFilter] = useState(
        String(filters.clinic_id ?? ''),
    );
    const [statusFilter, setStatusFilter] = useState(filters.status);
    const form = useForm(emptyForm);
    const section = sections.find((item) => item.key === activeTab)!;

    function openForm(record: ClinicRecord | null = null) {
        setSelected(record);
        form.clearErrors();
        form.setData({
            name: record?.name ?? '',
            address: record?.address ?? '',
            phone: record?.phone ?? '',
            email: record?.email ?? '',
            date_of_birth: record?.date_of_birth ?? '',
            clinic_id: String(record?.clinic_id ?? filters.clinic_id ?? ''),
            patient_id: String(record?.patient_id ?? ''),
            user_id: String(record?.user_id ?? ''),
            starts_at: record?.starts_at ?? '',
            ends_at: record?.ends_at ?? '',
            status: record?.status ?? 'scheduled',
            reason: record?.reason ?? '',
        });
        setDialogOpen(true);
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        const action =
            activeTab === 'clinics'
                ? selected
                    ? updateClinic(selected.id)
                    : storeClinic()
                : activeTab === 'patients'
                  ? selected
                      ? updatePatient(selected.id)
                      : storePatient()
                  : activeTab === 'appointments'
                    ? selected
                        ? updateAppointment(selected.id)
                        : storeAppointment()
                    : assignClinic(selected!.id);
        form.submit(action, {
            preserveScroll: true,
            onSuccess: () => {
                setDialogOpen(false);
                form.reset();
                toast.success('Changes saved');
            },
        });
    }

    function filter(event: FormEvent) {
        event.preventDefault();
        router.get(
            index.url(),
            {
                tab: activeTab,
                search,
                clinic_id: clinicFilter,
                status: statusFilter,
            },
            { preserveState: true, preserveScroll: true },
        );
    }

    function removeRecord() {
        if (!deleting) {
            return;
        }

        setDeleteBusy(true);
        router.delete(
            (activeTab === 'clinics' ? destroyClinic : destroyPatient).url(
                deleting.id,
            ),
            {
                preserveScroll: true,
                onSuccess: () => {
                    setDeleting(null);
                    toast.success('Record deleted');
                },
                onError: (errors) =>
                    setDeleteError(
                        errors.record ?? 'Could not delete this record.',
                    ),
                onFinish: () => setDeleteBusy(false),
            },
        );
    }

    function input(
        key: keyof typeof emptyForm,
        label: string,
        type = 'text',
        required = false,
    ) {
        return (
            <Field
                key={key}
                id={`clinic-form-${key}`}
                label={label}
                error={form.errors[key]}
            >
                <Input
                    id={`clinic-form-${key}`}
                    type={type}
                    value={form.data[key]}
                    onChange={(event) => form.setData(key, event.target.value)}
                    required={required}
                    maxLength={
                        type === 'text'
                            ? key === 'phone'
                                ? 40
                                : 255
                            : undefined
                    }
                />
            </Field>
        );
    }

    function choice(
        key: 'clinic_id' | 'patient_id' | 'user_id',
        label: string,
        options: Option[],
        optional = false,
    ) {
        return (
            <Field
                id={`clinic-form-${key}`}
                label={label}
                error={form.errors[key]}
            >
                <select
                    id={`clinic-form-${key}`}
                    className={selectClass}
                    value={form.data[key]}
                    required={!optional}
                    onChange={(event) => {
                        if (key === 'clinic_id') {
                            form.setData({
                                ...form.data,
                                clinic_id: event.target.value,
                                patient_id: '',
                                user_id: '',
                            });
                        } else {
                            form.setData(key, event.target.value);
                        }
                    }}
                >
                    <option value="">
                        {optional
                            ? 'Unassigned'
                            : `Select ${label.toLowerCase()}`}
                    </option>
                    {options.map((option) => (
                        <option key={option.id} value={option.id}>
                            {option.name}
                        </option>
                    ))}
                </select>
            </Field>
        );
    }

    return (
        <>
            <Head title={`${section.label} | ClinicManage`} />
            <div className="page-shell space-y-4 p-4 md:p-5 lg:p-6">
                <CrudHero
                    eyebrow="Clinic workspace"
                    title={section.label}
                    icon={section.icon}
                    description={
                        activeTab === 'patients'
                            ? 'A thoughtful space for every patient record.'
                            : activeTab === 'appointments'
                              ? 'Keep every visit and every care team in sync.'
                              : activeTab === 'staff'
                                ? 'The right people, connected to the right clinic.'
                                : 'Your clinics, connected through one workspace.'
                    }
                    action={
                        <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-card/80 px-3 py-1.5 text-xs text-brand-800 dark:border-brand-800 dark:text-brand-200">
                            <section.icon className="size-3.5" aria-hidden />
                            {records.total} {section.label.toLowerCase()}
                        </span>
                    }
                />
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {[
                        {
                            label: 'Clinics',
                            value: stats.clinics,
                            icon: Building2,
                            tab: 'clinics',
                        },
                        {
                            label: 'Registered patients',
                            value: stats.patients,
                            icon: ClipboardList,
                            tab: 'patients',
                        },
                        {
                            label: 'Appointments today',
                            value: stats.today,
                            icon: CalendarDays,
                            tab: 'appointments',
                        },
                        {
                            label: 'Assigned staff',
                            value: stats.staff,
                            icon: Users,
                            tab: 'staff',
                        },
                    ].map((metric) => (
                        <Link
                            key={metric.label}
                            href={index({ query: { tab: metric.tab } })}
                            aria-current={
                                activeTab === metric.tab ? 'page' : undefined
                            }
                            className={cn(
                                'group relative flex items-center gap-3 overflow-hidden rounded-2xl border bg-card px-4 py-3.5 shadow-[0_2px_8px_-4px_rgba(48,43,49,0.12)] transition duration-200 hover:border-brand-400 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transform-none',
                                activeTab === metric.tab &&
                                    'border-brand-800 bg-linear-to-br from-brand-900 to-brand-800 text-white shadow-md shadow-brand-950/10',
                            )}
                        >
                            <span
                                className={cn(
                                    'flex size-9 shrink-0 items-center justify-center rounded-xl ring-1',
                                    activeTab === metric.tab
                                        ? 'bg-white/10 text-brand-100 ring-white/15'
                                        : 'bg-brand-50 text-brand-800 ring-brand-100 dark:bg-brand-900 dark:text-brand-200 dark:ring-brand-800',
                                )}
                            >
                                <metric.icon className="size-5" aria-hidden />
                            </span>
                            <div className="min-w-0">
                                <p className="text-xl font-semibold tracking-tight tabular-nums">
                                    {metric.value}
                                </p>
                                <p
                                    className={cn(
                                        'mt-1 text-xs',
                                        activeTab === metric.tab
                                            ? 'text-brand-100'
                                            : 'text-muted-foreground',
                                    )}
                                >
                                    {metric.label}
                                </p>
                            </div>
                        </Link>
                    ))}
                </div>
                <nav
                    aria-label="Clinic sections"
                    className="flex gap-1 overflow-x-auto border-b pb-2 lg:hidden"
                >
                    {sections.map((item) => (
                        <Link
                            key={item.key}
                            href={index({ query: { tab: item.key } })}
                            aria-current={
                                activeTab === item.key ? 'page' : undefined
                            }
                            className={cn(
                                'flex flex-1 shrink-0 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                activeTab === item.key
                                    ? 'bg-brand-700 text-white'
                                    : 'text-muted-foreground hover:bg-muted',
                            )}
                        >
                            <item.icon className="size-4" />
                            {item.label}
                        </Link>
                    ))}
                </nav>
                <section className="overflow-hidden rounded-2xl border bg-card shadow-[0_4px_24px_-16px_rgba(48,43,49,0.2)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base font-semibold">
                                    {section.label} directory
                                </h2>
                                <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                                    {records.total}
                                </span>
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {activeTab === 'staff'
                                    ? 'Assign existing user accounts to the clinic where they work.'
                                    : activeTab === 'appointments'
                                      ? `Schedule, check in, complete, or cancel appointments. Times shown in ${timezone}.`
                                      : `${records.total} ${section.label.toLowerCase()} in your directory.`}
                            </p>
                        </div>
                        {activeTab !== 'staff' && (
                            <Button
                                onClick={() => openForm()}
                                disabled={
                                    activeTab !== 'clinics' &&
                                    clinics.length === 0
                                }
                            >
                                <Plus className="size-4" />
                                Add {section.singular}
                            </Button>
                        )}
                    </div>
                    <form
                        onSubmit={filter}
                        className="flex flex-wrap items-end gap-3 border-b bg-muted/15 p-4"
                    >
                        <div className="min-w-48 flex-1 space-y-1">
                            <Label htmlFor="clinic-search">
                                {activeTab === 'appointments'
                                    ? 'Search patient'
                                    : 'Search name'}
                            </Label>
                            <Input
                                id="clinic-search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search by name…"
                            />
                        </div>
                        <div className="min-w-40 space-y-1">
                            <Label htmlFor="clinic-filter">Clinic</Label>
                            <select
                                id="clinic-filter"
                                className={selectClass}
                                value={clinicFilter}
                                onChange={(event) =>
                                    setClinicFilter(event.target.value)
                                }
                            >
                                <option value="">All clinics</option>
                                {clinics.map((clinic) => (
                                    <option key={clinic.id} value={clinic.id}>
                                        {clinic.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        {activeTab === 'appointments' && (
                            <div className="min-w-40 space-y-1">
                                <Label htmlFor="status-filter">Status</Label>
                                <select
                                    id="status-filter"
                                    className={selectClass}
                                    value={statusFilter}
                                    onChange={(event) =>
                                        setStatusFilter(event.target.value)
                                    }
                                >
                                    <option value="">All statuses</option>
                                    {Object.entries(statuses).map(
                                        ([value, label]) => (
                                            <option key={value} value={value}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </div>
                        )}
                        <Button type="submit" variant="outline">
                            <Search className="size-4" />
                            Search
                        </Button>
                        <Button variant="ghost" asChild>
                            <Link href={index({ query: { tab: activeTab } })}>
                                Reset
                            </Link>
                        </Button>
                    </form>
                    {records.data.length === 0 ? (
                        <div className="relative isolate space-y-3 overflow-hidden px-6 py-8 text-center">
                            <div
                                aria-hidden
                                className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,var(--color-brand-50),transparent_65%)] dark:opacity-10"
                            />
                            <svg
                                aria-hidden
                                viewBox="0 0 180 110"
                                className="mx-auto h-24 w-40 text-primary"
                            >
                                <ellipse
                                    cx="90"
                                    cy="99"
                                    rx="62"
                                    ry="6"
                                    fill="currentColor"
                                    opacity="0.06"
                                />
                                <rect
                                    x="35"
                                    y="27"
                                    width="72"
                                    height="62"
                                    rx="9"
                                    transform="rotate(-12 35 27)"
                                    fill="var(--muted)"
                                    stroke="var(--border)"
                                />
                                <rect
                                    x="60"
                                    y="13"
                                    width="84"
                                    height="82"
                                    rx="10"
                                    fill="var(--card)"
                                    stroke="var(--border)"
                                />
                                <rect
                                    x="73"
                                    y="26"
                                    width="22"
                                    height="22"
                                    rx="7"
                                    fill="currentColor"
                                    opacity="0.1"
                                />
                                <path
                                    d="M80 37h8m-4-4v8"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                />
                                <path
                                    d="M74 60h55M74 70h40M74 80h48"
                                    stroke="var(--border)"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                />
                                <circle
                                    cx="142"
                                    cy="83"
                                    r="15"
                                    fill="var(--card)"
                                    stroke="var(--border)"
                                />
                                <circle
                                    cx="142"
                                    cy="83"
                                    r="6"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                />
                                <path
                                    d="m146 88 5 5"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                />
                                <path
                                    d="M27 53h8m-4-4v8M150 30h6m-3-3v6"
                                    stroke="currentColor"
                                    opacity="0.4"
                                    strokeLinecap="round"
                                />
                            </svg>
                            <h3 className="font-semibold">
                                No {section.label.toLowerCase()} found
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                {clinics.length === 0 && activeTab !== 'clinics'
                                    ? 'Start by adding a clinic, then register patients and assign staff.'
                                    : 'Add your first record or adjust the search filters.'}
                            </p>
                            {clinics.length === 0 &&
                                activeTab !== 'clinics' && (
                                    <Button asChild variant="outline">
                                        <Link href={index()}>
                                            Set up a clinic
                                        </Link>
                                    </Button>
                                )}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-muted/30 text-xs text-muted-foreground">
                                    <tr>
                                        <th className="px-5 py-3">
                                            {activeTab === 'appointments'
                                                ? 'Patient / visit'
                                                : 'Name'}
                                        </th>
                                        <th className="px-5 py-3">
                                            {activeTab === 'clinics'
                                                ? 'Contact'
                                                : 'Clinic'}
                                        </th>
                                        <th className="px-5 py-3">
                                            {activeTab === 'appointments'
                                                ? 'Time / staff'
                                                : activeTab === 'clinics'
                                                  ? 'Team & patients'
                                                  : 'Details'}
                                        </th>
                                        <th className="px-5 py-3 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {records.data.map((record) => (
                                        <tr
                                            key={record.id}
                                            className="hover:bg-muted/20"
                                        >
                                            <td className="px-5 py-4">
                                                <p className="font-medium">
                                                    {record.name ??
                                                        record.patient?.name ??
                                                        'Patient unavailable'}
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {activeTab ===
                                                    'appointments'
                                                        ? record.reason ||
                                                          'General consultation'
                                                        : activeTab ===
                                                            'patients'
                                                          ? `Patient #${record.id}`
                                                          : record.email ||
                                                            record.address ||
                                                            '—'}
                                                </p>
                                                {record.status && (
                                                    <span
                                                        className={cn(
                                                            'mt-2 inline-flex rounded-full px-2 py-1 text-xs',
                                                            record.status ===
                                                                'cancelled'
                                                                ? 'bg-muted text-muted-foreground'
                                                                : record.status ===
                                                                    'completed'
                                                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                                                                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
                                                        )}
                                                    >
                                                        {
                                                            statuses[
                                                                record.status as keyof typeof statuses
                                                            ]
                                                        }
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-5 py-4">
                                                {activeTab === 'clinics'
                                                    ? record.phone ||
                                                      'No phone added'
                                                    : record.clinic?.name ||
                                                      'Unassigned'}
                                            </td>
                                            <td className="px-5 py-4 text-muted-foreground">
                                                {activeTab ===
                                                'appointments' ? (
                                                    <>
                                                        <p className="whitespace-nowrap">
                                                            {record.starts_at?.replace(
                                                                'T',
                                                                ' ',
                                                            )}{' '}
                                                            –{' '}
                                                            {record.ends_at?.slice(
                                                                11,
                                                            )}
                                                        </p>
                                                        <p className="mt-1 text-xs">
                                                            {record.user
                                                                ?.name ??
                                                                'Staff account removed'}
                                                        </p>
                                                    </>
                                                ) : activeTab === 'clinics' ? (
                                                    `${record.staff_count} staff · ${record.patients_count} patients`
                                                ) : activeTab === 'patients' ? (
                                                    <>
                                                        <p>
                                                            {record.phone ||
                                                                record.email ||
                                                                'No contact added'}
                                                        </p>
                                                        <p className="mt-1 text-xs">
                                                            {record.date_of_birth
                                                                ? `Born ${record.date_of_birth}`
                                                                : 'Birth date not recorded'}
                                                        </p>
                                                    </>
                                                ) : (
                                                    'Clinic team member'
                                                )}
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        disabled={
                                                            activeTab ===
                                                                'staff' &&
                                                            !record.can_assign
                                                        }
                                                        onClick={() =>
                                                            openForm(record)
                                                        }
                                                    >
                                                        <Pencil className="size-4" />
                                                        <span>
                                                            {activeTab ===
                                                            'staff'
                                                                ? 'Assign clinic'
                                                                : 'Edit'}
                                                        </span>
                                                    </Button>
                                                    {(activeTab === 'clinics' ||
                                                        activeTab ===
                                                            'patients') && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            aria-label={`Delete ${record.name}`}
                                                            onClick={() => {
                                                                setDeleting(
                                                                    record,
                                                                );
                                                                setDeleteError(
                                                                    '',
                                                                );
                                                            }}
                                                        >
                                                            <Trash2 className="size-4 text-destructive" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className="flex items-center justify-between border-t px-5 py-3 text-xs text-muted-foreground">
                        <span>
                            {records.total} records · Page{' '}
                            {records.current_page} of {records.last_page}
                        </span>
                        <div className="flex gap-2">
                            {records.current_page > 1 && (
                                <Button asChild size="sm" variant="outline">
                                    <Link
                                        href={index({
                                            query: {
                                                tab: activeTab,
                                                ...filters,
                                                page: records.current_page - 1,
                                            },
                                        })}
                                    >
                                        Previous
                                    </Link>
                                </Button>
                            )}
                            {records.current_page < records.last_page && (
                                <Button asChild size="sm" variant="outline">
                                    <Link
                                        href={index({
                                            query: {
                                                tab: activeTab,
                                                ...filters,
                                                page: records.current_page + 1,
                                            },
                                        })}
                                    >
                                        Next
                                    </Link>
                                </Button>
                            )}
                        </div>
                    </div>
                </section>
            </div>
            <Dialog
                open={dialogOpen}
                onOpenChange={(open) => {
                    if (!form.processing) {
                        setDialogOpen(open);
                    }
                }}
            >
                <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>
                            {activeTab === 'staff'
                                ? `Assign clinic: ${selected?.name}`
                                : `${selected ? 'Edit' : 'Add'} ${section.singular}`}
                        </DialogTitle>
                        <DialogDescription>
                            {activeTab === 'appointments'
                                ? `Choose a clinic, patient, and assigned staff member. Times are in ${timezone}.`
                                : 'Save these details to your clinic workspace.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submit} className="space-y-4">
                        {activeTab !== 'clinics' &&
                            choice(
                                'clinic_id',
                                'Clinic',
                                clinics,
                                activeTab === 'staff',
                            )}
                        {activeTab === 'clinics' && (
                            <>
                                {input('name', 'Clinic name', 'text', true)}
                                {input('address', 'Address')}
                                {input('phone', 'Phone')}
                            </>
                        )}
                        {activeTab === 'patients' && (
                            <>
                                {input('name', 'Full name', 'text', true)}
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {input(
                                        'date_of_birth',
                                        'Date of birth',
                                        'date',
                                    )}
                                    {input('phone', 'Phone')}
                                </div>
                                {input('email', 'Email', 'email')}
                                {input('address', 'Address')}
                            </>
                        )}
                        {activeTab === 'appointments' && (
                            <>
                                {choice(
                                    'patient_id',
                                    'Patient',
                                    patients.filter(
                                        (patient) =>
                                            String(patient.clinic_id) ===
                                            form.data.clinic_id,
                                    ),
                                )}
                                {choice(
                                    'user_id',
                                    'Staff member',
                                    staff.filter(
                                        (member) =>
                                            String(member.clinic_id) ===
                                            form.data.clinic_id,
                                    ),
                                )}
                                <p className="text-xs text-muted-foreground">
                                    Register the patient and assign a staff
                                    account to this clinic before scheduling.
                                </p>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {input(
                                        'starts_at',
                                        'Start time',
                                        'datetime-local',
                                        true,
                                    )}
                                    {input(
                                        'ends_at',
                                        'End time',
                                        'datetime-local',
                                        true,
                                    )}
                                </div>
                                {input('reason', 'Visit reason')}
                                <Field
                                    id="appointment-status"
                                    label="Status"
                                    error={form.errors.status}
                                >
                                    <select
                                        id="appointment-status"
                                        className={selectClass}
                                        value={form.data.status}
                                        onChange={(event) =>
                                            form.setData(
                                                'status',
                                                event.target.value,
                                            )
                                        }
                                    >
                                        {Object.entries(statuses).map(
                                            ([value, label]) => (
                                                <option
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </Field>
                            </>
                        )}
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={form.processing}
                                onClick={() => setDialogOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing ? 'Saving…' : 'Save changes'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
            <Dialog
                open={deleting !== null}
                onOpenChange={(open) => {
                    if (!open && !deleteBusy) {
                        setDeleting(null);
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete {deleting?.name}?</DialogTitle>
                        <DialogDescription>
                            This permanently removes the record. Records with
                            linked appointments cannot be deleted.
                        </DialogDescription>
                    </DialogHeader>
                    {deleteError && (
                        <p role="alert" className="text-sm text-destructive">
                            {deleteError}
                        </p>
                    )}
                    <DialogFooter>
                        <Button
                            variant="outline"
                            disabled={deleteBusy}
                            onClick={() => setDeleting(null)}
                        >
                            Keep record
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={deleteBusy}
                            onClick={removeRecord}
                        >
                            {deleteBusy ? 'Deleting…' : 'Delete record'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
