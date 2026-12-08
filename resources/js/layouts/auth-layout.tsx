import { usePage } from '@inertiajs/react';
import AuthPhotoLayout from '@/layouts/auth/auth-photo-layout';
import AuthSimpleLayout from '@/layouts/auth/auth-simple-layout';

export default function AuthLayout({
    title = '',
    description = '',
    children,
}: {
    title?: string;
    description?: string;
    children: React.ReactNode;
}) {
    const { component } = usePage();

    if (component === 'auth/face-verification') {
        return (
            <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-[#030c1b] px-4 py-5 text-slate-100">
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(8,145,178,0.18),transparent_65%)]"
                />
                <div className="w-full max-w-3xl">{children}</div>
            </main>
        );
    }

    if (component === 'auth/login') {
        return (
            <AuthPhotoLayout title={title} description={description}>
                {children}
            </AuthPhotoLayout>
        );
    }

    return (
        <AuthSimpleLayout title={title} description={description}>
            {children}
        </AuthSimpleLayout>
    );
}
