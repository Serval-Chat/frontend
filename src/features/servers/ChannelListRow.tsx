import React from 'react';

import { useQueryClient } from '@tanstack/react-query';
import type { VirtualItem } from '@tanstack/react-virtual';
import { Reorder } from 'framer-motion';
import { ChevronDown, Plus, Settings } from 'lucide-react';

import { chatApi } from '@/api/chat/chat.api';
import { CHAT_QUERY_KEYS, LIMIT } from '@/api/chat/chat.queries';
import type { Category, Channel } from '@/api/servers/servers.types';
import { ContextMenu } from '@/ui/primitives/ContextMenu';
import type { ContextMenuItem } from '@/ui/primitives/ContextMenu';
import { IconButton } from '@/ui/primitives/IconButton';
import { Pressable } from '@/ui/primitives/Pressable';
import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';

import { CategoryBackgroundSlice } from './CategoryBackgroundSlice';
import { ChannelItem } from './ChannelItem';
import type { ListItem, RowBackground } from './channelListModel';

interface ChannelRowProps {
    channel: Channel;
    selectedServerId: string | null;
    isActive: boolean;
    connectedUserIds: string[] | undefined;
    channelPings: Record<string, number>;
    canManageChannels: boolean;
    canViewChannels: boolean;
    canConnect: boolean;
    isPermissionLoading: boolean;
    handleChannelClick: (channel: Channel) => void;
    setSettingsChannel: (channel: Channel) => void;
    getChannelMenuItems: (channel: Channel) => ContextMenuItem[];
}

const ChannelRow = React.memo(
    ({
        channel,
        selectedServerId,
        isActive,
        connectedUserIds,
        channelPings,
        canManageChannels,
        canViewChannels,
        canConnect,
        isPermissionLoading,
        handleChannelClick,
        setSettingsChannel,
        getChannelMenuItems,
    }: ChannelRowProps) => {
        const queryClient = useQueryClient();

        const handleMouseEnter = React.useCallback((): void => {
            if (channel.type !== 'text' || !selectedServerId) return;

            void queryClient.prefetchInfiniteQuery({
                queryKey: CHAT_QUERY_KEYS.channelMessages(
                    selectedServerId,
                    channel.id,
                    null,
                ),
                queryFn: ({ pageParam }) =>
                    chatApi.getChannelMessages(
                        selectedServerId,
                        channel.id,
                        LIMIT,
                        pageParam as string | undefined,
                    ),
                initialPageParam: undefined,
                staleTime: Infinity,
            });
        }, [queryClient, selectedServerId, channel.id, channel.type]);

        // Only hide if loading is finished and canView is explicitly false
        if (!isPermissionLoading && !canViewChannels) {
            console.warn(
                `[ChannelRow] Hiding channel "${channel.name}" (${channel.id}) - viewChannels=false.`,
                {
                    channelPermissionOverrides: channel.permissions,
                    serverId: selectedServerId,
                },
            );
            return null;
        }

        const isUnread =
            !isActive &&
            channel.type !== 'link' &&
            channel.lastMessageAt &&
            (!channel.lastReadAt ||
                new Date(channel.lastMessageAt) > new Date(channel.lastReadAt));

        return (
            <ContextMenu
                className="block w-full"
                items={getChannelMenuItems(channel)}
                key={channel.id}
            >
                <ChannelItem
                    connectedUserIds={connectedUserIds}
                    disabled={
                        channel.type === 'voice' ? !canConnect : undefined
                    }
                    emoji={channel.emoji}
                    emojiType={channel.emojiType}
                    icon={channel.icon}
                    isActive={isActive}
                    isUnread={!!isUnread}
                    name={channel.name}
                    pingCount={channelPings[channel.id]}
                    type={channel.type}
                    onClick={(): void => {
                        handleChannelClick(channel);
                    }}
                    onMouseEnter={handleMouseEnter}
                    onSettingsClick={
                        canManageChannels
                            ? (e): void => {
                                  e.stopPropagation();
                                  setSettingsChannel(channel);
                              }
                            : undefined
                    }
                />
            </ContextMenu>
        );
    },
);

