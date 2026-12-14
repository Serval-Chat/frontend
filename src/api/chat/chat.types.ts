import type { ButtonComponent, Embed } from '@/types/embed';
import type { InteractionValue } from '@/types/interactions';

export interface UnicodeReactionData {
    emoji: string;
    emojiType: 'unicode';
    count: number;
    users: string[]; // List of user IDs
}

export interface CustomReactionData {
    emoji: string;
    emojiType: 'custom';
    emojiId: string;
    count: number;
    users: string[]; // List of user IDs
    emojiName?: string;
    emojiUrl?: string;
}

export type MessageReaction = UnicodeReactionData | CustomReactionData;

export type MessageAttachmentType =
    | 'image'
    | 'video'
    | 'audio'
    | 'text'
    | 'file';

export interface MessageAttachment {
    attachmentId: string;
    type: MessageAttachmentType;
    mimeType: string;
    name: string;
    size: number;
    width?: number;
    height?: number;
    spoiler?: boolean;
    content?: string;
}

export interface MessagePollOption {
    id: string;
    text: string;
    emoji?: string;
    emojiType?: 'unicode' | 'custom';
    emojiId?: string;
    votes: string[]; // List of user IDs
}

export interface MessagePoll {
    title: string;
    options: MessagePollOption[];
    multiSelect: boolean;
    expiresAt?: string;
}

export interface ReadOnlyMessagePoll {
    title: string;
    options: {
        id: string;
        text: string;
        emoji?: string;
        votes: number;
    }[];
    multiSelect: boolean;
    expiresAt?: string;
}

export interface OutgoingPollOption {
    text: string;
    emoji?: string;
    emojiType?: 'unicode' | 'custom';
    emojiId?: string;
}

export interface OutgoingPoll {
    title: string;
    options: OutgoingPollOption[];
    multiSelect: boolean;
    expiresAt?: string;
}

/** Filters sent as raw query params; fromUser/mentionsUser are usernames resolved server-side. */
export interface SearchFilters {
    fromUser?: string;
    mentionsUser?: string;
    authorType?: 'user' | 'bot' | 'webhook';
    isPinned?: boolean;
    hasFile?: boolean;
    hasEmbed?: boolean;
    hasLink?: boolean;
    before?: string;
    after?: string;
    strict?: string;
    // negated variants; prefix `-` in the search input
    notFromUser?: string;
    notMentionsUser?: string;
    notAuthorType?: 'user' | 'bot' | 'webhook';
    notIsPinned?: boolean;
    notHasFile?: boolean;
    notHasEmbed?: boolean;
    notHasLink?: boolean;
    notStrict?: string;
    inChannel?: string[];
    inCategory?: string[];
    notInCategory?: string[];
}

export interface SearchHit {
    id: string;
    senderId: string;
    text: string;
    highlight?: string;
    createdAt: string;
    receiverId?: string;
    channelId?: string;
    serverId?: string;
    embeds?: Embed[];
    isWebhook: boolean;
    webhookUsername?: string;
    webhookAvatarUrl?: string;
    stickerId?: string;
}

export interface MessageSearchResponse {
    hits: SearchHit[];
    total: number;
}

export const SYSTEM_MESSAGE_TYPES = [
    'member_join',
    'member_leave',
    'friend_accepted',
    'message_pinned',
] as const;

export type SystemMessageType = (typeof SYSTEM_MESSAGE_TYPES)[number];

export interface ChatMessage {
    id: string;
    _pending?: 'sending' | 'failed';
    _localId?: string;
    type?: SystemMessageType;
    variant?: number;
    referencedMessageId?: string;
    specialUser?: boolean;
    text: string;
    createdAt: string;
    senderId: string;
    senderUsername?: string;
    senderProfilePicture?: string | null;
    serverId?: string;
    channelId?: string;
    receiverId?: string; // For DMs
    replyToId?: string;
    stickerId: string | null;
    repliedToMessageId?: string | ChatMessage;
    repliedTo?: {
        messageId: string;
        senderId: string;
        senderUsername?: string;
        text: string;
    };
    referenced_message?: ChatMessage;
    isEdited: boolean;
    editedAt?: string;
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
        options: { name: string; value: InteractionValue }[];
        user: { id: string; username: string };
    } | null;
    poll: MessagePoll | null;
    senderIsBot: boolean;
    deletedAt?: string;
    isEphemeral?: boolean;
    invocationId?: string;
}
