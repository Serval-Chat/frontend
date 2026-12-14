import type {
    MessageAttachment,
    MessagePoll,
    MessageReaction,
    OutgoingPoll,
    SystemMessageType,
} from '@/api/chat/chat.types';
import type {
    Category,
    Channel,
    Role,
    Server,
    ServerBanner,
} from '@/api/servers/servers.types';
import type { ButtonComponent, Embed } from '@/types/embed';
import type { JsonValue } from '@/types/json';
import type { PresenceStatus } from '@/types/presence';

/**
 * @description WebSocket envelope structure for all messages.
 */
export interface IWsEnvelope<T = JsonValue> {
    id: string; // Unique message ID
    event: {
        type: string;
        payload: T;
    };
    meta: {
        replyTo?: string; // ID of the request being replied to
        ts: number; // Unix timestamp
    };
}

export interface IInteractionResponseServerEvent {
    serverId: string;
    channelId: string;
    text: string;
    senderId?: string;
    senderUsername?: string;
    senderIsBot?: boolean;
    senderProfilePicture?: string | null;
    embeds?: Embed[];
    components?: ButtonComponent[];
    invocationId?: string;
    ephemeral?: boolean;
}

/**
 * @description Authentication event.
 */
export interface IWsAuthenticateEvent {
    token: string; // JWT
}

/**
 * @description Successful authentication event.
 */
export interface IWsAuthenticatedEvent {
    user: {
        id: string;
        username: string;
        displayName?: string;
        profilePicture?: string;
    };
    instanceId: string;
}

/**
 * @description Error event.
 */
export interface IWsErrorEvent {
    code: string;
    details?: { message?: string; [key: string]: JsonValue | undefined };
}

/**
 * @description Direct Message.
 */
export interface IMessageDm {
    messageId: string;
    id: string;
    channelId: string;
    senderId: string;
    senderUsername: string;
    senderProfilePicture?: string | null;
    receiverId: string;
    receiverUsername: string;
    text: string;
    createdAt: string;
    replyToId?: string;
    repliedTo?: {
        messageId: string;
        senderId: string;
        senderUsername: string;
        text: string;
    };
    isEdited: boolean;
    isPinned: false;
    isSticky: false;
    isWebhook: false;
    stickerId: string | null;
    poll: MessagePoll | null;
    embeds: Embed[];
    components?: ButtonComponent[];
    attachments: MessageAttachment[];
    reactions: [];
    interaction: null;
    senderIsBot: boolean;
    type?: SystemMessageType;
    variant?: number;
}

/**
 * @description Server message.
 */
export interface IMessageServer {
    messageId: string;
    id: string;
    serverId: string;
    channelId: string;
    senderId: string;
    type?: SystemMessageType;
    variant?: number;
    referencedMessageId?: string;
    specialUser?: boolean;
    senderUsername: string;
    senderProfilePicture?: string | null;
    text: string;
    createdAt: string;
    replyToId?: string;
    isEdited: boolean;
    isPinned: boolean;
    isSticky: boolean;
    isWebhook: boolean;
    webhookUsername?: string;
    webhookAvatarUrl?: string;
    embeds: Embed[];
    components?: ButtonComponent[];
    attachments: MessageAttachment[];
    reactions: MessageReaction[];
    interaction: {
        command: string;
        options: { name: string; value: JsonValue }[];
        user: { id: string; username: string };
    } | null;
    stickerId: string | null;
    poll: MessagePoll | null;
    senderIsBot: boolean;
}

/**
 * @description Multiple server messages deleted.
 */
export interface IMessagesServerBulkDeleted {
    messageIds: string[];
    serverId: string;
    channelId: string;
    hard?: boolean;
}

/**
 * @description Server message sent acknowledgment.
 */
