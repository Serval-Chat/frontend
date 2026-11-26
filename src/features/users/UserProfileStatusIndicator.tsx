import { Moon } from 'lucide-react';

import type { PresenceStatus } from '@/types/presence';
import { Box } from '@/ui/primitives/Box';
import { cn } from '@/utils/cn';

export type UserStatus = PresenceStatus;

interface UserProfileStatusIndicatorProps {
    status: UserStatus;
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
}

type IndicatorSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const STATUS_SIZE_CLASSES: Record<IndicatorSize, string> = {
    xs: 'w-3.25 h-3.25 border-2',
    sm: 'w-3.25 h-3.25 border-2',
    md: 'w-3.75 h-3.75 border-[2.5px]',
    lg: 'w-5.25 h-5.25 border-[3px]',
    xl: 'w-7.5 h-7.5 border-4',
};

const IDLE_ICON_SIZE_PX: Record<IndicatorSize, number> = {
    xs: 11,
    sm: 11,
    md: 13,
    lg: 18,
    xl: 26,
};

const STATUS_COLOR_CLASSES: Record<UserStatus, string> = {
    online: 'bg-success',
    idle: 'bg-caution',
    dnd: 'bg-danger',
    offline: 'bg-muted-foreground',
};

const STATUS_LABELS: Record<UserStatus, string> = {
    online: 'Online',
    idle: 'Idle',
    dnd: 'Do Not Disturb',
    offline: 'Offline',
};

export const UserProfileStatusIndicator = ({
    status,
    size = 'md',
    className,
}: UserProfileStatusIndicatorProps) => {
    if (status === 'idle') {
        return (
            <Box
                className={cn(
                    'absolute -right-[3px] -bottom-[3px] z-20 flex items-center justify-center rounded-full border-status-ring bg-status-ring',
                    STATUS_SIZE_CLASSES[size],
                    className,
                )}
                title={STATUS_LABELS.idle}
            >
                <Moon
                    className="text-caution"
                    fill="currentColor"
                    size={IDLE_ICON_SIZE_PX[size]}
                />
            </Box>
        );
    }

    return (
        <Box
            className={cn(
                'absolute -right-[3px] -bottom-[3px] z-20 rounded-full border-status-ring',
                STATUS_SIZE_CLASSES[size],
                STATUS_COLOR_CLASSES[status],
                className,
            )}
            title={STATUS_LABELS[status]}
        />
    );
};
