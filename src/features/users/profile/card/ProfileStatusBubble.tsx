import React from 'react';

import { ParsedEmoji } from '@/features/messages/ParsedEmoji';
import { ParsedUnicodeEmoji } from '@/features/messages/ParsedUnicodeEmoji';
import { CustomStatusText } from '@/features/users/CustomStatusText';
import { Box } from '@/ui/primitives/Box';
import { isCustomEmojiId } from '@/utils/validation';

import { PrivateFieldHint } from './PrivateFieldHint';

interface ProfileStatusBubbleProps {
    text?: string;
    emoji?: string;
    isOwnProfile: boolean;
    adminView?: boolean;
    hidden: boolean;
}

export const ProfileStatusBubble = ({
    text,
    emoji,
    isOwnProfile,
    adminView,
    hidden,
}: ProfileStatusBubbleProps): React.ReactNode => {
    if (!text && !emoji) return null;

    return (
        <Box className="pointer-events-auto relative mt-[56px] ml-6 min-w-0">
            <Box className="absolute inset-0 rounded-[22px] bg-border-subtle" />
            <Box className="absolute -top-[7px] -left-[2px] h-4 w-4 rounded-full bg-border-subtle" />
            <Box className="absolute -top-[6px] -left-[1px] h-3.5 w-3.5 rounded-full bg-[var(--bubble-bg,var(--background))]" />
            <Box className="absolute -top-[15px] -left-[13px] h-2.5 w-2.5 rounded-full border border-border-subtle bg-[var(--bubble-bg,var(--background))]" />
            <Box className="absolute -top-[20px] -left-[20px] h-1.5 w-1.5 rounded-full border border-border-subtle bg-[var(--bubble-bg,var(--background))]" />

            <Box className="relative m-px flex min-w-0 items-center gap-2 rounded-[21px] bg-[var(--bubble-bg,var(--background))] px-3.5 py-2.5">
                {emoji ? (
                    <Box className="flex shrink-0 items-center">
                        {isCustomEmojiId(emoji) ? (
                            <ParsedEmoji
                                nonInteractive
                                className="h-5 w-5"
                                emojiId={emoji}
                            />
                        ) : (
                            <ParsedUnicodeEmoji
                                className="h-5 w-5 text-[20px]"
                                content={emoji}
                            />
                        )}
                    </Box>
                ) : null}
                {text ? (
                    <CustomStatusText
                        as="span"
                        className="line-clamp-3 min-w-0 text-[13px] leading-snug font-medium break-words whitespace-normal"
                    >
                        {text}
                    </CustomStatusText>
                ) : null}
                <PrivateFieldHint
                    adminView={adminView}
                    isOwnProfile={isOwnProfile}
                    visible={hidden}
                />
            </Box>
        </Box>
    );
};
