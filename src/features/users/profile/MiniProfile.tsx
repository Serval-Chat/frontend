import React, { useRef, useState } from 'react';

import { Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { useMe } from '@/api/users/users.queries';
import { ParsedEmoji } from '@/features/messages/ParsedEmoji';
import { ParsedUnicodeEmoji } from '@/features/messages/ParsedUnicodeEmoji';
import { CustomStatusText } from '@/features/users/CustomStatusText';
import { StyledUserName } from '@/features/users/StyledUserName';
import { UserProfilePicture } from '@/features/users/UserProfilePicture';
import { useSelfStatus } from '@/features/users/hooks/useSelfStatus';
import { resolveUsernameStyleFlags } from '@/features/users/hooks/useUsernameStyleFlags';
import { Box } from '@/ui/primitives/Box';
import { IconButton } from '@/ui/primitives/IconButton';
import { Tooltip } from '@/ui/primitives/Tooltip';
import { resolveDisplayName } from '@/utils/displayName';
import { isCustomEmojiId } from '@/utils/validation';

import { StatusModal } from './StatusModal';
import { StatusPicker } from './StatusPicker';

const StatusEmoji = ({
    statusEmoji,
}: {
    statusEmoji: string;
}): React.ReactNode => {
    if (statusEmoji === '') return null;

    const isCustomEmoji = isCustomEmojiId(statusEmoji);
    if (isCustomEmoji) {
        return (
            <ParsedEmoji
                nonInteractive
                className="h-3.5 w-3.5"
                emojiId={statusEmoji}
            />
        );
    }

    return <ParsedUnicodeEmoji className="h-3.5 w-3.5" content={statusEmoji} />;
};

export const MiniProfile = () => {
    const { data: user } = useMe();
    const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
    const [isStatusPickerOpen, setIsStatusPickerOpen] = useState(false);
    const avatarRef = useRef<HTMLElement>(null);
    const navigate = useNavigate();

    const { status: displayStatus, setStatus } = useSelfStatus();

    const customStatus = user?.customStatus;
    const statusText = customStatus?.text ?? '';
    const statusEmoji = customStatus?.emoji ?? '';

    const handleStatusClick = (): void => {
        setIsStatusModalOpen(true);
    };

    const handleAvatarClick = (): void => {
        setIsStatusPickerOpen((open) => !open);
    };

    if (!user) return null;

    const usernameFlags = resolveUsernameStyleFlags(user.settings, undefined);

    return (
        <Box className="pride-glass flex min-h-[60px] shrink-0 items-center justify-between border-t border-border-subtle bg-[var(--tertiary-bg)] px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:h-[60px] md:py-2">
            <Box className="mr-2 flex min-w-0 flex-1 items-center">
                <Box className="flex shrink-0" ref={avatarRef}>
                    <UserProfilePicture
                        className="mr-2 shrink-0"
                        decorationId={user.decorationId}
                        size="sm"
                        src={user.profilePicture}
                        status={displayStatus}
                        username={user.username}
                        onClick={handleAvatarClick}
                    />
                </Box>
                <Box className="flex min-w-0 flex-1 flex-col">
                    <StyledUserName
                        className="text-sm leading-tight font-semibold !text-foreground"
                        disableColors={usernameFlags.disableColors}
                        disableCustomFonts={usernameFlags.disableCustomFonts}
                        disableGlow={usernameFlags.disableGlow}
                        user={user}
                    >
                        {resolveDisplayName(user.displayName, user.username)}
                    </StyledUserName>
                    <Box
                        className="flex min-w-0 cursor-pointer items-center gap-1 text-xs leading-tight text-muted-foreground opacity-70 transition-opacity hover:opacity-100"
                        onClick={handleStatusClick}
                    >
                        {statusEmoji !== '' || statusText !== '' ? (
                            <>
                                <StatusEmoji statusEmoji={statusEmoji} />
                                <CustomStatusText className="min-w-0 truncate">
                                    {statusText}
                                </CustomStatusText>
                            </>
                        ) : (
                            'Set specific status'
                        )}
                    </Box>
                </Box>
            </Box>

            <Tooltip content="User Settings">
                <IconButton
                    aria-label="User Settings"
                    className="shrink-0 text-text-subtle hover:bg-white/10 hover:text-text-normal"
                    icon={Settings}
                    iconSize={21}
                    variant="ghost"
                    onClick={(): void => {
                        void navigate('/chat/@setting/my-account');
                    }}
                />
            </Tooltip>

            <StatusModal
                initialEmoji={statusEmoji}
                initialText={statusText}
                isOpen={isStatusModalOpen}
                onClose={(): void => {
                    setIsStatusModalOpen(false);
                }}
            />
            <StatusPicker
                currentStatus={displayStatus}
                isOpen={isStatusPickerOpen}
                triggerRef={avatarRef}
                onClose={(): void => {
                    setIsStatusPickerOpen(false);
                }}
                onSelect={setStatus}
            />
        </Box>
    );
};