export interface IMessageServerSent {
    messageId: string;
    id: string;
    serverId: string;
    channelId: string;
    senderId: string;
    senderUsername: string;
    text: string;
    createdAt: string;
    replyToId?: string;
    slowModeNextMessageAllowedAt?: string | null;
    isEdited: false;
    isPinned: false;
    isSticky: false;
    isWebhook: false;
    embeds: Embed[];
    components?: ButtonComponent[];
    attachments: MessageAttachment[];
    reactions: [];
    interaction: {
        command: string;
        options: { name: string; value: JsonValue }[];
        user: { id: string; username: string };
    } | null;
    stickerId: string | null;
    poll: MessagePoll | null;
    senderIsBot: boolean;
}

/**
 * @description DM embeds updated.
 */
export interface IMessageDmEmbedsUpdated {
    messageId: string;
    embeds: Embed[];
}

/**
 * @description Server message embeds updated.
 */
export interface IMessageServerEmbedsUpdated {
    messageId: string;
    serverId: string;
    channelId: string;
    embeds: Embed[];
}

/**
 * @description Presence sync.
 */
export interface IPresenceSyncEvent {
    online: {
        userId: string;
        username: string;
        status?: {
            text: string;
            emoji: string | null;
            expiresAt: string | null;
            updatedAt: string;
        } | null;
        presenceStatus?: PresenceStatus;
    }[];
}

/**
 * @description User online.
 */
export interface IUserOnlineEvent {
    userId: string;
    username: string;
    status?: {
        text: string;
        emoji: string | null;
        expiresAt: string | null;
        updatedAt: string;
    } | null;
    presenceStatus?: PresenceStatus;
}

/**
 * @description User offline.
 */
export interface IUserOfflineEvent {
    userId: string;
    username: string;
}

export interface IUserJoinedVoiceEvent {
    serverId: string;
    channelId: string;
    userId: string;
}

export interface IUserLeftVoiceEvent {
    serverId: string;
    channelId: string;
    userId: string;
}

export interface IVoiceStateUpdatedEvent {
    serverId: string;
    channelId: string;
    userId: string;
    isMuted: boolean;
    isDeafened: boolean;
}

export interface IVoiceJoinedEvent {
    success: boolean;
    serverId: string;
    channelId: string;
    participants?: string[];
    voiceStates?: Record<string, { isMuted: boolean; isDeafened: boolean }>;
}

/**
 * @description Status updated.
 */
export interface IStatusUpdatedEvent {
    userId: string;
    username: string;
    status: {
        text: string;
        emoji: string | null;
        expiresAt: string | null;
        updatedAt: string;
    } | null;
}

/**
 * @description Set presence status (online/idle/dnd).
 */
export interface ISetPresenceStatusEvent {
    status: PresenceStatus;
}

/**
 * @description Presence status updated.
 */
export interface IPresenceStatusUpdatedEvent {
    userId: string;
    username: string;
    presenceStatus: PresenceStatus;
}

/**
 * @description Warning issued to the current user.
 */
export interface IWarningEvent {
    id: string;
    userId: string;
    issuedBy: string;
    message: string;
    timestamp: string;
    acknowledged: boolean;
    acknowledgedAt?: string;
    expiryDurationMinutes?: number;
    expiresAt?: string;
}

/**
 * @description Member updated.
 */
export interface IMemberUpdatedEvent {
    serverId: string;
    userId: string;
    member: {
        userId: string;
        serverId: string;
        roles: string[];
        nickname?: string;
        communicationDisabledUntil?: string | null;
        onboardingRequired?: boolean;
        rulesAcceptedAt?: string | null;
        onboardingCompletedAt?: string | null;
        hiddenChannelIds?: string[];
        hiddenCategoryIds?: string[];
    };
    senderId?: string;
}

/**
 * @description New notification alert (mention or reaction).
 */
export interface IMentionEvent {
    type: 'mention' | 'reaction';
    senderId: string;
    sender: string;
    serverId?: string;
    channelId?: string;
    pingId?: string;
    message: IMessageServer | IMessageDm;
}

/**
 * @description Member added.
 */
export interface IMemberAddedEvent {
    serverId: string;
    userId: string;
    username: string;
    senderId?: string;
}

/**
 * @description Member removed.
 */
export interface IMemberRemovedEvent {
    serverId: string;
    userId: string;
    senderId?: string;
}

