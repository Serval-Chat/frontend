import { useRef, useState } from 'react';

import { useMembers } from '@/api/servers/servers.queries';
import { useUserById } from '@/api/users/users.queries';
import { ProfilePopup } from '@/features/users/profile/ProfilePopup';
import { Box } from '@/ui/primitives/Box';
import { Text, type TextProps } from '@/ui/primitives/Text';
import { resolveDisplayName } from '@/utils/displayName';

interface MentionProps {
    userId: string;
    serverId?: string;
    size?: TextProps['size'];
}

const isValidUserId = (id: string): boolean => /^\d{19}$/.test(id);

/**
 * @description Beautifully renders a user mention.
 */
export const Mention = ({ userId, serverId, size }: MentionProps) => {
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const triggerRef = useRef<HTMLSpanElement>(null);
    const { data: user, isLoading: isUserLoading } = useUserById(userId);
    const { data: members } = useMembers(serverId || null, {
        enabled: !!serverId,
    });

    if (!isValidUserId(userId)) {
        return (
            <Box
                as="span"
                className="inline-flex cursor-default items-baseline rounded bg-[var(--mention-bg,var(--primary-muted))] font-medium text-[var(--mention-text,var(--primary))] transition-colors select-none"
            >
                <Text as="span" className="leading-none" size={size}>
                    @unknown user
                </Text>
            </Box>
        );
    }

    const member = members?.find((m): boolean => m.userId === userId);

    const displayName =
        resolveDisplayName(
            member?.nickname,
            user?.displayName,
            user?.username,
        ) ?? (isUserLoading ? '...' : 'unknown user');

    return (
        <>
            <Box
                as="span"
                className="inline-flex cursor-pointer items-baseline rounded bg-[var(--mention-bg,var(--primary-muted))] font-medium text-[var(--mention-text,var(--primary))] transition-colors select-none hover:bg-[var(--mention-bg-hover,var(--primary-muted))]"
                ref={triggerRef}
                onClick={(): void => {
                    setIsPopupOpen(true);
                }}
            >
                <Text as="span" className="leading-none" size={size}>
                    @{displayName}
                </Text>
            </Box>

            <ProfilePopup
                isOpen={isPopupOpen}
                serverId={serverId}
                triggerRef={triggerRef}
                userId={userId}
                onClose={(): void => {
                    setIsPopupOpen(false);
                }}
            />
        </>
    );
};
