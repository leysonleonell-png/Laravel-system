import { useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { cn } from '@/lib/utils';

export const DSSC_LOGO_SRC = '/images/clinic-logo.svg';

export default function DsscLogo({
    className,
    imgClassName,
}: {
    className?: string;
    imgClassName?: string;
}) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return <AppLogoIcon className={className} />;
    }

    return (
        <img
            src={DSSC_LOGO_SRC}
            alt="ClinicManage logo"
            className={cn('object-contain', className, imgClassName)}
            onError={() => setFailed(true)}
            draggable={false}
        />
    );
}