/**
 * @description Ownership transferred.
 */
export interface IOwnershipTransferredEvent {
    serverId: string;
    oldOwnerId: string;
    newOwnerId: string;
    senderId?: string;
}

/**
 * @description Server joined.
 */
export interface IServerJoinedEvent {
    serverId: string;
    voiceStates?: Record<string, string[]>;
}

/**
 * @description Server updated.
 */
export interface IServerUpdatedEvent {
    serverId: string;
    server: Server;
    senderId?: string;
}

export interface ICommandsUpdatedEvent {
    serverId: string;
    botId: string;
}

/**
 * @description Channel created/updated.
 */
export interface IChannelEvent {
    serverId: string;
    channel: Channel;
    senderId?: string;
}

/**
 * @description Channels reordered.
 */
export interface IChannelsReorderedEvent {
    serverId: string;
    channelPositions: { channelId: string; position: number }[];
    senderId?: string;
}

/**
 * @description Channel deleted.
 */
export interface IChannelDeletedEvent {
    serverId: string;
    channelId: string;
    senderId?: string;
}

/**
 * @description Category created/updated.
 */
export interface ICategoryEvent {
    serverId: string;
    category: Category;
    senderId?: string;
}

/**
 * @description Categories reordered.
 */
export interface ICategoriesReorderedEvent {
    serverId: string;
    categoryPositions: { categoryId: string; position: number }[];
    senderId?: string;
}

/**
 * @description Category deleted.
 */
export interface ICategoryDeletedEvent {
    serverId: string;
    categoryId: string;
    senderId?: string;
}

/**
 * @description Permissions updated.
 */
export interface IPermissionsUpdatedEvent {
    serverId: string;
    channelId?: string;
    categoryId?: string;
    permissions: Record<string, Record<string, boolean>>;
    senderId?: string;
}

/**
 * @description Role created/updated.
 */
export interface IRoleEvent {
    serverId: string;
    role: Role;
    senderId?: string;
}

/**
 * @description Role deleted.
 */
export interface IRoleDeletedEvent {
    serverId: string;
    roleId: string;
    senderId?: string;
}

/**
 * @description Roles reordered.
 */
export interface IRolesReorderedEvent {
    serverId: string;
    rolePositions: { roleId: string; position: number }[];
    senderId?: string;
}

export interface IEmojiCreatedEvent {
    serverId: string;
    emojiId?: string;
    emoji?: unknown;
    senderId?: string;
}

export interface IEmojiDeletedEvent {
    serverId: string;
    emojiId: string;
    senderId?: string;
}

/**
 * @description Emoji updated.
 */
export interface IEmojiUpdatedEvent {
    serverId: string;
    senderId?: string;
}

/**
 * @description Sticker updated.
 */
export interface IStickerUpdatedEvent {
    serverId: string;
    senderId?: string;
}

/**
 * @description Server icon updated.
 */
export interface IServerIconUpdatedEvent {
    serverId: string;
    icon: string;
    senderId?: string;
}

/**
 * @description Server banner updated.
 */
export interface IServerBannerUpdatedEvent {
    serverId: string;
    banner: ServerBanner;
    senderId?: string;
}

/**
 * @description Event names
 */
