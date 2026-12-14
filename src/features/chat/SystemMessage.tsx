import React, { useState } from 'react';

import {
    ArrowLeft,
    ArrowRight,
    Heart,
    type LucideIcon,
    Pin,
    Trash2,
} from 'lucide-react';

import { useDeleteMessage } from '@/api/chat/chat.queries';
import type { SystemMessageType } from '@/api/chat/chat.types';
import type { Role } from '@/api/servers/servers.types';
import { StyledUserName } from '@/features/users/StyledUserName';
import type { ProcessedChatMessage } from '@/types/chat.ui';
import { Box } from '@/ui/primitives/Box';
import { IconButton } from '@/ui/primitives/IconButton';
import { Pressable } from '@/ui/primitives/Pressable';
import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';
import { resolveDisplayName } from '@/utils/displayName';
import { formatTimestamp } from '@/utils/timestamp';

import { useOpenPins } from './OpenPinsContext';
import { SystemMessageWaveText } from './SystemMessageWaveText';
import { pickSystemMessagePhrase, splitPhrase } from './systemMessagePhrases';

const ICONS: Record<
    SystemMessageType,
    { icon: LucideIcon; className: string }
> = {
    member_join: { icon: ArrowRight, className: 'text-success' },
    member_leave: { icon: ArrowLeft, className: 'text-muted-foreground' },
    friend_accepted: { icon: Heart, className: 'text-primary' },
    message_pinned: { icon: Pin, className: 'text-muted-foreground' },
};

const FRESH_WINDOW_MS = 30_000;

interface SystemMessageProps {
    message: ProcessedChatMessage;
    type: SystemMessageType;
    role?: Role;
    iconRole?: Role;
    localNickname?: string;
    disableCustomFonts?: boolean;
    disableGlowAndColors?: boolean;
    disableColors?: boolean;
    disableGlow?: boolean;
    use24HourTime?: boolean;
    canDelete: boolean;
    isHighlighted?: boolean;
    onJumpToMessage?: (messageId: string) => void;
}

export const SystemMessage = React.memo(
    ({
        message,
        type,
        role,
        iconRole,
        localNickname,
        disableCustomFonts,
        disableGlowAndColors,
        disableColors,
        disableGlow,
        use24HourTime,
        canDelete,
        isHighlighted = false,
        onJumpToMessage,
    }: SystemMessageProps) => {
        const { mutate: deleteMessage } = useDeleteMessage();
        const openPins = useOpenPins();
        const { user, referencedMessageId } = message;
        const isDeleted = !!message.deletedAt;
        const { icon: Icon, className: iconClassName } = ICONS[type];
        const isSpecial = type === 'member_join' && !!message.specialUser;
        // Rows remount on scroll, so only fresh joins wave on mount.
        const [isWaving, setIsWaving] = useState(
            (): boolean =>
                Date.now() - new Date(message.createdAt).getTime() <
                FRESH_WINDOW_MS,
        );
        const [waveRun, setWaveRun] = useState(0);
        const parts = splitPhrase(
            pickSystemMessagePhrase(type, message.id, message.variant),
        );
        let textCursor = 0;
        const textOffsets = parts.map((part): number => {
            const offset = textCursor;
            if (!part.startsWith('{')) textCursor += Array.from(part).length;
            return offset;
        });
        const lastWavePosition = textCursor - 1;

        const renderPart = (part: string, index: number): React.ReactNode => {
            if (part === '{name}') {
                return (
                    <StyledUserName
                        showIcon
                        className="font-semibold"
                        disableColors={disableColors}
                        disableCustomFonts={disableCustomFonts}
                        disableGlow={disableGlow}
                        disableGlowAndColors={disableGlowAndColors}
                        iconRole={iconRole}
                        key={index}
                        role={role}
                        user={user}
                    >
                        {resolveDisplayName(
                            localNickname,
                            user.nickname,
                            user.displayName,
                            user.username,
                        )}
                    </StyledUserName>
                );
            }
            if (part === '{message}') {
                if (!referencedMessageId || !onJumpToMessage) {
                    return (
                        <React.Fragment key={index}>a message</React.Fragment>
                    );
                }
                return (
                    <Pressable
                        className="font-semibold text-foreground hover:underline"
                        key={index}
                        onClick={(): void => {
                            onJumpToMessage(referencedMessageId);
                        }}
                    >
                        a message
                    </Pressable>
                );
            }
            if (part.startsWith('[[')) {
                const label = part.slice(2, -2);
                if (!openPins) {
                    return <React.Fragment key={index}>{label}</React.Fragment>;
                }
                return (
                    <Pressable
                        className="font-semibold text-foreground hover:underline"
                        key={index}
                        onClick={openPins}
                    >
                        {label}
                    </Pressable>
                );
            }
            if (isSpecial) {
                return (
                    <SystemMessageWaveText
                        animate={isWaving}
                        key={`${index}-${waveRun}`}
                        lastPosition={lastWavePosition}
                        offset={textOffsets[index]!}
                        text={part}
                        onWaveEnd={(): void => {
                            setIsWaving(false);
                        }}
                    />
                );
            }
            return <React.Fragment key={index}>{part}</React.Fragment>;
        };

        return (
            <Box
                className={cn(
                    'group relative mt-1 flex items-center gap-1 px-4 py-1 hover:bg-white/2',
                    isHighlighted &&
                        'border-l-2 border-[var(--primary)] bg-[var(--primary-muted)]',
                    isDeleted && 'opacity-50',
                )}
                data-system-message={type}
                id={`message-${message.id}`}
                onMouseEnter={
                    isSpecial && !isWaving
                        ? (): void => {
                              setWaveRun((run) => run + 1);
                              setIsWaving(true);
                          }
                        : undefined
                }
            >
                <Box className="flex w-12 flex-shrink-0 justify-center">
                    <Icon
                        aria-hidden="true"
                        className={iconClassName}
                        size={16}
                    />
                </Box>
                <Text
                    className={cn(
                        'min-w-0 flex-1 truncate',
                        isSpecial && '-my-1 py-1',
                    )}
                    size="sm"
                    variant="muted"
                >
                    {parts.map(renderPart)}
                    <Text className="ml-2" size="xs" variant="muted">
                        {formatTimestamp(message.createdAt, use24HourTime)}
                    </Text>
                </Text>
                {canDelete && !isDeleted ? (
                    <IconButton
                        className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
                        icon={Trash2}
                        iconSize={16}
                        title="Delete"
                        variant="ghost"
                        onClick={(): void => {
                            deleteMessage({
                                serverId: message.serverId,
                                channelId: message.channelId,
                                messageId: message.id,
                            });
                        }}
                    />
                ) : null}
            </Box>
        );
    },
);

SystemMessage.displayName = 'SystemMessage';
