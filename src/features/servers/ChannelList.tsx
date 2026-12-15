import React, { useCallback, useEffect, useMemo, useReducer } from 'react';

import { useVirtualizer } from '@tanstack/react-virtual';
import { Reorder, motion } from 'framer-motion';

import { usePings } from '@/api/pings/pings.queries';
import {
    useServerDetails,
    useVoiceStates,
} from '@/api/servers/servers.queries';
import type { Category, Channel } from '@/api/servers/servers.types';
import { useChannelClick } from '@/features/servers/hooks/useChannelClick';
import { useChannelListMenus } from '@/features/servers/hooks/useChannelListMenus';
import { useChannelListReorder } from '@/features/servers/hooks/useChannelListReorder';
import { useChannelAccessMap } from '@/hooks/usePermissions';
import { useAppSelector } from '@/store/hooks';
import { ContextMenu } from '@/ui/primitives/ContextMenu';
import { mergeReducer } from '@/utils/mergeReducer';
import { wsMessages } from '@/ws/messages';

import { ChannelListModals } from './ChannelListModals';
import { ChannelListRow } from './ChannelListRow';
import { getRowBackgrounds } from './channelListModel';

interface ChannelListProps {
    channels: Channel[];
    categories: Category[];
    selectedChannelId: string | null;
    scrollRef: React.RefObject<HTMLDivElement | null>;
    hiddenChannelIds?: string[];
    hiddenCategoryIds?: string[];
}

interface ChannelListUiState {
    settingsCategory: Category | null;
    settingsChannel: Channel | null;
    selectedLinkChannel: Channel | null;
    createModalOpen: boolean;
    createCategoryModalOpen: boolean;
    createCategoryId: string | null;
    isLeaveModalOpen: boolean;
    isMobile: boolean;
}

const EMPTY_IDS: string[] = [];

/**
 * @description Renders the list of channels grouped by categories.
 */