export const WsEvents = {
    // Connection
    PING: 'ping',
    PONG: 'pong',
    AUTHENTICATE: 'authenticate',
    AUTHENTICATED: 'authenticated',
    DISCONNECTED: 'disconnected',
    ERROR: 'error',

    // User Profile
    USER_UPDATED: 'user_updated',
    USER_BANNER_UPDATED: 'user_banner_updated',
    DISPLAY_NAME_UPDATED: 'display_name_updated',

    // DMs
    SEND_MESSAGE_DM: 'send_message_dm',
    MESSAGE_DM_SENT: 'message_dm_sent',
    MESSAGE_DM: 'message_dm',
    EDIT_MESSAGE_DM: 'edit_message_dm',
    MESSAGE_DM_EDITED: 'message_dm_edited',
    DELETE_MESSAGE_DM: 'delete_message_dm',
    MESSAGE_DM_DELETED: 'message_dm_deleted',
    MARK_DM_READ: 'mark_dm_read',
    DM_UNREAD_UPDATED: 'dm_unread_updated',
    TYPING_DM: 'typing_dm',
    MESSAGE_DM_EMBEDS_UPDATED: 'message_dm_embeds_updated',

    // Server Messages
    SEND_MESSAGE_SERVER: 'send_message_server',
    MESSAGE_SERVER_SENT: 'message_server_sent',
    MESSAGE_SERVER: 'message_server',
    EDIT_MESSAGE_SERVER: 'edit_message_server',
    MESSAGE_SERVER_EDITED: 'message_server_edited',
    DELETE_MESSAGE_SERVER: 'delete_message_server',
    MESSAGE_SERVER_DELETED: 'message_server_deleted',
    MESSAGES_SERVER_BULK_DELETED: 'messages_server_bulk_deleted',
    SERVER_DELETED_MESSAGES_FLUSHED: 'server_deleted_messages_flushed',
    MESSAGES_SERVER_BULK_DELETED_BY_AUTHOR:
        'messages_server_bulk_deleted_by_author',
    MARK_CHANNEL_READ: 'mark_channel_read',
    CHANNEL_UNREAD_UPDATED: 'channel_unread_updated',
    SERVER_UNREAD_UPDATED: 'server_unread_updated',
    TYPING_SERVER: 'typing_server',
    MESSAGE_SERVER_EMBEDS_UPDATED: 'message_server_embeds_updated',

    // Management
    JOIN_SERVER: 'join_server',
    SERVER_JOINED: 'server_joined',
    LEAVE_SERVER: 'leave_server',
    JOIN_CHANNEL: 'join_channel',
    CHANNEL_JOINED: 'channel_joined',
    LEAVE_CHANNEL: 'leave_channel',
    JOIN_VOICE: 'join_voice',
    LEAVE_VOICE: 'leave_voice',
    VOICE_JOINED: 'voice_joined',
    UPDATE_VOICE_STATE: 'update_voice_state',
    VOICE_STATE_UPDATED: 'voice_state_updated',

    // Presence
    PRESENCE_SYNC: 'presence_sync',
    USER_ONLINE: 'user_online',
    USER_OFFLINE: 'user_offline',
    SET_STATUS: 'set_status',
    STATUS_UPDATED: 'status_update',
    SET_PRESENCE_STATUS: 'set_presence_status',
    PRESENCE_STATUS_UPDATED: 'presence_status_updated',
    USER_JOINED_VOICE: 'user_joined_voice',
    USER_LEFT_VOICE: 'user_left_voice',

    // Friends
    FRIEND_ADDED: 'friend_added',
    FRIEND_REMOVED: 'friend_removed',
    FRIEND_PIN_UPDATED: 'friend_pin_updated',
    FRIEND_NICKNAME_UPDATED: 'friend_nickname_updated',
    INCOMING_REQUEST_ADDED: 'incoming_request_added',
    INCOMING_REQUEST_REMOVED: 'incoming_request_removed',

    // Reactions
    REACTION_ADDED: 'reaction_added',
    REACTION_REMOVED: 'reaction_removed',

    // Server Management
    SERVER_UPDATED: 'server_updated',
    COMMANDS_UPDATED: 'commands_updated',
    SERVER_DELETED: 'server_deleted',
    CHANNEL_CREATED: 'channel_created',
    CHANNEL_UPDATED: 'channel_updated',
    CHANNEL_DELETED: 'channel_deleted',
    CHANNELS_REORDERED: 'channels_reordered',
    CATEGORY_CREATED: 'category_created',
    CATEGORY_UPDATED: 'category_updated',
    CATEGORY_DELETED: 'category_deleted',
    CATEGORIES_REORDERED: 'categories_reordered',
    SERVER_ICON_UPDATED: 'server_icon_updated',
    SERVER_BANNER_UPDATED: 'server_banner_updated',
    OWNERSHIP_TRANSFERRED: 'ownership_transferred',
    MEMBER_UPDATED: 'member_updated',
    WARNING: 'warning',
    MEMBER_ADDED: 'member_added',
    MEMBER_REMOVED: 'member_removed',
    ROLE_CREATED: 'role_created',
    ROLE_UPDATED: 'role_updated',
    ROLE_DELETED: 'role_deleted',
    ROLES_REORDERED: 'roles_reordered',
    CHANNEL_PERMISSIONS_UPDATED: 'channel_permissions_updated',
    CATEGORY_PERMISSIONS_UPDATED: 'category_permissions_updated',
    EMOJI_CREATED: 'emoji_created',
    EMOJI_DELETED: 'emoji_deleted',
    EMOJI_UPDATED: 'emoji_updated',
    STICKER_UPDATED: 'sticker_updated',
    MENTION: 'mention',
    AUDIT_LOG_ENTRY_CREATED: 'audit_log_entry_created',
    MESSAGE_SERVER_PIN_UPDATED: 'message_server_pin_updated',
    INTERACTION_CREATE_SERVER: 'interaction_create_server',
    INTERACTION_RESPONSE_SERVER: 'interaction_response_server',
    ADMIN_STATS_UPDATED: 'admin_stats_updated',
    POLL_VOTE_UPDATED_DM: 'poll_vote_updated_dm',
    POLL_VOTE_UPDATED_SERVER: 'poll_vote_updated_server',
} as const;