ChannelRow.displayName = 'ChannelRow';

const REORDER_WHILE_DRAG = {
    scale: 1.02,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: '4px',
};

interface ReorderRowProps {
    item: ListItem;
    virtualRow: VirtualItem | null;
    measureElement: (el: HTMLElement | null) => void;
    background: RowBackground | undefined;
    dragEnabled: boolean;
    onDragEnd: () => void;
    onDragStart: (id: string) => void;
    children: React.ReactNode;
}

const ReorderRow = ({
    item,
    virtualRow,
    measureElement,
    background,
    dragEnabled,
    onDragEnd,
    onDragStart,
    children,
}: ReorderRowProps): React.ReactNode => (
    <Reorder.Item
        className="m-0 w-full p-0"
        // read by the virtualizer's measureElement to map measurements back to
        // rows; without it, dynamic channel-row heights break.
        data-index={virtualRow ? virtualRow.index : undefined}
        dragListener={dragEnabled}
        layout={virtualRow ? undefined : 'position'}
        ref={virtualRow ? measureElement : undefined}
        style={
            virtualRow
                ? {
                      position: 'absolute',
                      top: `${virtualRow.start}px`,
                      left: 0,
                      width: '100%',
                  }
                : {}
        }
        value={item}
        whileDrag={REORDER_WHILE_DRAG}
        onDragEnd={onDragEnd}
        onDragStart={(): void => {
            onDragStart(item.id);
        }}
    >
        {background ? (
            <>
                <CategoryBackgroundSlice
                    background={background}
                    testId={`category-background-${item.id}`}
                />
                <div className="relative">{children}</div>
            </>
        ) : (
            children
        )}
    </Reorder.Item>
);

interface ChannelListRowProps {
    item: ListItem;
    virtualRow: VirtualItem | null;
    measureElement: (el: HTMLElement | null) => void;
    background?: RowBackground;
    canManageChannels: boolean;
    isMobile: boolean;
    isReordering: boolean;
    collapsedCategories: Record<string, boolean>;
    draggingCategoryId: string | null;
    existingCategoryIds: Set<string>;
    selectedChannelId: string | null;
    selectedServerId: string | null;
    channelPings: Record<string, number>;
    canViewChannels: boolean;
    canConnect: boolean;
    isPermissionLoading: boolean;
    voiceParticipants: Record<string, string[]>;
    getCategoryMenuItems: (category: Category) => ContextMenuItem[];
    getChannelMenuItems: (channel: Channel) => ContextMenuItem[];
    onToggleCategory: (categoryId: string) => void;
    onEditCategory: (category: Category) => void;
    onCreateChannelInCategory: (categoryId: string) => void;
    onEditChannel: (channel: Channel) => void;
    onChannelClick: (channel: Channel) => void;
    onDragEnd: () => void;
    onDragStart: (id: string) => void;
}

