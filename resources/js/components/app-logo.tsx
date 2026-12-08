import { usePage } from '@inertiajs/react';

import DsscLogo from '@/components/dssc-logo';

export default function AppLogo() {
    const { name } = usePage().props;

    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 shadow-sm ring-1 ring-black/10 dark:ring-white/10">
                <DsscLogo className="size-full rounded-full" />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="mb-0.5 truncate leading-tight font-semibold tracking-tight text-foreground">
                    {name}
                </span>
            </div>
        </>
    );
}