export const ChannelList = ({
    channels,
    categories,
    selectedChannelId,
    scrollRef,
    hiddenChannelIds = EMPTY_IDS,
    hiddenCategoryIds = EMPTY_IDS,
}: ChannelListProps) => {
    const selectedServerId = useAppSelector(
        (state): string | null => state.nav.selectedServerId,
    );
    const voiceParticipants = useAppSelector(
        (state): Record<string, string[]> => state.voice.voiceParticipants,
    );
    const { data: pingsData } = usePings();

    const channelPings = useMemo((): Record<string, number> => {
        const counts: Record<string, number> = {};
        for (const p of pingsData?.pings || []) {
            if (p.channelId) {
                counts[p.channelId] = (counts[p.channelId] || 0) + 1;
            }
        }
        return counts;
    }, [pingsData]);

    const [ui, patchUi] = useReducer(mergeReducer<ChannelListUiState>, {
        settingsCategory: null,
        settingsChannel: null,
        selectedLinkChannel: null,
        createModalOpen: false,
        createCategoryModalOpen: false,
        createCategoryId: null,
        isLeaveModalOpen: false,
        isMobile: window.innerWidth < 768,
    });
    const {
        settingsCategory,
        settingsChannel,
        selectedLinkChannel,
        createModalOpen,
        createCategoryModalOpen,
        createCategoryId,
        isLeaveModalOpen,
        isMobile,
    } = ui;

    const {
        accessByChannelId,
        canManageChannels,
        isLoading: isPermissionLoading,
        isOwner,
    } = useChannelAccessMap(selectedServerId, channels, categories);
    const { data: server } = useServerDetails(selectedServerId);

    useVoiceStates(selectedServerId);

    const existingCategoryIds = useMemo(
        (): Set<string> => new Set(categories.map((cat): string => cat.id)),
        [categories],
    );
    const hiddenChannels = useMemo(
        (): Set<string> => new Set(hiddenChannelIds),
        [hiddenChannelIds],
    );
    const hiddenCategories = useMemo(
        (): Set<string> => new Set(hiddenCategoryIds),
        [hiddenCategoryIds],
    );

    const {
        visibleItems,
        collapsedCategories,
        isReordering,
        activeItemId,
        syncLock,
        toggleCategory,
        handleReorder,
        handleDragEnd,
        handleDragStartItem,
        handleMoveToCategory,
        handleMoveItemMobile,
    } = useChannelListReorder({
        channels,
        categories,
        selectedServerId,
        canManageChannels,
        existingCategoryIds,
        hiddenChannels,
        hiddenCategories,
    });

    const dropIndicatorIndex = useMemo((): number | null => {
        if (!isReordering || !activeItemId) return null;
        const index = visibleItems.findIndex(
            (item): boolean => item.id === activeItemId,
        );
        return index === -1 ? null : index;
    }, [isReordering, activeItemId, visibleItems]);

    const draggingCategoryId = useMemo((): string | null => {
        if (!isReordering || !activeItemId) return null;
        const active = visibleItems.find(
            (item): boolean => item.id === activeItemId,
        );
        return active?.type === 'category' ? active.id : null;
    }, [isReordering, activeItemId, visibleItems]);

    const handleEditChannel = useCallback((channel: Channel): void => {
        patchUi({ settingsChannel: channel });
    }, []);

    const handleEditCategory = useCallback((category: Category): void => {
        patchUi({ settingsCategory: category });
    }, []);

    const handleCreateChannel = useCallback(
        (categoryId: string | null): void => {
            patchUi({
                createCategoryId: categoryId,
                createModalOpen: true,
            });
        },
        [],
    );

    const handleCreateCategory = useCallback((): void => {
        patchUi({ createCategoryModalOpen: true });
    }, []);

    const handleLeaveServer = useCallback((): void => {
        patchUi({ isLeaveModalOpen: true });
    }, []);

    const { getChannelMenuItems, getCategoryMenuItems, getGlobalMenuItems } =
        useChannelListMenus({
            channels,
            categories,
            canManageChannels,
            isMobile,
            isOwner,
            selectedServerId,
            handleMoveItemMobile,
            handleMoveToCategory,
            onEditChannel: handleEditChannel,
            onEditCategory: handleEditCategory,
            onCreateChannel: handleCreateChannel,
            onCreateCategory: handleCreateCategory,
            onLeaveServer: handleLeaveServer,
        });

    // eslint-disable-next-line react-hooks/incompatible-library
    const rowVirtualizer = useVirtualizer({
        count: visibleItems.length,
        getItemKey: useCallback(
            (index: number): string =>
                visibleItems[index]?.id ?? index.toString(),
            [visibleItems],
        ),
        getScrollElement: (): HTMLDivElement | null => scrollRef.current,
        estimateSize: useCallback(
            (index: number): number => {
                const item = visibleItems[index];
                if (!item) return 0;
                if (item.type === 'category') return 32;
                if (item.type === 'channel' && item.data.type === 'voice') {
                    const participants = voiceParticipants[item.id] || [];
                    return 32 + participants.length * 28;
                }
                return 32;
            },
            [visibleItems, voiceParticipants],
        ),
        measureElement: (el): number => el.getBoundingClientRect().height,
        overscan: 10,
    });

    useEffect((): (() => void) => {
        const handleResize = (): void => {
            patchUi({ isMobile: window.innerWidth < 768 });
        };
        window.addEventListener('resize', handleResize);
        return (): void => {
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    // Mark channel as read when opened
    useEffect((): void => {
        if (!selectedChannelId || !selectedServerId) return;

        const channel = channels.find(
            (c): boolean => c.id === selectedChannelId,
        );
        if (!channel) return;

        const isUnread =
            channel.lastMessageAt &&
            (!channel.lastReadAt ||
                new Date(channel.lastMessageAt) > new Date(channel.lastReadAt));

        if (isUnread) {
            wsMessages.markChannelRead(selectedServerId, selectedChannelId);
        }
    }, [selectedChannelId, selectedServerId, channels]);

    const handleSelectLinkChannel = useCallback((channel: Channel): void => {
        patchUi({ selectedLinkChannel: channel });
    }, []);

    const handleCreateChannelInCategory = useCallback(
        (categoryId: string): void => {
            patchUi({
                createCategoryId: categoryId,
                createModalOpen: true,
            });
        },
        [],
    );

    const handleChannelClick = useChannelClick({
        activeItemId,
        isReordering,
        syncLock,
        selectedServerId,
        onSelectLinkChannel: handleSelectLinkChannel,
    });

    const handleRowDragEnd = useCallback((): void => {
        void handleDragEnd();
    }, [handleDragEnd]);

    const renderedItems = isReordering
        ? visibleItems.map((item) => ({ item, virtualRow: null }))
        : rowVirtualizer.getVirtualItems().flatMap((virtualRow) => {
              const item = visibleItems[virtualRow.index];
              return item ? [{ item, virtualRow }] : [];
          });
    const rowBackgrounds = isReordering
        ? undefined
        : getRowBackgrounds(visibleItems, rowVirtualizer.measurementsCache);

    return (
        <ContextMenu className="flex-1" items={getGlobalMenuItems()}>
            <div className="flex min-h-full flex-col space-y-0.5 px-2">
                <div className="relative">
                    <Reorder.Group
                        axis="y"
                        className="relative space-y-0.5"
                        style={{
                            height: isReordering
                                ? 'auto'
                                : `${rowVirtualizer.getTotalSize()}px`,
                        }}
                        values={visibleItems}
                        onReorder={handleReorder}
                    >
                        {renderedItems.map(
                            ({ item, virtualRow }, index): React.ReactNode => {
                                const channelAccess =
                                    item.type === 'channel'
                                        ? accessByChannelId.get(item.id)
                                        : undefined;

                                return (
                                    <React.Fragment key={item.id}>
                                        {dropIndicatorIndex === index ? (
                                            <motion.div
                                                layout
                                                className="mx-2 h-0.5 shrink-0 rounded-full bg-success"
                                                data-testid="drop-indicator"
                                            />
                                        ) : null}
                                        <ChannelListRow
                                            background={rowBackgrounds?.get(
                                                item.id,
                                            )}
                                            canConnect={
                                                channelAccess?.canConnect ??
                                                false
                                            }
                                            canManageChannels={
                                                canManageChannels
                                            }
                                            canViewChannels={
                                                channelAccess?.canViewChannels ??
                                                false
                                            }
                                            channelPings={channelPings}
                                            collapsedCategories={
                                                collapsedCategories
                                            }
                                            draggingCategoryId={
                                                draggingCategoryId
                                            }
                                            existingCategoryIds={
                                                existingCategoryIds
                                            }
                                            getCategoryMenuItems={
                                                getCategoryMenuItems
                                            }
                                            getChannelMenuItems={
                                                getChannelMenuItems
                                            }
                                            isMobile={isMobile}
                                            isPermissionLoading={
                                                isPermissionLoading
                                            }
                                            isReordering={isReordering}
                                            item={item}
                                            measureElement={
                                                rowVirtualizer.measureElement
                                            }
                                            selectedChannelId={
                                                selectedChannelId
                                            }
                                            selectedServerId={selectedServerId}
                                            virtualRow={virtualRow}
                                            voiceParticipants={
                                                voiceParticipants
                                            }
                                            onChannelClick={handleChannelClick}
                                            onCreateChannelInCategory={
                                                handleCreateChannelInCategory
                                            }
                                            onDragEnd={handleRowDragEnd}
                                            onDragStart={handleDragStartItem}
                                            onEditCategory={handleEditCategory}
                                            onEditChannel={handleEditChannel}
                                            onToggleCategory={toggleCategory}
                                        />
                                    </React.Fragment>
                                );
                            },
                        )}
                    </Reorder.Group>
                </div>

                <ChannelListModals
                    createCategoryId={createCategoryId}
                    createCategoryModalOpen={createCategoryModalOpen}
                    createModalOpen={createModalOpen}
                    isLeaveModalOpen={isLeaveModalOpen}
                    selectedLinkChannel={selectedLinkChannel}
                    selectedServerId={selectedServerId}
                    serverName={server?.name || ''}
                    settingsCategory={settingsCategory}
                    settingsChannel={settingsChannel}
                    onCloseCategorySettings={(): void => {
                        patchUi({ settingsCategory: null });
                    }}
                    onCloseChannelSettings={(): void => {
                        patchUi({ settingsChannel: null });
                    }}
                    onCloseCreateCategory={(): void => {
                        patchUi({ createCategoryModalOpen: false });
                    }}
                    onCloseCreateChannel={(): void => {
                        patchUi({
                            createModalOpen: false,
                            createCategoryId: null,
                        });
                    }}
                    onCloseLeave={(): void => {
                        patchUi({ isLeaveModalOpen: false });
                    }}
                    onCloseLink={(): void => {
                        patchUi({ selectedLinkChannel: null });
                    }}
                    onConfirmLink={(): void => {
                        window.open(
                            selectedLinkChannel?.link || '#',
                            '_blank',
                            'noopener,noreferrer',
                        );
                        patchUi({ selectedLinkChannel: null });
                    }}
                />
            </div>
        </ContextMenu>
    );
};
