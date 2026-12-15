import React from 'react';

import { Hash, Volume2 } from 'lucide-react';

import type { Emoji } from '@/api/emojis/emojis.types';
import type { Channel, Role } from '@/api/servers/servers.types';
import type { User } from '@/api/users/users.types';
import { UserProfilePicture } from '@/features/users/UserProfilePicture';
import type { UserStatus } from '@/features/users/UserProfileStatusIndicator';
import { Box } from '@/ui/primitives/Box';
import { Text } from '@/ui/primitives/Text';
import { ICON_MAP } from '@/ui/utils/iconMap';
import { resolveApiUrl } from '@/utils/apiUrl';
import { cn } from '@/utils/cn';
import { resolveDisplayName } from '@/utils/displayName';
import { getSpriteStyle } from '@/utils/emoji';
import type { EmojiData } from '@/utils/emoji';
import { getRoleStyle } from '@/utils/roleColor';

export type SuggestionType =
    | 'user'
    | 'role'
    | 'emoji'
    | 'server-emoji'
    | 'everyone'
    | 'channel';

export interface UserSuggestion {
    type: 'user';
    user: User;
    /** Public per-server nickname (visible to everyone in that server). */
    nickname?: string;
    /** Private local nickname the current user has set for this contact. */
    localNickname?: string | null;
    status?: UserStatus;
}

export interface RoleSuggestion {
    type: 'role';
    role: Role;
}

export interface EmojiSuggestion {
    type: 'emoji';
    emoji: EmojiData;
}

export interface ServerEmojiSuggestion {
    type: 'server-emoji';
    emoji: Emoji;
}

export interface EveryoneSuggestion {
    type: 'everyone';
}

export interface ChannelSuggestion {
    type: 'channel';
    channel: Channel;
}

export type Suggestion =
    | UserSuggestion
    | RoleSuggestion
    | EmojiSuggestion
    | ServerEmojiSuggestion
    | EveryoneSuggestion
    | ChannelSuggestion;

interface AutocompleteSuggestionProps {
    suggestions: Suggestion[];
    selectedIndex: number;
    onSelect: (suggestion: Suggestion) => void;
    anchorElementRef?: React.RefObject<HTMLElement | null>;
}

