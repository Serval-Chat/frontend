import type React from 'react';

import { useHoverWithin } from '@/hooks/useHoverWithin';

interface MessageActionsMountProps {
    rowRef: React.RefObject<HTMLElement | null>;
    keepMounted: boolean;
    children: React.ReactNode;
}

export const MessageActionsMount = ({
    rowRef,
    keepMounted,
    children,
}: MessageActionsMountProps) => {
    const active = useHoverWithin(rowRef, { includeFocus: true });
    return active || keepMounted ? children : null;
};
