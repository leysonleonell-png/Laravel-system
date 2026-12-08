import type { ReactNode } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import type { User } from '@/types';

export function UserInfo({
    user,
    showEmail = false,
    caption,
    nameClassName,
}: {
    user: User;
    showEmail?: boolean;
    caption?: ReactNode;
    nameClassName?: string;
}) {
    const getInitials = useInitials();

    return (
        <>
            <Avatar className="h-8 w-8 overflow-hidden rounded-full">
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback className="rounded-full bg-accent text-xs font-semibold text-accent-foreground ring-1 ring-primary/10">
                    {getInitials(user.name)}
                </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
                <span
                    className={['truncate', 'font-medium', nameClassName]
                        .filter(Boolean)
                        .join(' ')}
                >
                    {user.name}
                </span>
                {showEmail && (
                    <span className="truncate text-xs text-muted-foreground">
                        {user.email}
                    </span>
                )}
                {caption}
            </div>
        </>
    );
}
