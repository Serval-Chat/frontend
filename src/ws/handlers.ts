import type { Dispatch } from '@reduxjs/toolkit';
import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import { chatApi } from '@/api/chat/chat.api';
import { CHAT_QUERY_KEYS } from '@/api/chat/chat.queries';
import type { ChatMessage } from '@/api/chat/chat.types';
import { frequentlyUsedEmojisKeys } from '@/api/frequentlyUsedEmojis/frequentlyUsedEmojis.queries';
import type { FrequentlyUsedEmojiEntry } from '@/api/frequentlyUsedEmojis/frequentlyUsedEmojis.types';
import {
    FRIENDS_QUERY_KEY,
    FRIEND_PROFILES_QUERY_KEY,
    FRIEND_REQUESTS_QUERY_KEY,
} from '@/api/friends/friends.queries';
import type { Friend } from '@/api/friends/friends.types';
import { COMMANDS_QUERY_KEYS } from '@/api/interactions/interactions.queries';
import type { PingNotification } from '@/api/pings/pings.types';
import { serversApi } from '@/api/servers/servers.api';
import { SERVERS_QUERY_KEYS } from '@/api/servers/servers.queries';
import type {
    Channel,
    Server,
    ServerMember,
} from '@/api/servers/servers.types';
import type {
    User,
    UserSettings,
    UsernameFont,
    UsernameGlow,
    UsernameGradient,
} from '@/api/users/users.types';
import { showInAppNotification } from '@/app/notifications/inAppNotifications';
import type { RootState } from '@/store';
import {
    setBackendInstanceId,
    setOnlineUsers,
    setUserOffline,
    setUserOnline,
    updatePresenceStatus,
    updateUserStatusByUsername,
} from '@/store/slices/presenceSlice';
import {
    incrementServerPing,
    setDmUnread,
    setServerUnread,
    setUnreadDms,
    setUnreadServers,
} from '@/store/slices/unreadSlice';
import {
    addVoiceParticipant,
    clearUserFromAllVoiceChannels,
    removeVoiceParticipant,
    setVoiceParticipants,
    setVoiceUserState,
} from '@/store/slices/voiceSlice';
import type { ProcessedChatMessage } from '@/types/chat.ui';
import { getValidMessageInteraction } from '@/ui/utils/chat';
import { audioPipeline } from '@/utils/audio/AudioPipeline';
import type { SoundChoice } from '@/utils/audio/NotificationSoundManager';
import {
    getDefaultSoundNormalizationGain,
    getDefaultSoundUrl,
} from '@/utils/audio/defaultNotificationSounds';
import { cacheSound, pruneSoundCache } from '@/utils/soundCache';

import { wsClient } from './client';
import {
    type ICategoriesReorderedEvent,
    type ICategoryDeletedEvent,
    type ICategoryEvent,
    type IChannelDeletedEvent,
    type IChannelEvent,
    type IChannelsReorderedEvent,
    type ICommandsUpdatedEvent,
    type IDisplayNameUpdatedEvent,
    type IEmojiCreatedEvent,
    type IEmojiDeletedEvent,
    type IEmojiUpdatedEvent,
    type IInteractionResponseServerEvent,
    type IMemberAddedEvent,
    type IMemberRemovedEvent,
    type IMemberUpdatedEvent,
    type IMentionEvent,
    type IMessageDm,
    type IMessageServer,
    type IOwnershipTransferredEvent,
    type IPermissionsUpdatedEvent,
    type IPresenceStatusUpdatedEvent,
    type IPresenceSyncEvent,
    type IRoleDeletedEvent,
    type IRoleEvent,
    type IRolesReorderedEvent,
    type IServerBannerUpdatedEvent,
    type IServerIconUpdatedEvent,
    type IServerJoinedEvent,
    type IServerUpdatedEvent,
    type IStatusUpdatedEvent,
    type IUserBannerUpdatedEvent,
    type IUserJoinedVoiceEvent,
    type IUserLeftVoiceEvent,
    type IUserOfflineEvent,
    type IUserOnlineEvent,
    type IUserUpdatedEvent,
    type IVoiceJoinedEvent,
    type IVoiceStateUpdatedEvent,
    type IWarningEvent,
    type IWsAuthenticatedEvent,
    type IWsErrorEvent,
    WsEvents,
} from './events';

let soundQueue: number[] = [];
const shownInAppNotificationIds = new Set<string>();

interface IChannelUnreadUpdatedEvent {
    serverId: string;
    channelId: string;
    lastMessageAt?: string | null;
    lastReadAt?: string;
    senderId?: string;
}

const mergeIfChanged = <T extends object>(item: T, patch: Partial<T>): T => {
    const record = item as Record<string, unknown>;
    for (const [key, value] of Object.entries(patch)) {
        if (record[key] !== value) {
            return { ...item, ...patch };
        }
    }

    return item;
};

const updateCachedFriend = <T extends Friend | User>(
    old: T[] | undefined,
    friendId: string,
    update: (friend: T) => T,
): T[] | undefined => {
    if (!old) return old;

    let changed = false;
    const next = old.map((friend): T => {
        if (friend.id !== friendId) return friend;
        const updated = update(friend);
        if (updated !== friend) changed = true;
        return updated;
    });

    return changed ? next : old;
};

export const addMessageToInfiniteCache = (
    queryClient: QueryClient,
    queryKey: readonly unknown[],
    newMessage: ChatMessage,
): void => {
    queryClient.setQueryData<InfiniteData<ChatMessage[]>>(
        queryKey,
        (oldData): InfiniteData<ChatMessage[]> | undefined => {
            if (!oldData) return oldData;

            const firstPage = oldData.pages[0] || [];
            if (firstPage.some((msg): boolean => msg.id === newMessage.id)) {
                return oldData;
            }

            return {
                ...oldData,
                pages: [[...firstPage, newMessage], ...oldData.pages.slice(1)],
            };
        },
    );
};

const convertDmToChatMessage = (message: IMessageDm): ChatMessage => ({
    id: message.id ?? message.messageId,
    type: message.type,
    variant: message.variant,
    text: message.text,
    createdAt: message.createdAt,
    senderId: message.senderId,
    senderProfilePicture:
        message.senderProfilePicture ??
        getStringField(message, [
            'senderAvatarUrl',
            'senderAvatarURL',
            'senderAvatar',
            'avatarUrl',
            'avatarURL',
            'avatar',
            'profilePicture',
        ]),
    receiverId: message.receiverId,
    replyToId: message.replyToId,
    repliedTo: message.repliedTo,
    isEdited: message.isEdited,
    isPinned: message.isPinned,
    isSticky: message.isSticky,
    isWebhook: message.isWebhook,
    stickerId: message.stickerId,
    poll: message.poll,
    embeds: message.embeds,
    attachments: message.attachments,
    reactions: message.reactions,
    interaction: null,
    senderIsBot: message.senderIsBot,
});