export interface ISendMessageServerEventPayload {
    serverId: string;
    channelId: string;
    text: string;
    replyToId?: string;
    stickerId?: string;
    poll?: OutgoingPoll;
    attachments?: MessageAttachment[];
    noEmbedsUrls?: string[];
}

export interface IPollVoteUpdatedDmPayload {
    messageId: string;
    poll: MessagePoll;
}

export interface IPollVoteUpdatedServerPayload {
    messageId: string;
    poll: MessagePoll;
}

export interface IReactionEventPayload {
    messageId: string;
    userId: string;
    username: string;
    emoji: string;
    emojiType: 'unicode' | 'custom';
    emojiId?: string;
    messageType: 'dm' | 'server';
}

export interface IUserUpdatedEvent {
    userId: string;
    username?: string;
    displayName?: string | null;
    profilePicture?: string | null;
    bio?: string | null;
    pronouns?: string | null;
    timezone?: string | null;
    country?: string | null;
    city?: string | null;
    badges?: string[];
    decorationId?: string | null;
    oldUsername?: string;
    newUsername?: string;
    usernameFont?: string;
    usernameGradient?: {
        enabled: boolean;
        colors: string[];
        angle: number;
    };
    usernameGlow?: {
        enabled: boolean;
        color: string;
        intensity: number;
    };
    settings?: {
        muteNotifications?: boolean;
        useDiscordStyleMessages?: boolean;
        ownMessagesAlign?: 'left' | 'right';
        otherMessagesAlign?: 'left' | 'right';
        showYouLabel?: boolean;
        ownMessageColor?: string;
        otherMessageColor?: string;
        disableCustomUsernameFonts?: boolean;
        disableCustomUsernameColors?: boolean;
        disableCustomUsernameGlow?: boolean;
        showUsersPronouns?: boolean;
    };
    serverSettings?: {
        order: (
            | string
            | {
                  id: string;
                  name: string;
                  color: string;
                  serverIds: string[];
              }
        )[];
    };
    connections?: {
        id: string;
        type: 'Website';
        value: string;
    }[];
    activeMute?: {
        reason: string;
        expirationTimestamp?: string | Date | null;
    } | null;
    senderId?: string;
}

export interface IUserBannerUpdatedEvent {
    username: string;
    banner: string;
}

export interface IDisplayNameUpdatedEvent {
    username: string;
    displayName: string | null;
}

export type WsEventType = (typeof WsEvents)[keyof typeof WsEvents];

export {
    type Category,
    type Channel,
    type Server,
    type ServerBanner,
} from '@/api/servers/servers.types';
