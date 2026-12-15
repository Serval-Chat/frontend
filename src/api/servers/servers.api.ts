import { apiClient } from '@/api/client';
import type { Emoji } from '@/api/emojis/emojis.types';
import type { ServerSettings } from '@/api/users/users.types';

import type {
    Category,
    Channel,
    DiscoveryServersResponse,
    Role,
    RolePermissions,
    Server,
    ServerBan,
    ServerDiscoveryStatus,
    ServerMember,
    ServerOnboardingSettings,
    ServerOnboardingState,
} from './servers.types';

export interface Sticker {
    id: string;
    name: string;
    imageUrl: string;
    serverId: string;
    createdBy: string;
    createdAt?: string;
}

export const serversApi = {
    getServers: async (): Promise<Server[]> => {
        const response = await apiClient.get<Server[]>('/api/v1/servers');
        return response.data;
    },

    getUnreadStatus: async (): Promise<
        Record<string, { hasUnread: boolean; pingCount: number }>
    > => {
        const response = await apiClient.get<
            Record<string, { hasUnread: boolean; pingCount: number }>
        >('/api/v1/servers/unread');
        return response.data;
    },

    searchDiscoveryServers: async (params: {
        q?: string;
        tags?: string[];
        limit?: number;
        cursor?: string;
    }): Promise<DiscoveryServersResponse> => {
        const response = await apiClient.get<DiscoveryServersResponse>(
            '/api/v1/discovery/servers',
            {
                params,
                paramsSerializer: {
                    indexes: null,
                },
            },
        );
        return response.data;
    },

    createServer: async (
        name: string,
        icon?: File,
    ): Promise<{ server: Server; channel: Channel }> => {
        const response = await apiClient.post<{
            server: Server;
            channel: Channel;
        }>('/api/v1/servers', { name });

        if (icon) {
            await serversApi.uploadServerIcon(response.data.server.id, icon);
        }

        return response.data;
    },

    joinServer: async (inviteCode: string): Promise<{ serverId: string }> => {
        const response = await apiClient.post<{ serverId: string }>(
            `/api/v1/invites/${inviteCode}/join`,
        );
        return response.data;
    },

    getServerDetails: async (serverId: string): Promise<Server> => {
        const response = await apiClient.get<Server>(
            `/api/v1/servers/${serverId}`,
        );
        return response.data;
    },

    getDiscoveryStatus: async (
        serverId: string,
    ): Promise<ServerDiscoveryStatus> => {
        const response = await apiClient.get<ServerDiscoveryStatus>(
            `/api/v1/servers/${serverId}/discovery-status`,
        );
        return response.data;
    },

    getChannels: async (serverId: string): Promise<Channel[]> => {
        const response = await apiClient.get<Channel[]>(
            `/api/v1/servers/${serverId}/channels`,
        );
        return response.data;
    },

    getCategories: async (serverId: string): Promise<Category[]> => {
        const response = await apiClient.get<Category[]>(
            `/api/v1/servers/${serverId}/categories`,
        );
        return response.data;
    },

    getRoles: async (serverId: string): Promise<Role[]> => {
        const response = await apiClient.get<Role[]>(
            `/api/v1/servers/${serverId}/roles`,
        );
        return response.data;
    },

    getOnboardingSettings: async (
        serverId: string,
    ): Promise<ServerOnboardingSettings> => {
        const response = await apiClient.get<ServerOnboardingSettings>(
            `/api/v1/servers/${serverId}/onboarding-settings`,
        );
        return response.data;
    },

    updateOnboardingSettings: async (
        serverId: string,
        updates: Partial<ServerOnboardingSettings>,
    ): Promise<ServerOnboardingSettings> => {
        const response = await apiClient.patch<ServerOnboardingSettings>(
            `/api/v1/servers/${serverId}/onboarding-settings`,
            updates,
        );
        return response.data;
    },

    getOnboarding: async (serverId: string): Promise<ServerOnboardingState> => {
        const response = await apiClient.get<ServerOnboardingState>(
            `/api/v1/servers/${serverId}/onboarding`,
        );
        return response.data;
    },

    acceptOnboardingRules: async (serverId: string): Promise<ServerMember> => {
        const response = await apiClient.post<ServerMember>(
            `/api/v1/servers/${serverId}/onboarding/accept-rules`,
        );
        return response.data;
    },

    updateSelfRoles: async (
        serverId: string,
        roleIds: string[],
    ): Promise<ServerMember> => {
        const response = await apiClient.patch<ServerMember>(
            `/api/v1/servers/${serverId}/self-roles`,
            { roleIds },
        );
        return response.data;
    },

    updateChannelPreferences: async (
        serverId: string,
        preferences: {
            hiddenChannelIds: string[];
            hiddenCategoryIds: string[];
        },
    ): Promise<ServerMember> => {
        const response = await apiClient.patch<ServerMember>(
            `/api/v1/servers/${serverId}/channel-preferences`,
            preferences,
        );
        return response.data;
    },

    completeOnboarding: async (serverId: string): Promise<ServerMember> => {
        const response = await apiClient.post<ServerMember>(
            `/api/v1/servers/${serverId}/onboarding/complete`,
        );
        return response.data;
    },

    addRoleToMember: async (
        serverId: string,
        userId: string,
        roleId: string,
    ): Promise<ServerMember> => {
        const response = await apiClient.post<ServerMember>(
            `/api/v1/servers/${serverId}/members/${userId}/roles/${roleId}`,
        );
        return response.data;
    },

    removeRoleFromMember: async (
        serverId: string,
        userId: string,
        roleId: string,
    ): Promise<ServerMember> => {
        const response = await apiClient.delete<ServerMember>(
            `/api/v1/servers/${serverId}/members/${userId}/roles/${roleId}`,
        );
        return response.data;
    },

    getMembers: async (serverId: string): Promise<ServerMember[]> => {
        const response = await apiClient.get<ServerMember[]>(
            `/api/v1/servers/${serverId}/members`,
        );
        return response.data;
    },

    getEmojis: async (serverId: string): Promise<Emoji[]> => {
        const response = await apiClient.get<Emoji[]>(
            `/api/v1/servers/${serverId}/emojis`,
        );
        return response.data;
    },

    uploadEmoji: async (
        serverId: string,
        name: string,
        file: File,
    ): Promise<Emoji> => {
        const formData = new FormData();
        formData.append('emoji', file);
        formData.append('name', name);
        const response = await apiClient.post<Emoji>(
            `/api/v1/servers/${serverId}/emojis`,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            },
        );
        return response.data;
    },

    deleteEmoji: async (serverId: string, emojiId: string): Promise<void> => {
        await apiClient.delete(`/api/v1/servers/${serverId}/emojis/${emojiId}`);
    },

    deleteChannel: async (
        serverId: string,
        channelId: string,
    ): Promise<void> => {
        await apiClient.delete(
            `/api/v1/servers/${serverId}/channels/${channelId}`,
        );
    },

    reorderChannels: async (
        serverId: string,
        channelPositions: { channelId: string; position: number }[],
    ): Promise<void> => {
        await apiClient.patch(`/api/v1/servers/${serverId}/channels/reorder`, {
            channelPositions,
        });
    },

    reorderCategories: async (
        serverId: string,
        categoryPositions: { categoryId: string; position: number }[],
    ): Promise<void> => {
        await apiClient.patch(
            `/api/v1/servers/${serverId}/categories/reorder`,
            {
                categoryPositions,
            },
        );
    },

    updateChannel: async (
        serverId: string,
        channelId: string,
        updates: Partial<Channel>,
    ): Promise<Channel> => {
        const response = await apiClient.patch<Channel>(
            `/api/v1/servers/${serverId}/channels/${channelId}`,
            updates,
        );
        return response.data;
    },

    getChannelPermissions: async (
        serverId: string,
        channelId: string,
    ): Promise<{ permissions: Record<string, Record<string, boolean>> }> => {
        const response = await apiClient.get<{
            permissions: Record<string, Record<string, boolean>>;
        }>(`/api/v1/servers/${serverId}/channels/${channelId}/permissions`);
        return response.data;
    },

    updateChannelPermissions: async (
        serverId: string,
        channelId: string,
        permissions: Record<string, Record<string, boolean>>,
    ): Promise<{ permissions: Record<string, Record<string, boolean>> }> => {
        const response = await apiClient.patch<{
            permissions: Record<string, Record<string, boolean>>;
        }>(`/api/v1/servers/${serverId}/channels/${channelId}/permissions`, {
            permissions,
        });
        return response.data;
    },

    createChannel: async (
        serverId: string,
        data: {
            name: string;
            type?: 'text' | 'voice' | 'link';
            categoryId?: string;
            position?: number;
            emoji?: string;
            emojiType?: 'custom' | 'unicode';
            link?: string;
        },
    ): Promise<Channel> => {
        const response = await apiClient.post<Channel>(
            `/api/v1/servers/${serverId}/channels`,
            data,
        );
        return response.data;
    },

    createCategory: async (
        serverId: string,
        data: {
            name: string;
            position?: number;
        },
    ): Promise<Category> => {
        const response = await apiClient.post<Category>(
            `/api/v1/servers/${serverId}/categories`,
            data,
        );
        return response.data;
    },

    updateCategory: async (
        serverId: string,
        categoryId: string,
        updates: Partial<Category>,
    ): Promise<Category> => {
        const response = await apiClient.patch<Category>(
            `/api/v1/servers/${serverId}/categories/${categoryId}`,
            updates,
        );
        return response.data;
    },

    setCategoryBackground: async (
        serverId: string,
        categoryId: string,
        background: File | null,
    ): Promise<string | null> => {
        const url = `/api/v1/servers/${serverId}/categories/${categoryId}/background`;
        if (background === null) {
            await apiClient.delete(url);
            return null;
        }
        const formData = new FormData();
        formData.append('background', background);
        const response = await apiClient.post<{ backgroundImage: string }>(
            url,
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } },
        );
        return response.data.backgroundImage;
    },

    deleteCategory: async (
        serverId: string,
        categoryId: string,
    ): Promise<void> => {
        await apiClient.delete(
            `/api/v1/servers/${serverId}/categories/${categoryId}`,
        );
    },

    getCategoryPermissions: async (
        serverId: string,
        categoryId: string,
    ): Promise<{ permissions: Record<string, Record<string, boolean>> }> => {
        const response = await apiClient.get<{
            permissions: Record<string, Record<string, boolean>>;
        }>(`/api/v1/servers/${serverId}/categories/${categoryId}/permissions`);
        return response.data;
    },

    updateCategoryPermissions: async (
        serverId: string,
        categoryId: string,
        permissions: Record<string, Record<string, boolean>>,
    ): Promise<{ permissions: Record<string, Record<string, boolean>> }> => {
        const response = await apiClient.patch<{
            permissions: Record<string, Record<string, boolean>>;
        }>(`/api/v1/servers/${serverId}/categories/${categoryId}/permissions`, {
            permissions,
        });
        return response.data;
    },

    updateServer: async (
        serverId: string,
        updates: Partial<Server>,
    ): Promise<Server> => {
        const response = await apiClient.patch<Server>(
            `/api/v1/servers/${serverId}`,
            updates,
        );
        return response.data;
    },

    flushDeletedMessages: async (
        serverId: string,
    ): Promise<{ deletedCount: number }> => {
        const response = await apiClient.delete<{ deletedCount: number }>(
            `/api/v1/servers/${serverId}/deleted-messages`,
        );
        return response.data;
    },

    uploadServerIcon: async (serverId: string, icon: File): Promise<string> => {
        const formData = new FormData();
        formData.append('icon', icon);
        const response = await apiClient.post<{ icon: string }>(
            `/api/v1/servers/${serverId}/icon`,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            },
        );
        return response.data.icon;
    },

    uploadServerBanner: async (
        serverId: string,
        banner: File,
    ): Promise<string> => {
        const formData = new FormData();
        formData.append('banner', banner);
        const response = await apiClient.post<{ banner: string }>(
            `/api/v1/servers/${serverId}/banner`,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            },
        );
        return response.data.banner;
    },

    deleteServer: async (serverId: string): Promise<void> => {
        await apiClient.delete(`/api/v1/servers/${serverId}`);
    },

    transferOwnership: async (
        serverId: string,
        newOwnerId: string,
    ): Promise<void> => {
        await apiClient.post(`/api/v1/servers/${serverId}/transfer-ownership`, {
            newOwnerId,
        });
    },

    createRole: async (
        serverId: string,
        data: {
            name: string;
            color?: string;
            permissions?: RolePermissions;
        },
    ): Promise<Role> => {
        const response = await apiClient.post<Role>(
            `/api/v1/servers/${serverId}/roles`,
            data,
        );
        return response.data;
    },

    updateRole: async (
        serverId: string,
        roleId: string,
        updates: Partial<Role> & { permissions?: RolePermissions },
    ): Promise<Role> => {
        const response = await apiClient.patch<Role>(
            `/api/v1/servers/${serverId}/roles/${roleId}`,
            updates,
        );
        return response.data;
    },

    uploadRoleIcon: async (
        serverId: string,
        roleId: string,
        icon: File,
    ): Promise<Role> => {
        const formData = new FormData();
        formData.append('icon', icon);
        const response = await apiClient.post<Role>(
            `/api/v1/servers/${serverId}/roles/${roleId}/icon`,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            },
        );
        return response.data;
    },

    deleteRole: async (serverId: string, roleId: string): Promise<void> => {
        await apiClient.delete(`/api/v1/servers/${serverId}/roles/${roleId}`);
    },

    reorderRoles: async (
        serverId: string,
        rolePositions: { roleId: string; position: number }[],
    ): Promise<Role[]> => {
        const response = await apiClient.patch<Role[]>(
            `/api/v1/servers/${serverId}/roles/reorder`,
            {
                rolePositions,
            },
        );
        return response.data;
    },

    kickMember: async (serverId: string, userId: string): Promise<void> => {
        await apiClient.delete(`/api/v1/servers/${serverId}/members/${userId}`);
    },

    banUser: async (
        serverId: string,
        userId: string,
        reason?: string,
        deleteMessageDuration?: string,
    ): Promise<void> => {
        await apiClient.post(`/api/v1/servers/${serverId}/bans`, {
            userId,
            reason,
            deleteMessageDuration,
        });
    },

    unbanUser: async (serverId: string, userId: string): Promise<void> => {
        await apiClient.delete(`/api/v1/servers/${serverId}/bans/${userId}`);
    },

    getBans: async (serverId: string): Promise<ServerBan[]> => {
        const response = await apiClient.get<ServerBan[]>(
            `/api/v1/servers/${serverId}/bans`,
        );
        return response.data;
    },

    markServerRead: async (serverId: string): Promise<void> => {
        await apiClient.post(`/api/v1/servers/${serverId}/ack`);
    },

    getExportState: async (serverId: string, channelId: string) => {
        const response = await apiClient.get<{
            state: 'available' | 'in_progress' | 'cooling_down';
            lastExportAt?: string;
            nextExportAt?: string;
        }>(`/api/v1/servers/${serverId}/channels/${channelId}/export-state`);
        return response.data;
    },

    requestExport: async (
        serverId: string,
        channelId: string,
    ): Promise<{ message: string; jobId: string }> => {
        const response = await apiClient.post<{
            message: string;
            jobId: string;
        }>(`/api/v1/servers/${serverId}/channels/${channelId}/export`);
        return response.data;
    },
    requestServerVerification: async (serverId: string): Promise<void> => {
        await apiClient.post(
            `/api/v1/servers/${serverId}/verification-request`,
        );
    },
    updateServerSettings: async (settings: ServerSettings) => {
        const response = await apiClient.patch<{
            message: string;
            serverSettings: ServerSettings;
        }>('/api/v1/settings/server-settings', settings);
        return response.data;
    },

    getVoiceStates: async (
        serverId: string,
    ): Promise<Record<string, string[]>> => {
        const response = await apiClient.get<Record<string, string[]>>(
            `/api/v1/servers/${serverId}/voice-states`,
        );
        return response.data;
    },

    getVoiceToken: async (
        serverId: string,
        channelId: string,
    ): Promise<{ token: string; url: string }> => {
        console.error(
            '[serversApi] getVoiceToken called but LiveKit is removed',
            { serverId, channelId },
        );
        return { token: '', url: '' };
    },

    leaveServer: async (serverId: string): Promise<void> => {
        await apiClient.delete(`/api/v1/servers/${serverId}/members/me`);
    },

    getAllServerEmojis: async (): Promise<Emoji[]> => {
        const response = await apiClient.get<Emoji[]>('/api/v1/servers/emojis');
        return response.data;
    },
    timeoutMember: async (
        serverId: string,
        userId: string,
        duration: number,
        reason?: string,
    ): Promise<void> => {
        await apiClient.post(
            `/api/v1/servers/${serverId}/members/${userId}/timeout`,
            { duration, reason },
        );
    },

    getStickers: async (serverId: string): Promise<Sticker[]> => {
        const response = await apiClient.get<Sticker[]>(
            `/api/v1/servers/${serverId}/stickers`,
        );
        return response.data;
    },

    getAllStickers: async (): Promise<Sticker[]> => {
        const response = await apiClient.get<Sticker[]>('/api/v1/stickers');
        return response.data;
    },

    uploadSticker: async (
        serverId: string,
        name: string,
        file: File,
    ): Promise<Sticker> => {
        const formData = new FormData();
        formData.append('sticker', file);
        formData.append('name', name);
        const response = await apiClient.post<Sticker>(
            `/api/v1/servers/${serverId}/stickers`,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            },
        );
        return response.data;
    },

    deleteSticker: async (
        serverId: string,
        stickerId: string,
    ): Promise<void> => {
        await apiClient.delete(
            `/api/v1/servers/${serverId}/stickers/${stickerId}`,
        );
    },

    /**
     * Fetches the current typing indicators for a server channel.
     */
    getTypingIndicators: async (
        serverId: string,
        channelId: string,
    ): Promise<{
        typingUsers: { userId: string; username: string; expiresAt: string }[];
    }> => {
        const response = await apiClient.get<{
            typingUsers: {
                userId: string;
                username: string;
                expiresAt: string;
            }[];
        }>(
            `/api/v1/servers/${serverId}/channels/${channelId}/typing-indicators`,
        );
        return response.data;
    },
};