const convertServerMessageToChatMessage = (
    message: IMessageServer,
): ChatMessage => ({
    id: message.id ?? message.messageId,
    type: message.type,
    variant: message.variant,
    referencedMessageId: message.referencedMessageId,
    specialUser: message.specialUser,
    text: message.text,
    createdAt: message.createdAt,
    senderId: message.senderId,
    serverId: message.serverId,
    channelId: message.channelId,
    replyToId: message.replyToId,
    senderProfilePicture:
        message.senderProfilePicture ??
        getStringField(message, [
            'senderAvatarUrl',
            'senderAvatarURL',
            'senderAvatar',
            'avatarUrl',
            'avatarURL',
            'avatar',
            'profilePicture',
        ]),
    isEdited: message.isEdited,
    isPinned: message.isPinned,
    isSticky: message.isSticky,
    isWebhook: message.isWebhook,
    webhookUsername: message.webhookUsername,
    webhookAvatarUrl: message.webhookAvatarUrl,
    embeds: message.embeds,
    attachments: message.attachments,
    reactions: message.reactions,
    interaction: getValidMessageInteraction(
        message.interaction
            ? {
                  command: message.interaction.command,
                  options: message.interaction.options as NonNullable<
                      ChatMessage['interaction']
                  >['options'],
                  user: message.interaction.user,
              }
            : null,
    ),
    stickerId: message.stickerId,
    poll: message.poll,
    senderIsBot: message.senderIsBot,
});

const nextShuffledDefaultSoundIndex = (): number => {
    if (soundQueue.length === 0) {
        soundQueue = Array.from({ length: 12 }, (_, i): number => i + 1);
        for (let i = soundQueue.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [soundQueue[i], soundQueue[j]] = [soundQueue[j]!, soundQueue[i]!];
        }
    }
    return soundQueue.pop()!;
};

const playNotificationSound = (queryClient: QueryClient): void => {
    // Run asynchronously to allow for better stacking and prevent blocking WS handlers
    setTimeout((): void => {
        if (typeof Audio === 'undefined') return;

        const me = queryClient.getQueryData<User>(['me']);
        const settings = me?.settings;
        const customSounds = settings?.notificationSounds || [];
        const enabledCustomSounds = customSounds.filter(
            (s): boolean => s.enabled,
        );
        const useDefault = settings?.useDefaultSounds !== false;
        const masterVolume = settings?.notificationVolume ?? 1;

        let choice: SoundChoice | null = null;

        if (enabledCustomSounds.length > 0) {
            const randomIndex = Math.floor(
                Math.random() *
                    (enabledCustomSounds.length + (useDefault ? 1 : 0)),
            );
            if (randomIndex < enabledCustomSounds.length) {
                const sound = enabledCustomSounds[randomIndex];
                if (sound) {
                    choice = {
                        url: sound.url,
                        normalizationGain: sound.normalizationGain ?? 1,
                        soundVolume: sound.volume ?? 1,
                    };
                }
            } else {
                const soundIndex = nextShuffledDefaultSoundIndex();
                choice = {
                    url: getDefaultSoundUrl(soundIndex),
                    normalizationGain:
                        getDefaultSoundNormalizationGain(soundIndex),
                    soundVolume: 1,
                };
            }
        } else if (useDefault) {
            const soundIndex = nextShuffledDefaultSoundIndex();
            choice = {
                url: getDefaultSoundUrl(soundIndex),
                normalizationGain: getDefaultSoundNormalizationGain(soundIndex),
                soundVolume: 1,
            };
        } else {
            return;
        }

        if (!choice) return;
        audioPipeline.play(
            choice.url,
            choice.normalizationGain,
            masterVolume,
            choice.soundVolume,
        );
    }, 0);
};

const normalizeNotificationText = (text: string | undefined): string => {
    const normalized = (text ?? '').replaceAll(/\s+/g, ' ').trim();
    if (!normalized) return 'Sent an attachment or embed.';
    return normalized;
};

const getStringField = (
    value: unknown,
    fields: readonly string[],
): string | undefined => {
    if (!value || typeof value !== 'object') return undefined;
    const record = value as Record<string, unknown>;

    for (const field of fields) {
        const fieldValue = record[field];
        if (typeof fieldValue === 'string' && fieldValue.trim()) {
            return fieldValue;
        }
    }

    return undefined;
};

const resolveNotificationProfilePicture = (
    queryClient: QueryClient,
    message: ChatMessage,
): string | undefined => {
    const cachedUser = queryClient.getQueryData<User>([
        'user',
        message.senderId,
    ]);
    if (cachedUser?.profilePicture) return cachedUser.profilePicture;

    const friendProfiles =
        queryClient.getQueryData<User[]>(FRIEND_PROFILES_QUERY_KEY) ?? [];
    const friendProfile = friendProfiles.find(
        (friend): boolean => friend.id === message.senderId,
    );
    if (friendProfile?.profilePicture) return friendProfile.profilePicture;

    const friends = queryClient.getQueryData<Friend[]>(FRIENDS_QUERY_KEY) ?? [];
    const friend = friends.find(
        (friendItem): boolean => friendItem.id === message.senderId,
    );
    if (friend?.profilePicture) return friend.profilePicture;

    if (message.serverId) {
        const members =
            queryClient.getQueryData<ServerMember[]>(
                SERVERS_QUERY_KEYS.members(message.serverId),
            ) ?? [];
        const member = members.find(
            (serverMember): boolean => serverMember.userId === message.senderId,
        );
        if (member?.user?.profilePicture) return member.user.profilePicture;
    }

    return (
        message.senderProfilePicture ??
        getStringField(message, [
            'senderAvatarUrl',
            'senderAvatarURL',
            'senderAvatar',
            'avatarUrl',
            'avatarURL',
            'avatar',
            'profilePicture',
        ])
    );
};

const resolveNotificationUserExtras = (
    queryClient: QueryClient,
    message: ChatMessage,
): Pick<
    User,
    'displayName' | 'usernameFont' | 'usernameGradient' | 'usernameGlow'
> => {
    const cachedUser = queryClient.getQueryData<User>([
        'user',
        message.senderId,
    ]);
    if (cachedUser) {
        return {
            displayName: cachedUser.displayName,
            usernameFont: cachedUser.usernameFont,
            usernameGradient: cachedUser.usernameGradient,
            usernameGlow: cachedUser.usernameGlow,
        };
    }

    const friendProfiles =
        queryClient.getQueryData<User[]>(FRIEND_PROFILES_QUERY_KEY) ?? [];
    const friendProfile = friendProfiles.find(
        (u): boolean => u.id === message.senderId,
    );
    if (friendProfile) {
        return {
            displayName: friendProfile.displayName,
            usernameFont: friendProfile.usernameFont,
            usernameGradient: friendProfile.usernameGradient,
            usernameGlow: friendProfile.usernameGlow,
        };
    }

    if (message.serverId) {
        const members =
            queryClient.getQueryData<ServerMember[]>(
                SERVERS_QUERY_KEYS.members(message.serverId),
            ) ?? [];
        const member = members.find(
            (m): boolean => m.userId === message.senderId,
        );
        if (member?.user) {
            return {
                displayName: member.user.displayName,
                usernameFont: member.user.usernameFont,
                usernameGradient: member.user.usernameGradient,
                usernameGlow: member.user.usernameGlow,
            };
        }
    }

    const friends = queryClient.getQueryData<Friend[]>(FRIENDS_QUERY_KEY) ?? [];
    const friend = friends.find((f): boolean => f.id === message.senderId);
    if (friend) {
        return { displayName: friend.displayName };
    }

    return {};
};

