import PagePreloader from '@/components/page-preloader';

export default function AuthPreloader({
    isLeaving = false,
}: {
    isLeaving?: boolean;
}) {
    return (
        <PagePreloader
            isLeaving={isLeaving}
            message="Preparing secure sign-in…"
            label="Loading sign-in page"
        />
    );
}