export const AutocompleteSuggestion = ({
    suggestions,
    selectedIndex,
    onSelect,
    anchorElementRef,
}: AutocompleteSuggestionProps) => {
    const mobileMenuEdgeGap = 16;
    const [mobileMenuStyle, setMobileMenuStyle] =
        React.useState<React.CSSProperties>();

    React.useLayoutEffect((): (() => void) | undefined => {
        if (suggestions.length === 0) return;

        const updateMobileMenuStyle = (): void => {
            const anchorElement = anchorElementRef?.current;
            if (
                !anchorElement ||
                !globalThis.matchMedia('(max-width: 768px)').matches
            ) {
                setMobileMenuStyle(undefined);
                return;
            }

            const anchorRect = anchorElement.getBoundingClientRect();
            const visualViewport = window.visualViewport;
            const viewportLeft = visualViewport?.offsetLeft ?? 0;
            const viewportWidth = visualViewport?.width ?? window.innerWidth;

            setMobileMenuStyle({
                left: viewportLeft - anchorRect.left + mobileMenuEdgeGap,
                right: 'auto',
                width: viewportWidth - mobileMenuEdgeGap * 2,
            });
        };

        updateMobileMenuStyle();
        window.addEventListener('resize', updateMobileMenuStyle);
        window.visualViewport?.addEventListener(
            'resize',
            updateMobileMenuStyle,
        );
        window.visualViewport?.addEventListener(
            'scroll',
            updateMobileMenuStyle,
            { passive: true },
        );

        return (): void => {
            window.removeEventListener('resize', updateMobileMenuStyle);
            window.visualViewport?.removeEventListener(
                'resize',
                updateMobileMenuStyle,
            );
            window.visualViewport?.removeEventListener(
                'scroll',
                updateMobileMenuStyle,
            );
        };
    }, [anchorElementRef, suggestions.length]);

    if (suggestions.length === 0) return null;

    const resolvedMobileMenuStyle =
        suggestions.length === 0 ? undefined : mobileMenuStyle;

    return (
        <Box
            className="glass absolute right-0 bottom-full left-0 z-[var(--z-index-popover)] mx-4 mb-2 overflow-hidden rounded-lg border border-border-subtle bg-background shadow-lg backdrop-blur-md max-md:mx-0 max-md:rounded-none"
            style={resolvedMobileMenuStyle}
        >
            <Box className="scrollbar-thin max-h-72 overflow-y-auto p-1">
                {suggestions.map((suggestion, index) => (
                    <Box
                        className={`
                            flex cursor-pointer items-center gap-3 rounded-md px-3 py-1.5 transition-colors max-md:py-2.5
                            ${index === selectedIndex ? 'bg-primary/15 text-foreground' : 'hover:bg-white/5'}
                        `}
                        key={getSuggestionKey(suggestion)}
                        onMouseDown={(e: React.MouseEvent): void => {
                            e.preventDefault();
                            onSelect(suggestion);
                        }}
                    >
                        {suggestion.type === 'user' ? (
                            <>
                                <UserProfilePicture
                                    size="sm"
                                    src={suggestion.user.profilePicture}
                                    status={suggestion.status}
                                    username={suggestion.user.username}
                                />
                                <Box className="flex min-w-0 flex-col">
                                    <Text
                                        className={cn(
                                            'truncate text-sm font-bold',
                                            index === selectedIndex
                                                ? 'text-primary'
                                                : 'text-foreground',
                                        )}
                                    >
                                        {resolveDisplayName(
                                            suggestion.localNickname,
                                            suggestion.nickname,
                                            suggestion.user.displayName,
                                            suggestion.user.username,
                                        )}
                                    </Text>
                                    {suggestion.localNickname ||
                                    suggestion.nickname ||
                                    suggestion.user.displayName ? (
                                        <Text
                                            className="truncate"
                                            size="xs"
                                            variant="muted"
                                        >
                                            {suggestion.user.username.startsWith(
                                                '@',
                                            )
                                                ? suggestion.user.username
                                                : `@${suggestion.user.username}`}
                                        </Text>
                                    ) : null}
                                </Box>
                            </>
                        ) : null}
                        {suggestion.type === 'role' ? (
                            <>
                                <Box
                                    className="h-4 w-4 shrink-0 rounded-full border border-white/10"
                                    style={getRoleStyle(suggestion.role)}
                                />
                                <Text
                                    className={cn(
                                        'truncate text-sm font-bold',
                                        index === selectedIndex
                                            ? 'text-primary'
                                            : 'text-foreground',
                                    )}
                                >
                                    {suggestion.role.name.startsWith('@')
                                        ? suggestion.role.name
                                        : `@${suggestion.role.name}`}
                                </Text>
                            </>
                        ) : null}
                        {suggestion.type === 'emoji' ? (
                            <>
                                <Box className="h-6 w-6 shrink-0">
                                    <div
                                        style={getSpriteStyle(suggestion.emoji)}
                                    />
                                </Box>
                                <Text
                                    className={cn(
                                        'truncate text-sm font-bold',
                                        index === selectedIndex
                                            ? 'text-primary'
                                            : 'text-foreground',
                                    )}
                                >
                                    :{suggestion.emoji.short_name}:
                                </Text>
                            </>
                        ) : null}
                        {suggestion.type === 'server-emoji' ? (
                            <>
                                <Box className="h-6 w-6 shrink-0">
                                    <img
                                        alt={suggestion.emoji.name}
                                        className="h-full w-full object-contain"
                                        src={
                                            resolveApiUrl(
                                                suggestion.emoji.imageUrl,
                                            ) || ''
                                        }
                                    />
                                </Box>
                                <Text
                                    className={cn(
                                        'truncate text-sm font-bold',
                                        index === selectedIndex
                                            ? 'text-primary'
                                            : 'text-foreground',
                                    )}
                                >
                                    :{suggestion.emoji.name}:
                                </Text>
                            </>
                        ) : null}
                        {suggestion.type === 'channel' ? (
                            <>
                                <Box className="flex h-5 w-5 shrink-0 items-center justify-center text-muted-foreground">
                                    {(() => {
                                        const CustomIcon = suggestion.channel
                                            .icon
                                            ? ICON_MAP[suggestion.channel.icon]
                                            : null;
                                        const Icon =
                                            CustomIcon ||
                                            (suggestion.channel.type === 'voice'
                                                ? Volume2
                                                : Hash);
                                        return <Icon size={16} />;
                                    })()}
                                </Box>
                                <Text
                                    className={cn(
                                        'truncate text-sm font-bold',
                                        index === selectedIndex
                                            ? 'text-primary'
                                            : 'text-foreground',
                                    )}
                                >
                                    {suggestion.channel.name}
                                </Text>
                            </>
                        ) : null}
                        {suggestion.type === 'everyone' ? (
                            <>
                                <Box className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary">
                                    <Text
                                        className="text-[10px] text-white"
                                        weight="bold"
                                    >
                                        @
                                    </Text>
                                </Box>
                                <Text
                                    className={cn(
                                        'truncate text-sm font-bold',
                                        index === selectedIndex
                                            ? 'text-primary'
                                            : 'text-foreground',
                                    )}
                                >
                                    @everyone
                                </Text>
                            </>
                        ) : null}
                    </Box>
                ))}
            </Box>
        </Box>
    );
};

const getSuggestionKey = (suggestion: Suggestion): string => {
    switch (suggestion.type) {
        case 'user': {
            return `user-${suggestion.user.id}`;
        }
        case 'role': {
            return `role-${suggestion.role.id}`;
        }
        case 'emoji': {
            return `emoji-${suggestion.emoji.short_name}`;
        }
        case 'server-emoji': {
            return `server-emoji-${suggestion.emoji.id}`;
        }
        case 'everyone': {
            return 'everyone';
        }
        case 'channel': {
            return `channel-${suggestion.channel.id}`;
        }
    }
};
