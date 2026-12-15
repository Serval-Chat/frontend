import { X } from 'lucide-react';

import type { User } from '@/api/users/users.types';
import { ParsedText } from '@/features/messages/ParsedText';
import { BotTag } from '@/features/users/BotTag';
import { StyledUserName } from '@/features/users/StyledUserName';
import type { ProcessedChatMessage } from '@/types/chat.ui';
import { Box } from '@/ui/primitives/Box';
import { Button } from '@/ui/primitives/Button';
import { Text } from '@/ui/primitives/Text';
import { Tooltip } from '@/ui/primitives/Tooltip';
import { resolveDisplayName } from '@/utils/displayName';
import { ParserPresets, parseText } from '@/utils/textParser/parser';

const MAX_REPLY_PREVIEW_CHARS = 120;

const truncateReplyText = (text: string): string => {
    const firstLine = text.split('\n').find((l) => l.trim() !== '') ?? '';
    if (firstLine.length <= MAX_REPLY_PREVIEW_CHARS) return firstLine;
    return `${firstLine.slice(0, MAX_REPLY_PREVIEW_CHARS).trimEnd()}\u2026`;
};

interface ReplyBannerProps {
    replyingTo: ProcessedChatMessage;
    replyingUser: User;
    disableColors?: boolean;
    disableCustomFonts?: boolean;
    disableGlow?: boolean;
    onCancelReply?: () => void;
}

export const ReplyBanner = ({
    replyingTo,
    replyingUser,
    disableColors,
    disableCustomFonts,
    disableGlow,
    onCancelReply,
}: ReplyBannerProps): React.ReactNode => (
    <Box className="pride-glass flex items-center justify-between gap-3 border-b border-border-subtle bg-bg-subtle/30 px-3 py-2">
        <Box className="flex min-w-0 items-center gap-2">
            <Text className="text-xs whitespace-nowrap text-muted-foreground">
                Replying to
            </Text>
            <StyledUserName
                className="text-xs font-bold whitespace-nowrap"
                disableColors={disableColors}
                disableCustomFonts={disableCustomFonts}
                disableGlow={disableGlow}
                role={replyingTo.role}
                user={replyingUser}
            >
                {resolveDisplayName(
                    replyingUser.nickname,
                    replyingUser.displayName,
                    replyingUser.username,
                )}
            </StyledUserName>
            {replyingUser.isBot ? (
                <BotTag
                    className="h-4 px-1 text-2xs"
                    verified={replyingUser.botVerified}
                />
            ) : null}
            <Box className="flex items-center gap-1 truncate overflow-hidden text-xs whitespace-nowrap text-muted-foreground opacity-80">
                {replyingTo.interaction && !replyingTo.text ? (
                    <Text className="opacity-70">
                        used{' '}
                        <Text variant="primary" weight="bold">
                            /{replyingTo.interaction.command}
                        </Text>
                    </Text>
                ) : null}
                <ParsedText
                    condenseCodeBlocks
                    condenseFiles
                    condenseInvites
                    nodes={parseText(
                        truncateReplyText(replyingTo.text || ''),
                        ParserPresets.REPLY_PREVIEW,
                    )}
                    size="xs"
                    wrap="nowrap"
                />
            </Box>
        </Box>
        <Tooltip
            content="Cancel reply"
            position="top"
            triggerClassName="inline-flex items-center"
        >
            <Button
                aria-label="Cancel reply"
                className="h-7 w-7 shrink-0 p-0"
                size="sm"
                variant="ghost"
                onClick={onCancelReply}
            >
                <X size={16} />
            </Button>
        </Tooltip>
    </Box>
);
