import type { PresenceStatus } from '@/types/presence';
import type { BadgeIcon } from '@/ui/utils/iconMap';

export const USERNAME_FONTS = [
    'default',
    'Audiowide',
    'Bebas Neue',
    'Betania Patmos',
    'Google Sans Code',
    'Noto Sans',
    'Pacifico',
    'Playpen Sans Deva',
    'Rampart One',
    'Roboto',
    'Workbench',
] as const;

export type UsernameFont = (typeof USERNAME_FONTS)[number];

export type MessageAlignment = 'left' | 'right';

export interface UsernameGradient {
    enabled: boolean;
    colors: string[];
    angle: number;
    repeating?: boolean;
}

export interface UsernameGlow {
    enabled: boolean;
    color?: string;
    intensity: number;
}

export interface CustomStatus {
    text: string;
    emoji?: string;
    expiresAt: Date | null;
    updatedAt: Date;
}

export interface NotificationSound {
    id: string;
    name: string;
    url: string;
    enabled: boolean;
    volume?: number;
    normalizationGain?: number;
}

export interface KeybindBinding {
    code: string;
    ctrl?: boolean;
    alt?: boolean;
    shift?: boolean;
    meta?: boolean;
}

export type UserKeybinds = Record<string, KeybindBinding | null>;

export type SessionDuration = '1d' | '7d' | '30d' | '90d';

export interface UserSettings {
    muteNotifications?: boolean;
    ownMessagesAlign?: MessageAlignment;
    otherMessagesAlign?: MessageAlignment;
    showYouLabel?: boolean;
    ownMessageColor?: string;
    otherMessageColor?: string;
    disableCustomUsernameFonts?: boolean;
    disableCustomUsernameColors?: boolean;
    disableCustomUsernameGlow?: boolean;
    limitedAnimations?: boolean;
    showUsersPronouns?: boolean;
    customFontUrl?: string;
    customFontFamily?: string;
    notificationSounds?: NotificationSound[];
    notificationVolume?: number;
    useDefaultSounds?: boolean;
    use24HourTime?: boolean;
    keybinds?: UserKeybinds;
    sessionDuration?: SessionDuration;
}

export interface ServerFolder {
    id: string;
    name: string;
    color: string;
    serverIds: string[];
}

export interface ServerSettings {
    order: (string | ServerFolder)[];
}

export interface AdminPermissions {
    adminAccess?: boolean;
    viewUsers?: boolean;
    manageUsers?: boolean;
    manageBadges?: boolean;
    banUsers?: boolean;
    viewBans?: boolean;
    warnUsers?: boolean;
    viewLogs?: boolean;
    viewReports?: boolean;
    manageServer?: boolean;
    manageInvites?: boolean;
    manageBots?: boolean;
}

export interface PrivacySettings {
    privateProfile: boolean;
    hideDisplayName: boolean;
    hidePronouns: boolean;
    hideConnections: boolean;
    hideBio: boolean;
    hideStatus: boolean;
}

export type { BadgeIcon };

export interface Badge {
    id: string;
    name: string;
    description: string;
    icon: BadgeIcon;
    iconImage?: string;
    color: string;
    createdAt: string;
}

export interface UserConnection {
    id: string;
    type: 'Website';
    value: string;
    status?: 'pending' | 'verified';
    recordType?: 'TXT' | 'HTTPS';
    recordName?: string;
    recordValue?: string;
    filePath?: string;
    fileUrl?: string;
    fileContent?: string;
    expiresAt?: string;
}

export interface CreateWebsiteConnectionResponse {
    message: string;
    connectionId: string;
    recordType: 'TXT';
    recordName: string;
    recordValue: string;
    filePath: string;
    fileUrl: string;
    fileContent: string;
    expiresAt: string;
}

export interface User {
    id: string;
    login?: string;
    username: string;
    nickname?: string | null;
    isBot?: boolean;
    botVerified?: boolean;
    displayName?: string | null;
    profilePicture?: string;
    usernameFont?: UsernameFont;
    usernameGradient?: UsernameGradient;
    usernameGlow?: UsernameGlow;
    language?: string;
    customStatus?: CustomStatus | null;
    presenceStatus?: PresenceStatus;
    createdAt: Date;
    permissions?: AdminPermissions;
    deletedAt?: Date;
    deletedReason?: string;
    anonymizedUsername?: string;
    bio?: string;
    pronouns?: string;
    timezone?: string | null;
    country?: string | null;
    city?: string | null;
    badges?: Badge[];
    decorationId?: string;

    settings?: UserSettings;
    banner?: string;
    bannerColor?: string;
    profilePrimaryColor?: string;
    profileAccentColor?: string;
    serverSettings?: ServerSettings;
    totpEnabled?: boolean;
    passwordless?: boolean;
    connections?: UserConnection[];
    activeMute?: {
        reason: string;
        expirationTimestamp?: string | Date | null;
    } | null;
    privacySettings?: PrivacySettings;
    isPrivate?: boolean;
}
