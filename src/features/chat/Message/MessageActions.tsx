import React from 'react';

import {
    CornerUpLeft,
    Edit,
    Pin,
    RefreshCw,
    SmilePlus,
    StickyNote,
    Trash2,
} from 'lucide-react';

import { ParsedUnicodeEmoji } from '@/features/messages/ParsedUnicodeEmoji';
import type { QuickReactionEmoji } from '@/hooks/useFrequentlyUsedEmojis';
import type { ProcessedChatMessage } from '@/types/chat.ui';
import { Box } from '@/ui/primitives/Box';
import { Button } from '@/ui/primitives/Button';
import { Tooltip } from '@/ui/primitives/Tooltip';
import { resolveApiUrl } from '@/utils/apiUrl';
import { cn } from '@/utils/cn';
import { emojiMap } from '@/utils/emoji';

const quickReactionLabel = (quickReaction: QuickReactionEmoji): string =>
    quickReaction.emojiType === 'custom'
        ? `:${quickReaction.name}:`
        : `:${emojiMap.get(quickReaction.emoji)?.short_name ?? quickReaction.emoji}:`;

interface MessageActionButtonProps {
    label: string;
    onClick: () => void;
    children: React.ReactNode;
    tone?: 'default' | 'danger';
    className?: string | false;
    ref?: React.Ref<HTMLButtonElement>;
}

const MessageActionButton = ({
    label,
    onClick,
    children,
    tone = 'default',
    className,
    ref,
}: MessageActionButtonProps) => (
    <Tooltip
        content={label}
        position="top"
        triggerClassName="inline-flex items-center"
    >
        <Button
            aria-label={label}
            className={cn(
                'h-7 w-7 rounded p-1 text-muted-foreground transition-colors',
                tone === 'danger'
                    ? 'hover:bg-danger/20 hover:text-danger'
                    : 'hover:bg-white/5 hover:text-foreground',
                className,
            )}
            ref={ref}
            size="sm"
            variant="ghost"
            onClick={onClick}
        >
            {children}
        </Button>
    </Tooltip>
);

interface MessageActionsProps {
    message: ProcessedChatMessage;
    canEdit: boolean;
    canDelete: boolean;
    canPin: boolean;
    canReact: boolean;
    showPicker: boolean;
    quickReactions?: QuickReactionEmoji[];
    onQuickReact?: (emoji: QuickReactionEmoji) => void;
    onReplyToMessage?: (message: ProcessedChatMessage) => void;
    onTogglePicker: () => void;
    onEdit: () => void;
    onDelete: () => void;
    onTogglePin: () => void;
    onToggleSticky: () => void;
    reactRef: React.RefObject<HTMLButtonElement | null>;
    onRetry?: () => void;
    onDiscard?: () => void;
}

export const MessageActions = React.memo(
    ({
        message,
        canEdit,
        canDelete,
        canPin,
        canReact,
        showPicker,
        quickReactions,
        onQuickReact,
        onReplyToMessage,
        onTogglePicker,
        onEdit,
        onDelete,
        onTogglePin,
        onToggleSticky,
        reactRef,
        onRetry,
        onDiscard,
    }: MessageActionsProps) => {
        if (message._pending === 'failed') {
            const discard = onDiscard ?? onDelete;
            return (
                <Box className="glass flex items-center gap-0.5 rounded border border-white/5 bg-background p-0.5 shadow-xl">
                    {onRetry ? (
                        <MessageActionButton
                            label="Try again"
                            onClick={onRetry}
                        >
                            <RefreshCw size={16} />
                        </MessageActionButton>
                    ) : null}
                    <MessageActionButton
                        className="text-danger"
                        label="Delete message"
                        tone="danger"
                        onClick={discard}
                    >
                        <Trash2 size={16} />
                    </MessageActionButton>
                </Box>
            );
        }

        const pinLabel = message.isPinned ? 'Unpin Message' : 'Pin Message';
        const stickyLabel = message.isSticky
            ? 'Unsticky Message'
            : 'Sticky Message';

        return (
            <Box className="glass flex items-center gap-0.5 rounded border border-white/5 bg-background p-0.5 shadow-xl max-md:hidden">
                {canReact && quickReactions && quickReactions.length > 0
                    ? quickReactions.map((quickReaction) => (
                          <MessageActionButton
                              className="shrink-0 p-0.5"
                              key={quickReaction.key}
                              label={quickReactionLabel(quickReaction)}
                              onClick={(): void => {
                                  onQuickReact?.(quickReaction);
                              }}
                          >
                              {quickReaction.emojiType === 'custom' ? (
                                  <img
                                      alt={quickReaction.name}
                                      className="h-5 w-5 object-contain"
                                      src={
                                          resolveApiUrl(
                                              quickReaction.imageUrl,
                                          ) || ''
                                      }
                                  />
                              ) : (
                                  <ParsedUnicodeEmoji
                                      className="top-0! h-5 w-5"
                                      content={quickReaction.emoji}
                                  />
                              )}
                          </MessageActionButton>
                      ))
                    : null}

                {onReplyToMessage ? (
                    <MessageActionButton
                        label="Reply"
                        onClick={(): void => {
                            onReplyToMessage(message);
                        }}
                    >
                        <CornerUpLeft size={16} />
                    </MessageActionButton>
                ) : null}

                {canReact ? (
                    <MessageActionButton
                        className={showPicker && 'bg-white/10 text-foreground'}
                        label="Add Reaction"
                        ref={reactRef}
                        onClick={onTogglePicker}
                    >
                        <SmilePlus size={16} />
                    </MessageActionButton>
                ) : null}

                {canEdit ? (
                    <MessageActionButton label="Edit Message" onClick={onEdit}>
                        <Edit size={16} />
                    </MessageActionButton>
                ) : null}

                {canPin && message.serverId && message.channelId ? (
                    <>
                        <MessageActionButton
                            className={message.isPinned && 'text-primary'}
                            label={pinLabel}
                            onClick={onTogglePin}
                        >
                            <Pin
                                className={cn(
                                    'h-3.5 w-3.5',
                                    message.isPinned && 'fill-primary',
                                )}
                            />
                        </MessageActionButton>
                        <MessageActionButton
                            className={message.isSticky && 'text-primary'}
                            label={stickyLabel}
                            onClick={onToggleSticky}
                        >
                            <StickyNote
                                className={cn(
                                    'h-3.5 w-3.5',
                                    message.isSticky && 'fill-primary',
                                )}
                            />
                        </MessageActionButton>
                    </>
                ) : null}

                {canDelete ? (
                    <MessageActionButton
                        label="Delete Message"
                        tone="danger"
                        onClick={onDelete}
                    >
                        <Trash2 size={16} />
                    </MessageActionButton>
                ) : null}
            </Box>
        );
    },
);

MessageActions.displayName = 'MessageActions';