const buildNotificationUser = ({
    id,
    username,
    displayName,
    profilePicture,
    usernameFont,
    usernameGradient,
    usernameGlow,
}: {
    id: string;
    username?: string;
    displayName?: string | null;
    profilePicture?: string | null;
    usernameFont?: UsernameFont;
    usernameGradient?: UsernameGradient;
    usernameGlow?: UsernameGlow;
}): User => ({
    id,
    login: username || 'Unknown',
    username: username || 'Unknown',
    displayName: displayName ?? username ?? 'Unknown',
    profilePicture: profilePicture ?? undefined,
    usernameFont,
    usernameGradient,
    usernameGlow,
    createdAt: new Date(),
});

const buildNotificationMessage = (
    queryClient: QueryClient,
    message: ChatMessage,
    username?: string,
): ProcessedChatMessage => {
    const extras = resolveNotificationUserExtras(queryClient, message);
    return {
        ...message,
        id:
            message.id ||
            `notification-${message.senderId}-${message.createdAt}`,
        text: message.text ?? '',
        createdAt: message.createdAt || new Date().toISOString(),
        stickerId: message.stickerId ?? null,
        isEdited: message.isEdited ?? false,
        isPinned: message.isPinned ?? false,
        isSticky: message.isSticky ?? false,
        isWebhook: message.isWebhook ?? false,
        embeds: message.embeds ?? [],
        attachments: message.attachments ?? [],
        reactions: message.reactions ?? [],
        interaction: message.interaction ?? null,
        poll: message.poll ?? null,
        senderIsBot: message.senderIsBot ?? false,
        user: buildNotificationUser({
            id: message.senderId,
            username,
            displayName: extras.displayName,
            profilePicture: resolveNotificationProfilePicture(
                queryClient,
                message,
            ),
            usernameFont: extras.usernameFont,
            usernameGradient: extras.usernameGradient,
            usernameGlow: extras.usernameGlow,
        }),
    };
};

const showDedupedInAppNotification = ({
    id,
    kind,
    title,
    serverIcon,
    serverName,
    chatMessage,
    message,
}: {
    id: string;
    kind: 'dm' | 'mention';
    title: string;
    serverIcon?: string;
    serverName?: string;
    chatMessage: ProcessedChatMessage;
    message: string;
}): void => {
    if (shownInAppNotificationIds.has(id)) return;
    shownInAppNotificationIds.add(id);

    if (shownInAppNotificationIds.size > 200) {
        const first = shownInAppNotificationIds.values().next().value;
        if (first) shownInAppNotificationIds.delete(first);
    }

    showInAppNotification({
        id,
        kind,
        chatMessage,
        serverIcon,
        serverName,
        title,
        message,
        type: 'info',
    });
};

const syncSoundCache = (user: User | undefined): void => {
    const sounds = user?.settings?.notificationSounds;
    if (!sounds) return;
    const urls = sounds.map((s): string => s.url);
    void pruneSoundCache(urls);
    for (const url of urls) {
        void cacheSound(url);
    }
};

/**
 * @description Global WS handlers
 */
