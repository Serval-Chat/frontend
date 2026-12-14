import { Shield } from 'lucide-react';

import type { Badge } from '@/api/users/users.types';
import { Tooltip } from '@/ui/primitives/Tooltip';
import { ICON_MAP } from '@/ui/utils/iconMap';
import { resolveApiUrl } from '@/utils/apiUrl';
import { cn } from '@/utils/cn';

const ICON_SIZE = 18;

interface UserBadgeProps {
    badge: Badge;
    className?: string;
    iconSrc?: string;
}

export const UserBadge = ({ badge, className, iconSrc }: UserBadgeProps) => {
    const IconComponent = ICON_MAP[badge.icon] || Shield;
    const imageSrc =
        iconSrc ??
        (badge.iconImage
            ? resolveApiUrl(`/api/v1/badges/icon/${badge.iconImage}`)
            : null);
    const tooltip =
        badge.description && badge.description !== badge.name
            ? `${badge.name}\n${badge.description}`
            : badge.name;

    return (
        <Tooltip
            multiline
            content={tooltip}
            position="top"
            triggerClassName={cn('flex shrink-0', className)}
        >
            {imageSrc ? (
                <img
                    alt={badge.name}
                    className="object-contain"
                    height={ICON_SIZE}
                    src={imageSrc}
                    style={{ width: ICON_SIZE, height: ICON_SIZE }}
                    width={ICON_SIZE}
                />
            ) : (
                <IconComponent
                    aria-label={badge.name}
                    role="img"
                    size={ICON_SIZE}
                    strokeWidth={2.25}
                />
            )}
        </Tooltip>
    );
};