export const ChannelListRow = React.memo(
    ({
        item,
        virtualRow,
        measureElement,
        background,
        canManageChannels,
        isMobile,
        isReordering,
        collapsedCategories,
        draggingCategoryId,
        existingCategoryIds,
        selectedChannelId,
        selectedServerId,
        channelPings,
        canViewChannels,
        canConnect,
        isPermissionLoading,
        voiceParticipants,
        getCategoryMenuItems,
        getChannelMenuItems,
        onToggleCategory,
        onEditCategory,
        onCreateChannelInCategory,
        onEditChannel,
        onChannelClick,
        onDragEnd,
        onDragStart,
    }: ChannelListRowProps): React.ReactNode => {
        const dragEnabled = canManageChannels && !isMobile;

        if (item.type === 'category') {
            const category = item.data;
            const isCollapsed = collapsedCategories[category.id];

            return (
                <ReorderRow
                    background={background}
                    dragEnabled={dragEnabled}
                    item={item}
                    measureElement={measureElement}
                    virtualRow={virtualRow}
                    onDragEnd={onDragEnd}
                    onDragStart={onDragStart}
                >
                    <ContextMenu
                        className="m-0 w-full p-0 pt-3"
                        items={getCategoryMenuItems(category)}
                    >
                        <div
                            className={cn(
                                'group flex items-center px-1 select-none',
                                category.backgroundImage && 'py-1',
                            )}
                        >
                            <Pressable
                                className="flex min-h-6 min-w-0 flex-1 cursor-pointer items-center overflow-hidden border-0 bg-transparent p-0 text-left"
                                onClick={(e): void => {
                                    e.stopPropagation();
                                    onToggleCategory(category.id);
                                }}
                            >
                                <ChevronDown
                                    className={cn(
                                        'mr-0.5 h-3 w-3 shrink-0 text-muted-foreground transition-transform duration-200',
                                        isCollapsed ? '-rotate-90' : '',
                                    )}
                                />
                                <Text
                                    className="truncate text-[12px] font-extrabold transition-colors group-hover:text-foreground/80"
                                    tracking="wider"
                                    transform="uppercase"
                                    variant="muted"
                                >
                                    {category.name}
                                </Text>
                            </Pressable>
                            {canManageChannels ? (
                                <div className="flex opacity-0 transition-opacity group-hover:opacity-100">
                                    <IconButton
                                        icon={Settings}
                                        iconSize={16}
                                        style={{
                                            paddingInline: '3px',
                                            paddingBlock: '3px',
                                        }}
                                        title="Edit Category"
                                        variant="ghost"
                                        onClick={(e): void => {
                                            e.stopPropagation();
                                            onEditCategory(category);
                                        }}
                                    />
                                    <IconButton
                                        icon={Plus}
                                        iconSize={16}
                                        style={{
                                            paddingInline: '3px',
                                            paddingBlock: '3px',
                                        }}
                                        title="Create Channel"
                                        variant="ghost"
                                        onClick={(e): void => {
                                            e.stopPropagation();
                                            onCreateChannelInCategory(
                                                category.id,
                                            );
                                        }}
                                    />
                                </div>
                            ) : null}
                        </div>
                    </ContextMenu>
                </ReorderRow>
            );
        }

        const channel = item.data;
        const isCollapsed =
            channel.categoryId && existingCategoryIds.has(channel.categoryId)
                ? collapsedCategories[channel.categoryId]
                : false;

        if (isCollapsed && !isReordering) return null;

        const dimmed =
            draggingCategoryId !== null &&
            channel.categoryId !== draggingCategoryId;

        return (
            <ReorderRow
                background={background}
                dragEnabled={dragEnabled}
                item={item}
                measureElement={measureElement}
                virtualRow={virtualRow}
                onDragEnd={onDragEnd}
                onDragStart={onDragStart}
            >
                <div
                    className={cn(
                        'transition-all duration-150',
                        dimmed && 'opacity-40 grayscale',
                    )}
                >
                    <ChannelRow
                        canConnect={canConnect}
                        canManageChannels={canManageChannels}
                        canViewChannels={canViewChannels}
                        channel={channel}
                        channelPings={channelPings}
                        connectedUserIds={
                            channel.type === 'voice'
                                ? voiceParticipants[channel.id]
                                : undefined
                        }
                        getChannelMenuItems={getChannelMenuItems}
                        handleChannelClick={onChannelClick}
                        isActive={selectedChannelId === channel.id}
                        isPermissionLoading={isPermissionLoading}
                        selectedServerId={selectedServerId}
                        setSettingsChannel={onEditChannel}
                    />
                </div>
            </ReorderRow>
        );
    },
);

ChannelListRow.displayName = 'ChannelListRow';