export const setupGlobalWsHandlers = (
    queryClient: QueryClient,
    dispatch: Dispatch,
    getState?: () => RootState,
): (() => void) => {
    const me = queryClient.getQueryData<User>(['me']);
    syncSoundCache(me);
    let currentUser: { id: string; username: string } | null = me
        ? { id: me.id, username: me.username }
        : null;

    const cleanups: (() => void)[] = [];

    const isReadingChannel = (
        serverId?: string,
        channelId?: string,
    ): boolean => {
        if (!serverId || !channelId || !getState) return false;
        if (!document.hasFocus()) return false;

        const { nav } = getState();
        const isSelectedChannel =
            nav.selectedServerId === serverId &&
            nav.selectedChannelId === channelId;
        if (isSelectedChannel) return true;

        return Object.values(nav.splitView).some(
            (conversation): boolean =>
                conversation?.type === 'channel' &&
                conversation.serverId === serverId &&
                conversation.channelId === channelId,
        );
    };

    const isReadingDm = (friendId: string): boolean => {
        if (!getState) return false;
        if (!document.hasFocus()) return false;

        const { nav } = getState();
        if (nav.selectedFriendId === friendId) return true;

        return Object.values(nav.splitView).some(
            (conversation): boolean =>
                conversation?.type === 'dm' &&
                conversation.friendId === friendId,
        );
    };

    cleanups.push(
        wsClient.on<IWsErrorEvent>(WsEvents.ERROR, (payload): void => {
            console.error(
                '[WS] Global Error:',
                payload.code,
                payload.details?.message,
            );
        }),
    );

    cleanups.push(
        wsClient.on<IWsAuthenticatedEvent>(
            WsEvents.AUTHENTICATED,
            (payload): void => {
                if (payload.user) {
                    currentUser = {
                        id: payload.user.id,
                        username: payload.user.username,
                    };
                    dispatch(
                        setUserOnline({
                            userId: payload.user.id,
                            username: payload.user.username,
                            status: undefined,
                            presenceStatus: queryClient.getQueryData<User>([
                                'me',
                            ])?.presenceStatus,
                        }),
                    );
                    dispatch(setBackendInstanceId(payload.instanceId));
                    serversApi
                        .getUnreadStatus()
                        .then((unreadMap): void => {
                            dispatch(setUnreadServers(unreadMap));
                        })
                        .catch((): void => {});

                    chatApi
                        .getUnreadCounts()
                        .then((counts): void => {
                            dispatch(setUnreadDms(counts));
                        })
                        .catch((): void => {});

                    void queryClient.invalidateQueries({ queryKey: ['me'] });
                    void queryClient.invalidateQueries({
                        queryKey: SERVERS_QUERY_KEYS.list,
                    });
                    void queryClient.invalidateQueries({
                        queryKey: FRIENDS_QUERY_KEY,
                    });
                    void queryClient.invalidateQueries({
                        queryKey: FRIEND_PROFILES_QUERY_KEY,
                    });
                    void queryClient.invalidateQueries({
                        queryKey: FRIEND_REQUESTS_QUERY_KEY,
                    });
                    void queryClient.invalidateQueries({
                        queryKey: CHAT_QUERY_KEYS.allMessages,
                    });
                }
            },
        ),
    );

    cleanups.push(
        wsClient.on<{ serverId: string; hasUnread: boolean }>(
            WsEvents.SERVER_UNREAD_UPDATED,
            (payload): void => {
                dispatch(
                    setServerUnread({
                        serverId: payload.serverId,
                        unread: payload.hasUnread,
                    }),
                );
            },
        ),
    );

    cleanups.push(
        wsClient.on<{ peerId: string; count: number }>(
            WsEvents.DM_UNREAD_UPDATED,
            (payload): void => {
                dispatch(
                    setDmUnread({
                        userId: payload.peerId,
                        count: payload.count,
                    }),
                );
            },
        ),
    );

    cleanups.push(
        wsClient.on<IChannelUnreadUpdatedEvent>(
            WsEvents.CHANNEL_UNREAD_UPDATED,
            (payload): void => {
                queryClient.setQueryData<Channel[]>(
                    SERVERS_QUERY_KEYS.channels(payload.serverId),
                    (oldChannels): Channel[] | undefined => {
                        if (!oldChannels) return oldChannels;
                        return oldChannels.map(
                            (channel): Channel =>
                                channel.id === payload.channelId
                                    ? {
                                          ...channel,
                                          lastMessageAt:
                                              payload.lastMessageAt == null
                                                  ? channel.lastMessageAt
                                                  : payload.lastMessageAt,
                                          lastReadAt:
                                              payload.lastReadAt ??
                                              channel.lastReadAt,
                                      }
                                    : channel,
                        );
                    },
                );

                if (payload.lastMessageAt) {
                    void queryClient.invalidateQueries({
                        queryKey: CHAT_QUERY_KEYS.channelMessages(
                            payload.serverId,
                            payload.channelId,
                            null,
                        ),
                    });
                }
            },
        ),
    );

    cleanups.push(
        wsClient.on<IMessageDm>(WsEvents.MESSAGE_DM, (payload): void => {
            addMessageToInfiniteCache(
                queryClient,
                CHAT_QUERY_KEYS.userMessages(payload.senderId),
                convertDmToChatMessage(payload),
            );
            addMessageToInfiniteCache(
                queryClient,
                CHAT_QUERY_KEYS.userMessages(payload.receiverId),
                convertDmToChatMessage(payload),
            );

            if (
                !payload.type &&
                payload.senderId !== currentUser?.id &&
                !isReadingDm(payload.senderId)
            ) {
                playNotificationSound(queryClient);
                showDedupedInAppNotification({
                    id: `dm-${payload.id ?? payload.messageId}`,
                    kind: 'dm',
                    title: '',
                    chatMessage: buildNotificationMessage(
                        queryClient,
                        convertDmToChatMessage(payload),
                        payload.senderUsername,
                    ),
                    message: normalizeNotificationText(payload.text),
                });
            }
        }),
    );

    cleanups.push(
        wsClient.on<IMessageServer>(
            WsEvents.MESSAGE_SERVER,
            (payload): void => {
                addMessageToInfiniteCache(
                    queryClient,
                    CHAT_QUERY_KEYS.channelMessages(
                        payload.serverId,
                        payload.channelId,
                        null,
                    ),
                    convertServerMessageToChatMessage(payload),
                );
            },
        ),
    );

    cleanups.push(
        wsClient.on<IInteractionResponseServerEvent>(
            WsEvents.INTERACTION_RESPONSE_SERVER,
            (payload): void => {
                if (!currentUser) return;

                const dummyMessage: ChatMessage = {
                    id: `ephemeral-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
                    serverId: payload.serverId,
                    channelId: payload.channelId,
                    text: payload.text,
                    createdAt: new Date().toISOString(),
                    senderId: payload.senderId ?? currentUser.id,
                    senderUsername: payload.senderUsername,
                    senderProfilePicture: payload.senderProfilePicture,
                    senderIsBot: payload.senderIsBot ?? false,
                    isEdited: false,
                    isPinned: false,
                    isSticky: false,
                    isWebhook: false,
                    embeds: payload.embeds ?? [],
                    components: payload.components ?? [],
                    attachments: [],
                    reactions: [],
                    interaction: null,
                    poll: null,
                    stickerId: null,
                    isEphemeral: true,
                    invocationId: payload.invocationId,
                };

                addMessageToInfiniteCache(
                    queryClient,
                    CHAT_QUERY_KEYS.channelMessages(
                        payload.serverId,
                        payload.channelId,
                        null,
                    ),
                    dummyMessage,
                );
            },
        ),
    );

    cleanups.push(
        wsClient.on<IMentionEvent>(WsEvents.MENTION, (payload): void => {
            if (payload.type !== 'mention') {
                return;
            }

            if (
                payload.senderId !== currentUser?.id &&
                !isReadingChannel(payload.serverId, payload.channelId)
            ) {
                const servers = queryClient.getQueryData<Server[]>(
                    SERVERS_QUERY_KEYS.list,
                );
                const server = payload.serverId
                    ? servers?.find(
                          (candidate): boolean =>
                              candidate.id === payload.serverId,
                      )
                    : undefined;
                playNotificationSound(queryClient);
                showDedupedInAppNotification({
                    id: `mention-${payload.message.messageId}`,
                    kind: 'mention',
                    title: server
                        ? `${payload.sender} mentioned you in ${server.name}`
                        : '',
                    serverIcon: server?.icon,
                    serverName: server?.name,
                    chatMessage: buildNotificationMessage(
                        queryClient,
                        'serverId' in payload.message &&
                            !!payload.message.serverId
                            ? convertServerMessageToChatMessage(payload.message)
                            : convertDmToChatMessage(
                                  payload.message as IMessageDm,
                              ),
                        payload.sender,
                    ),
                    message: normalizeNotificationText(payload.message.text),
                });
            }

            const newPing: PingNotification = {
                id: payload.pingId ?? payload.message.messageId,
                type: 'mention',
                sender: payload.sender,
                senderId: payload.senderId,
                serverId: payload.serverId,
                channelId: payload.channelId,
                message: {
                    messageId: payload.message.messageId,
                    text: payload.message.text,
                    createdAt: payload.message.createdAt,
                },
                timestamp: Date.now(),
            };

            let inserted = false;
            queryClient.setQueryData<{ pings: PingNotification[] }>(
                ['pings'],
                (old): { pings: PingNotification[] } => {
                    if (!old) {
                        inserted = true;
                        return { pings: [newPing] };
                    }

                    const isDuplicate = old.pings.some(
                        (p): boolean =>
                            p.id === newPing.id ||
                            (p.type === 'mention' &&
                                p.message.messageId ===
                                    payload.message.messageId),
                    );
                    if (isDuplicate) return old;

                    inserted = true;
                    return {
                        ...old,
                        pings: [newPing, ...old.pings],
                    };
                },
            );

            if (inserted && payload.serverId) {
                dispatch(incrementServerPing({ serverId: payload.serverId }));
            }
        }),
    );

    cleanups.push(
        wsClient.on<{ sounds: UserSettings['notificationSounds'] }>(
            'notification_sounds_updated',
            (payload): void => {
                queryClient.setQueryData<User>(['me'], (old) => {
                    if (!old) return old;
                    return {
                        ...old,
                        settings: {
                            ...old.settings,
                            notificationSounds: payload.sounds,
                        },
                    };
                });
                const updatedMe = queryClient.getQueryData<User>(['me']);
                syncSoundCache(updatedMe);
            },
        ),
    );

    cleanups.push(
        wsClient.on<{
            userId: string;
            settings?: UserSettings;
            activeMute?: User['activeMute'];
            decorationId?: string | null;
            frequentlyUsedEmojis?: FrequentlyUsedEmojiEntry[];
        }>(WsEvents.USER_UPDATED, (payload): void => {
            if (payload.userId === currentUser?.id) {
                queryClient.setQueryData<User>(['me'], (old) => {
                    if (!old) return old;
                    return {
                        ...old,
                        ...(payload.settings === undefined
                            ? {}
                            : {
                                  settings: {
                                      ...old.settings,
                                      ...payload.settings,
                                  },
                              }),
                        ...(Object.prototype.hasOwnProperty.call(
                            payload,
                            'activeMute',
                        )
                            ? { activeMute: payload.activeMute ?? null }
                            : {}),
                        ...(Object.prototype.hasOwnProperty.call(
                            payload,
                            'decorationId',
                        )
                            ? {
                                  decorationId:
                                      payload.decorationId ?? undefined,
                              }
                            : {}),
                    };
                });
                if (
                    Object.prototype.hasOwnProperty.call(payload, 'activeMute')
                ) {
                    void queryClient.invalidateQueries({
                        queryKey: ['me'],
                    });
                }
                if (payload.frequentlyUsedEmojis !== undefined) {
                    queryClient.setQueryData(
                        frequentlyUsedEmojisKeys.all,
                        payload.frequentlyUsedEmojis,
                    );
                }
                const updatedMe = queryClient.getQueryData<User>(['me']);
                syncSoundCache(updatedMe);
            }
        }),
    );

    const upsertFriendAtTop = (friend: Friend): void => {
        for (const queryKey of [FRIENDS_QUERY_KEY, FRIEND_PROFILES_QUERY_KEY]) {
            queryClient.setQueriesData<Friend[]>(
                { queryKey },
                (old): Friend[] | undefined => {
                    if (!old) return old;
                    return [
                        friend,
                        ...old.filter(
                            (cachedFriend): boolean =>
                                cachedFriend.id !== friend.id,
                        ),
                    ];
                },
            );
        }
    };

    const removeFriendFromCaches = (friendId: string): void => {
        for (const queryKey of [FRIENDS_QUERY_KEY, FRIEND_PROFILES_QUERY_KEY]) {
            queryClient.setQueriesData<Friend[]>(
                { queryKey },
                (old): Friend[] | undefined => {
                    if (!old) return old;
                    return old.filter(
                        (friend): boolean => friend.id !== friendId,
                    );
                },
            );
        }
    };

    const upsertChannel = (channel: Channel): void => {
        queryClient.setQueriesData<Channel[]>(
            { queryKey: SERVERS_QUERY_KEYS.channels(channel.serverId) },
            (old): Channel[] | undefined => {
                if (!old) return old;
                return [
                    ...old.filter(
                        (cachedChannel): boolean =>
                            cachedChannel.id !== channel.id,
                    ),
                    channel,
                ].sort((a, b): number => a.position - b.position);
            },
        );
    };

    cleanups.push(
        wsClient.on<{ friend?: Friend }>(
            WsEvents.FRIEND_ADDED,
            (payload): void => {
                if (payload.friend) {
                    upsertFriendAtTop(payload.friend);
                }
                void queryClient.invalidateQueries({
                    queryKey: FRIENDS_QUERY_KEY,
                });
                void queryClient.invalidateQueries({
                    queryKey: FRIEND_PROFILES_QUERY_KEY,
                });
                void queryClient.invalidateQueries({
                    queryKey: FRIEND_REQUESTS_QUERY_KEY,
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<{ userId?: string }>(
            WsEvents.FRIEND_REMOVED,
            (payload): void => {
                if (payload.userId) {
                    removeFriendFromCaches(payload.userId);
                }
                void queryClient.invalidateQueries({
                    queryKey: FRIENDS_QUERY_KEY,
                });
                void queryClient.invalidateQueries({
                    queryKey: FRIEND_PROFILES_QUERY_KEY,
                });
                void queryClient.invalidateQueries({
                    queryKey: FRIEND_REQUESTS_QUERY_KEY,
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<{ friendId: string; isPinned: boolean }>(
            WsEvents.FRIEND_PIN_UPDATED,
            (payload): void => {
                for (const queryKey of [
                    FRIENDS_QUERY_KEY,
                    FRIEND_PROFILES_QUERY_KEY,
                ]) {
                    queryClient.setQueriesData<Friend[]>(
                        { queryKey },
                        (old): Friend[] | undefined =>
                            old?.map(
                                (f): Friend =>
                                    f.id === payload.friendId
                                        ? {
                                              ...f,
                                              isPinned: payload.isPinned,
                                          }
                                        : f,
                            ),
                    );
                }
            },
        ),
    );

    cleanups.push(
        wsClient.on<{ friendId: string; nickname: string | null }>(
            WsEvents.FRIEND_NICKNAME_UPDATED,
            (payload): void => {
                queryClient.setQueriesData<Friend[]>(
                    { queryKey: FRIENDS_QUERY_KEY },
                    (old): Friend[] | undefined =>
                        old?.map(
                            (f): Friend =>
                                f.id === payload.friendId
                                    ? { ...f, nickname: payload.nickname }
                                    : f,
                        ),
                );
            },
        ),
    );

    cleanups.push(
        wsClient.on(WsEvents.INCOMING_REQUEST_ADDED, (): void => {
            void queryClient.invalidateQueries({ queryKey: FRIENDS_QUERY_KEY });
            void queryClient.invalidateQueries({
                queryKey: FRIEND_REQUESTS_QUERY_KEY,
            });
        }),
    );

    cleanups.push(
        wsClient.on(WsEvents.INCOMING_REQUEST_REMOVED, (): void => {
            void queryClient.invalidateQueries({ queryKey: FRIENDS_QUERY_KEY });
            void queryClient.invalidateQueries({
                queryKey: FRIEND_REQUESTS_QUERY_KEY,
            });
        }),
    );

    cleanups.push(
        wsClient.on<IPresenceSyncEvent>(
            WsEvents.PRESENCE_SYNC,
            (payload): void => {
                const onlineUsers = [...payload.online];

                if (
                    currentUser &&
                    !onlineUsers.some(
                        (u): boolean => u.userId === currentUser!.id,
                    )
                ) {
                    onlineUsers.push({
                        userId: currentUser.id,
                        username: currentUser.username,
                        status: undefined,
                        presenceStatus: queryClient.getQueryData<User>(['me'])
                            ?.presenceStatus,
                    });
                }

                dispatch(setOnlineUsers(onlineUsers));
            },
        ),
    );

    cleanups.push(
        wsClient.on<IUserOnlineEvent>(WsEvents.USER_ONLINE, (payload): void => {
            dispatch(setUserOnline(payload));
        }),
    );

    cleanups.push(
        wsClient.on<IUserOfflineEvent>(
            WsEvents.USER_OFFLINE,
            (payload): void => {
                dispatch(setUserOffline(payload));
                dispatch(clearUserFromAllVoiceChannels(payload.userId));
            },
        ),
    );

    cleanups.push(
        wsClient.on<IUserJoinedVoiceEvent>(
            WsEvents.USER_JOINED_VOICE,
            (payload): void => {
                dispatch(
                    addVoiceParticipant({
                        channelId: payload.channelId,
                        userId: payload.userId,
                    }),
                );
            },
        ),
    );

    cleanups.push(
        wsClient.on<IUserLeftVoiceEvent>(
            WsEvents.USER_LEFT_VOICE,
            (payload): void => {
                dispatch(
                    removeVoiceParticipant({
                        channelId: payload.channelId,
                        userId: payload.userId,
                    }),
                );
            },
        ),
    );

    cleanups.push(
        wsClient.on<IVoiceJoinedEvent>(
            WsEvents.VOICE_JOINED,
            (payload): void => {
                dispatch(
                    setVoiceParticipants({
                        channelId: payload.channelId,
                        userIds: payload.participants ?? [],
                    }),
                );
                if (payload.voiceStates) {
                    for (const [userId, state] of Object.entries(
                        payload.voiceStates,
                    )) {
                        dispatch(
                            setVoiceUserState({
                                userId,
                                isMuted: state.isMuted,
                                isDeafened: state.isDeafened,
                            }),
                        );
                    }
                }
            },
        ),
    );

    cleanups.push(
        wsClient.on<IVoiceStateUpdatedEvent>(
            WsEvents.VOICE_STATE_UPDATED,
            (payload): void => {
                dispatch(
                    setVoiceUserState({
                        userId: payload.userId,
                        isMuted: payload.isMuted,
                        isDeafened: payload.isDeafened,
                    }),
                );

                if (payload.channelId) {
                    dispatch(
                        addVoiceParticipant({
                            channelId: payload.channelId,
                            userId: payload.userId,
                        }),
                    );
                }
            },
        ),
    );

    cleanups.push(
        wsClient.on<IStatusUpdatedEvent>(
            WsEvents.STATUS_UPDATED,
            (payload): void => {
                dispatch(
                    updateUserStatusByUsername({
                        username: payload.username,
                        customStatus: payload.status,
                    }),
                );

                if (payload.username === currentUser?.username) {
                    queryClient.setQueryData<User>(['me'], (old) => {
                        if (!old) return old;
                        return {
                            ...old,
                            customStatus: payload.status
                                ? {
                                      text: payload.status.text,
                                      emoji: payload.status.emoji || undefined,
                                      expiresAt: payload.status.expiresAt
                                          ? new Date(payload.status.expiresAt)
                                          : null,
                                      updatedAt: new Date(
                                          payload.status.updatedAt,
                                      ),
                                  }
                                : null,
                        };
                    });
                }

                queryClient.setQueriesData<ServerMember[]>(
                    { queryKey: ['servers', 'members'] },
                    (old): ServerMember[] | undefined => {
                        if (!old) return old;
                        return old.map(
                            (member): ServerMember =>
                                member.user.username === payload.username
                                    ? {
                                          ...member,
                                          user: {
                                              ...member.user,
                                              customStatus: payload.status
                                                  ? {
                                                        text: payload.status
                                                            .text,
                                                        emoji:
                                                            payload.status
                                                                .emoji ||
                                                            undefined,
                                                        expiresAt: payload
                                                            .status.expiresAt
                                                            ? new Date(
                                                                  payload.status
                                                                      .expiresAt,
                                                              )
                                                            : null,
                                                        updatedAt: new Date(
                                                            payload.status
                                                                .updatedAt,
                                                        ),
                                                    }
                                                  : null,
                                          },
                                      }
                                    : member,
                        );
                    },
                );

                queryClient.setQueriesData<Friend[]>(
                    { queryKey: FRIENDS_QUERY_KEY },
                    (old): Friend[] | undefined => {
                        if (!old) return old;

                        let changed = false;
                        const customStatus = payload.status
                            ? {
                                  text: payload.status.text,
                                  emoji: payload.status.emoji || undefined,
                              }
                            : null;
                        const next = old.map((friend): Friend => {
                            if (friend.username !== payload.username) {
                                return friend;
                            }

                            if (
                                friend.customStatus?.text ===
                                    customStatus?.text &&
                                friend.customStatus?.emoji ===
                                    customStatus?.emoji
                            ) {
                                return friend;
                            }

                            changed = true;
                            return { ...friend, customStatus };
                        });

                        return changed ? next : old;
                    },
                );

                queryClient.setQueriesData<User[]>(
                    { queryKey: FRIEND_PROFILES_QUERY_KEY },
                    (old): User[] | undefined => {
                        if (!old) return old;

                        let changed = false;
                        const customStatus = payload.status
                            ? {
                                  text: payload.status.text,
                                  emoji: payload.status.emoji || undefined,
                                  expiresAt: payload.status.expiresAt
                                      ? new Date(payload.status.expiresAt)
                                      : null,
                                  updatedAt: new Date(payload.status.updatedAt),
                              }
                            : null;
                        const next = old.map((friend): User => {
                            if (friend.username !== payload.username) {
                                return friend;
                            }

                            if (
                                friend.customStatus?.text ===
                                    customStatus?.text &&
                                friend.customStatus?.emoji ===
                                    customStatus?.emoji
                            ) {
                                return friend;
                            }

                            changed = true;
                            return { ...friend, customStatus };
                        });

                        return changed ? next : old;
                    },
                );
            },
        ),
    );

    cleanups.push(
        wsClient.on<IPresenceStatusUpdatedEvent>(
            WsEvents.PRESENCE_STATUS_UPDATED,
            (payload): void => {
                dispatch(
                    updatePresenceStatus({
                        userId: payload.userId,
                        presenceStatus: payload.presenceStatus,
                    }),
                );

                if (payload.userId === currentUser?.id) {
                    queryClient.setQueryData<User>(['me'], (old) => {
                        if (!old) return old;
                        return {
                            ...old,
                            presenceStatus: payload.presenceStatus,
                        };
                    });
                }
            },
        ),
    );

    cleanups.push(
        wsClient.on<IUserUpdatedEvent>(
            WsEvents.USER_UPDATED,
            (payload): void => {
                const isMe =
                    payload.senderId === currentUser?.id ||
                    payload.userId === currentUser?.id;

                if (isMe) {
                    queryClient.setQueryData<User>(['me'], (old) => {
                        if (!old) return old;
                        const { settings: settingsPatch, ...rest } = payload;
                        return {
                            ...old,
                            ...(rest as unknown as Partial<User>),
                            ...(settingsPatch
                                ? {
                                      settings: {
                                          ...old.settings,
                                          ...settingsPatch,
                                      },
                                  }
                                : {}),
                        };
                    });
                }
                void queryClient.invalidateQueries({
                    queryKey: ['user', payload.userId],
                });

                queryClient.setQueriesData<ServerMember[]>(
                    { queryKey: ['servers', 'members'] },
                    (old): ServerMember[] | undefined => {
                        if (!old) return old;
                        return old.map(
                            (member): ServerMember =>
                                member.userId === payload.userId
                                    ? {
                                          ...member,
                                          user: {
                                              ...member.user,
                                              ...payload,
                                          } as User,
                                      }
                                    : member,
                        );
                    },
                );

                queryClient.setQueriesData<Friend[]>(
                    { queryKey: FRIENDS_QUERY_KEY },
                    (old): Friend[] | undefined =>
                        updateCachedFriend(old, payload.userId, (friend) =>
                            mergeIfChanged(friend, payload),
                        ),
                );

                queryClient.setQueriesData<User[]>(
                    { queryKey: FRIEND_PROFILES_QUERY_KEY },
                    (old): User[] | undefined =>
                        updateCachedFriend(old, payload.userId, (friend) =>
                            mergeIfChanged(
                                friend,
                                payload as unknown as Partial<User>,
                            ),
                        ),
                );
            },
        ),
    );

    cleanups.push(
        wsClient.on<IUserBannerUpdatedEvent>(
            WsEvents.USER_BANNER_UPDATED,
            (payload): void => {
                void queryClient.invalidateQueries({ queryKey: ['user'] });
                if (payload.username === currentUser?.username) {
                    void queryClient.invalidateQueries({ queryKey: ['me'] });
                }

                queryClient.setQueriesData<ServerMember[]>(
                    { queryKey: ['servers', 'members'] },
                    (old): ServerMember[] | undefined => {
                        if (!old) return old;
                        return old.map(
                            (member): ServerMember =>
                                member.user.username === payload.username
                                    ? {
                                          ...member,
                                          user: {
                                              ...member.user,
                                              banner: payload.banner,
                                          },
                                      }
                                    : member,
                        );
                    },
                );
            },
        ),
    );

    cleanups.push(
        wsClient.on<IDisplayNameUpdatedEvent>(
            WsEvents.DISPLAY_NAME_UPDATED,
            (payload): void => {
                void queryClient.invalidateQueries({ queryKey: ['user'] });
                if (payload.username === currentUser?.username) {
                    void queryClient.invalidateQueries({ queryKey: ['me'] });
                }

                queryClient.setQueriesData<ServerMember[]>(
                    { queryKey: ['servers', 'members'] },
                    (old): ServerMember[] | undefined => {
                        if (!old) return old;
                        return old.map(
                            (member): ServerMember =>
                                member.user.username === payload.username
                                    ? {
                                          ...member,
                                          user: {
                                              ...member.user,
                                              displayName: payload.displayName,
                                          },
                                      }
                                    : member,
                        );
                    },
                );

                queryClient.setQueriesData<Friend[]>(
                    { queryKey: FRIENDS_QUERY_KEY },
                    (old): Friend[] | undefined => {
                        if (!old) return old;

                        let changed = false;
                        const next = old.map((friend): Friend => {
                            if (friend.username !== payload.username) {
                                return friend;
                            }

                            const updated = mergeIfChanged(friend, {
                                displayName: payload.displayName,
                            });
                            if (updated !== friend) changed = true;
                            return updated;
                        });

                        return changed ? next : old;
                    },
                );

                queryClient.setQueriesData<User[]>(
                    { queryKey: FRIEND_PROFILES_QUERY_KEY },
                    (old): User[] | undefined => {
                        if (!old) return old;

                        let changed = false;
                        const next = old.map((friend): User => {
                            if (friend.username !== payload.username) {
                                return friend;
                            }

                            const updated = mergeIfChanged(friend, {
                                displayName: payload.displayName,
                            });
                            if (updated !== friend) changed = true;
                            return updated;
                        });

                        return changed ? next : old;
                    },
                );
            },
        ),
    );

    cleanups.push(
        wsClient.on<IWarningEvent>(WsEvents.WARNING, (): void => {
            void queryClient.invalidateQueries({ queryKey: ['warnings'] });
        }),
    );

    cleanups.push(
        wsClient.on<IMemberUpdatedEvent>(
            WsEvents.MEMBER_UPDATED,
            (payload): void => {
                let previousMember: ServerMember | undefined;
                queryClient.setQueryData<ServerMember[]>(
                    SERVERS_QUERY_KEYS.members(payload.serverId),
                    (members): ServerMember[] | undefined => {
                        if (!members) return members;

                        const memberIndex = members.findIndex(
                            (member): boolean =>
                                member.userId === payload.userId,
                        );
                        if (memberIndex === -1) return members;

                        const currentMember = members[memberIndex];
                        if (!currentMember) return members;

                        previousMember = currentMember;
                        const updatedMembers = [...members];
                        updatedMembers[memberIndex] = {
                            ...currentMember,
                            ...payload.member,
                            communicationDisabledUntil:
                                'communicationDisabledUntil' in payload.member
                                    ? (payload.member
                                          .communicationDisabledUntil ??
                                      undefined)
                                    : currentMember.communicationDisabledUntil,
                        };
                        return updatedMembers;
                    },
                );

                const onboardingChanged =
                    previousMember !== undefined &&
                    (('onboardingRequired' in payload.member &&
                        previousMember.onboardingRequired !==
                            payload.member.onboardingRequired) ||
                        ('rulesAcceptedAt' in payload.member &&
                            previousMember.rulesAcceptedAt !==
                                payload.member.rulesAcceptedAt) ||
                        ('onboardingCompletedAt' in payload.member &&
                            previousMember.onboardingCompletedAt !==
                                payload.member.onboardingCompletedAt));

                if (payload.userId === currentUser?.id && onboardingChanged) {
                    void queryClient.invalidateQueries({
                        queryKey: SERVERS_QUERY_KEYS.onboarding(
                            payload.serverId,
                        ),
                    });
                }
            },
        ),
    );

    cleanups.push(
        wsClient.on<IMemberAddedEvent>(
            WsEvents.MEMBER_ADDED,
            (payload): void => {
                if (payload.userId === currentUser?.id) {
                    void queryClient.invalidateQueries({
                        queryKey: SERVERS_QUERY_KEYS.list,
                    });
                }
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.members(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IRoleEvent>(WsEvents.ROLE_CREATED, (payload): void => {
            if (payload.senderId === currentUser?.id) return;
            void queryClient.invalidateQueries({
                queryKey: SERVERS_QUERY_KEYS.roles(payload.serverId),
            });
        }),
    );

    cleanups.push(
        wsClient.on<IRoleEvent>(WsEvents.ROLE_UPDATED, (payload): void => {
            if (payload.senderId === currentUser?.id) return;
            void queryClient.invalidateQueries({
                queryKey: SERVERS_QUERY_KEYS.roles(payload.serverId),
            });
        }),
    );

    cleanups.push(
        wsClient.on<IRoleDeletedEvent>(
            WsEvents.ROLE_DELETED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.roles(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IRolesReorderedEvent>(
            WsEvents.ROLES_REORDERED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.roles(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IChannelEvent>(
            WsEvents.CHANNEL_CREATED,
            (payload): void => {
                upsertChannel(payload.channel);
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.channels(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IChannelEvent>(
            WsEvents.CHANNEL_UPDATED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.channels(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IChannelDeletedEvent>(
            WsEvents.CHANNEL_DELETED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.channels(payload.serverId),
                });
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.categories(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IChannelsReorderedEvent>(
            WsEvents.CHANNELS_REORDERED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.channels(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<ICategoryEvent>(
            WsEvents.CATEGORY_CREATED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.categories(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<ICategoryEvent>(
            WsEvents.CATEGORY_UPDATED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.categories(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<ICategoryDeletedEvent>(
            WsEvents.CATEGORY_DELETED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.categories(payload.serverId),
                });
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.channels(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<ICategoriesReorderedEvent>(
            WsEvents.CATEGORIES_REORDERED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.categories(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IPermissionsUpdatedEvent>(
            WsEvents.CHANNEL_PERMISSIONS_UPDATED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: [
                        'servers',
                        'channel_permissions',
                        payload.serverId,
                        payload.channelId,
                    ],
                });
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.channels(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IPermissionsUpdatedEvent>(
            WsEvents.CATEGORY_PERMISSIONS_UPDATED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: [
                        'servers',
                        'category_permissions',
                        payload.serverId,
                        payload.categoryId,
                    ],
                });
                void queryClient.invalidateQueries({
                    queryKey: [
                        'servers',
                        'category_permissions',
                        payload.serverId,
                    ],
                });
                void queryClient.invalidateQueries({
                    queryKey: [
                        'servers',
                        'channel_permissions',
                        payload.serverId,
                    ],
                });
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.categories(payload.serverId),
                });
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.channels(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IServerJoinedEvent>(
            WsEvents.SERVER_JOINED,
            (payload): void => {
                if (payload.voiceStates) {
                    for (const [channelId, userIds] of Object.entries(
                        payload.voiceStates,
                    )) {
                        dispatch(setVoiceParticipants({ channelId, userIds }));
                    }
                }
            },
        ),
    );

    cleanups.push(
        wsClient.on<IServerUpdatedEvent>(
            WsEvents.SERVER_UPDATED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.details(payload.serverId),
                });
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.list,
                });
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.onboarding(payload.serverId),
                });
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.onboardingSettings(
                        payload.serverId,
                    ),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<ICommandsUpdatedEvent>(
            WsEvents.COMMANDS_UPDATED,
            (payload): void => {
                void queryClient.invalidateQueries({
                    queryKey: COMMANDS_QUERY_KEYS.serverCommands(
                        payload.serverId,
                    ),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<{ serverId: string; senderId?: string }>(
            WsEvents.SERVER_DELETED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.list,
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IServerIconUpdatedEvent>(
            WsEvents.SERVER_ICON_UPDATED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.details(payload.serverId),
                });
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.list,
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IServerBannerUpdatedEvent>(
            WsEvents.SERVER_BANNER_UPDATED,
            (payload): void => {
                if (payload.senderId === currentUser?.id) return;
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.details(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IOwnershipTransferredEvent>(
            WsEvents.OWNERSHIP_TRANSFERRED,
            (payload): void => {
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.details(payload.serverId),
                });
            },
        ),
    );

    cleanups.push(
        wsClient.on<IMemberRemovedEvent>(
            WsEvents.MEMBER_REMOVED,
            (payload): void => {
                void queryClient.invalidateQueries({
                    queryKey: SERVERS_QUERY_KEYS.members(payload.serverId),
                });
                if (payload.userId === currentUser?.id) {
                    void queryClient.invalidateQueries({
                        queryKey: SERVERS_QUERY_KEYS.list,
                    });
                }
            },
        ),
    );

    // Emoji events
    const handleEmojiChange = (payload: {
        serverId: string;
        senderId?: string;
    }): void => {
        void queryClient.invalidateQueries({
            queryKey: SERVERS_QUERY_KEYS.emojis(payload.serverId),
        });
        void queryClient.invalidateQueries({
            queryKey: ['servers', 'emojis', 'all'],
        });
    };

    cleanups.push(
        wsClient.on<IEmojiCreatedEvent>(
            WsEvents.EMOJI_CREATED,
            handleEmojiChange,
        ),
        wsClient.on<IEmojiDeletedEvent>(
            WsEvents.EMOJI_DELETED,
            handleEmojiChange,
        ),
        wsClient.on<IEmojiUpdatedEvent>(
            WsEvents.EMOJI_UPDATED,
            handleEmojiChange,
        ),
    );

    // Message editing events
    cleanups.push(
        wsClient.on<{
            messageId: string;
            serverId: string;
            channelId: string;
            text: string;
            editedAt: string;
            isEdited: boolean;
            attachments?: ChatMessage['attachments'];
        }>(WsEvents.MESSAGE_SERVER_EDITED, (payload): void => {
            // Update the message in the cache
            const queryKey = CHAT_QUERY_KEYS.channelMessages(
                payload.serverId,
                payload.channelId,
            );
            const currentData =
                queryClient.getQueryData<InfiniteData<ChatMessage[]>>(queryKey);

            if (currentData?.pages) {
                queryClient.setQueryData(queryKey, {
                    ...currentData,
                    pages: currentData.pages.map(
                        (page: ChatMessage[]): ChatMessage[] =>
                            page.map(
                                (msg): ChatMessage =>
                                    msg.id === payload.messageId
                                        ? {
                                              ...msg,
                                              text: payload.text,
                                              isEdited: payload.isEdited,
                                              editedAt: payload.editedAt,
                                              attachments:
                                                  payload.attachments ??
                                                  msg.attachments,
                                          }
                                        : msg,
                            ),
                    ),
                });
            }
        }),
    );

    cleanups.push(
        wsClient.on<{
            messageId: string;
            senderId: string;
            receiverId: string;
            text: string;
            editedAt: string;
            isEdited: boolean;
            attachments?: ChatMessage['attachments'];
        }>(WsEvents.MESSAGE_DM_EDITED, (payload): void => {
            // Update DM message in cache for both users
            const queryKey1 = CHAT_QUERY_KEYS.userMessages(payload.senderId);
            const queryKey2 = CHAT_QUERY_KEYS.userMessages(payload.receiverId);

            for (const queryKey of [queryKey1, queryKey2]) {
                const currentData =
                    queryClient.getQueryData<InfiniteData<ChatMessage[]>>(
                        queryKey,
                    );
                if (currentData?.pages) {
                    queryClient.setQueryData(queryKey, {
                        ...currentData,
                        pages: currentData.pages.map(
                            (page: ChatMessage[]): ChatMessage[] =>
                                page.map(
                                    (msg): ChatMessage =>
                                        msg.id === payload.messageId
                                            ? {
                                                  ...msg,
                                                  text: payload.text,
                                                  isEdited: payload.isEdited,
                                                  editedAt: payload.editedAt,
                                                  attachments:
                                                      payload.attachments ??
                                                      msg.attachments,
                                              }
                                            : msg,
                                ),
                        ),
                    });
                }
            }
        }),
    );

    cleanups.push(
        wsClient.on(WsEvents.DISCONNECTED, (): void => {
            // We consciously do not invalidate active queries here to avoid
            // triggering a giant fetch storm while the network might be down.
            // Queries will be automatically invalidated on the AUTHENTICATED event.
        }),
    );

    return (): void => {
        for (const cleanup of cleanups) cleanup();
    };
};

/**
 * @description WS handlers
 */
export const wsHandlers = {
    onMessageDm: (handler: (message: IMessageDm) => void): (() => void) =>
        wsClient.on(WsEvents.MESSAGE_DM, handler),
    onMessageServer: (
        handler: (message: IMessageServer) => void,
    ): (() => void) => wsClient.on(WsEvents.MESSAGE_SERVER, handler),
};
