import { useDeferredValue, useMemo, useRef } from 'react';

import { X } from 'lucide-react';

import type { Role } from '@/api/servers/servers.types';
import { useTertiarySidebarData } from '@/app/shell/hooks/useTertiarySidebarData';
import { DMSidebarSection } from '@/app/shell/sidebar/DMSidebarSection';
import { ServerSidebarSection } from '@/app/shell/sidebar/ServerSidebarSection';
import { useResizable } from '@/hooks/useResizable';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { toggleMobileMemberList } from '@/store/slices/navSlice';
import { Box } from '@/ui/primitives/Box';
import { Pressable } from '@/ui/primitives/Pressable';
import { Resizer } from '@/ui/primitives/Resizer';
import { cn } from '@/utils/cn';

const EMPTY_MEMBER_SECTION_DATA = {
    isLoading: true,
    memberIconRoleMap: new Map<string, Role>(),
    memberRoleMap: new Map<string, Role>(),
    members: undefined,
    roles: undefined,
    serverDetails: undefined,
};

/**
 * @description Tertiary sidebar displaying DM participants or Server members.
 */
interface TertiarySidebarProps {
    selectedFriendId?: null | string;
    selectedServerId?: null | string;
    ignoreUrlMatch?: boolean;
    onMobileClose?: () => void;
    width?: number;
    isResizing?: boolean;
    onResizeMouseDown?: (e: React.MouseEvent) => void;
}

export const TertiarySidebar = ({
    selectedFriendId: selectedFriendIdOverride,
    selectedServerId: selectedServerIdOverride,
    ignoreUrlMatch,
    onMobileClose,
    width: widthOverride,
    isResizing: isResizingOverride,
    onResizeMouseDown,
}: TertiarySidebarProps) => {
    const {
        selectedFriendId,
        selectedServerId,
        me,
        friend,
        serverDetails,
        members,
        isLoadingMembers,
        memberRoleMap,
        memberIconRoleMap,
        roles,
    } = useTertiarySidebarData({
        selectedFriendId: selectedFriendIdOverride,
        selectedServerId: selectedServerIdOverride,
        ignoreUrlMatch,
    });

    const dispatch = useAppDispatch();
    const showMobileMemberList = useAppSelector(
        (state): boolean => state.nav.showMobileMemberList,
    );
    const { width, isResizing, handleMouseDown } = useResizable({
        initialWidth: 240,
        minWidth: 200,
        maxWidth: 480,
        storageKey: 'tertiary-sidebar-width',
        side: 'right',
    });

    const isControlled = widthOverride !== undefined;
    const effectiveWidth = isControlled ? widthOverride : width;
    const effectiveIsResizing = isControlled
        ? (isResizingOverride ?? false)
        : isResizing;
    const effectiveHandleMouseDown = onResizeMouseDown ?? handleMouseDown;

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const memberSectionData = useMemo(
        () => ({
            isLoading: isLoadingMembers,
            memberIconRoleMap,
            memberRoleMap,
            members,
            roles,
            serverDetails,
        }),
        [
            isLoadingMembers,
            memberIconRoleMap,
            memberRoleMap,
            members,
            roles,
            serverDetails,
        ],
    );
    const deferredMemberSectionData = useDeferredValue(
        memberSectionData,
        EMPTY_MEMBER_SECTION_DATA,
    );

    if (!selectedFriendId && !selectedServerId) {
        return null;
    }

    return (
        <Box
            as="aside"
            className={cn(
                'pride-glass relative flex h-full shrink-0 flex-col border-l border-(--member-list-border,var(--border-subtle)) bg-(--member-list-bg,var(--tertiary-bg))',
                'pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]',
                'max-md:fixed max-md:inset-y-0 max-md:right-0 max-md:z-top max-md:!w-64 max-md:shadow-2xl',
                'max-md:transition-transform max-md:duration-300 max-md:ease-[cubic-bezier(0.25,0.46,0.45,0.94)]',
                showMobileMemberList
                    ? 'max-md:translate-x-0'
                    : 'max-md:translate-x-full',
            )}
            style={
                isControlled
                    ? { minWidth: '200px', maxWidth: '480px', width: '100%' }
                    : {
                          width: `${effectiveWidth}px`,
                          minWidth: '200px',
                          maxWidth: '480px',
                      }
            }
        >
            <Resizer
                isResizing={effectiveIsResizing}
                side="left"
                onMouseDown={effectiveHandleMouseDown}
            />

            <Box
                className="custom-scrollbar flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto"
                ref={scrollContainerRef}
            >
                {showMobileMemberList ? (
                    <div className="flex h-12 shrink-0 items-center justify-end px-3 md:hidden">
                        <Pressable
                            aria-label="Close member list"
                            className="p-1 text-muted-foreground transition-colors hover:text-foreground"
                            onClick={(): void | {
                                payload: undefined;
                                type: 'nav/toggleMobileMemberList';
                            } =>
                                onMobileClose
                                    ? onMobileClose()
                                    : dispatch(toggleMobileMemberList())
                            }
                        >
                            <X className="h-4 w-4" />
                        </Pressable>
                    </div>
                ) : null}

                <Box
                    className={cn(
                        'flex min-w-0 flex-col gap-4 p-3',
                        selectedServerId && 'px-1 pt-4',
                    )}
                >
                    {/* DM Context */}
                    {selectedFriendId && friend && me ? (
                        <DMSidebarSection friend={friend} me={me} />
                    ) : null}

                    {/* Server Context */}
                    {selectedServerId ? (
                        <ServerSidebarSection
                            isLoading={deferredMemberSectionData.isLoading}
                            memberIconRoleMap={
                                deferredMemberSectionData.memberIconRoleMap
                            }
                            memberRoleMap={
                                deferredMemberSectionData.memberRoleMap
                            }
                            members={deferredMemberSectionData.members}
                            roles={deferredMemberSectionData.roles}
                            scrollRef={scrollContainerRef}
                            serverDetails={
                                deferredMemberSectionData.serverDetails
                            }
                        />
                    ) : null}
                </Box>
            </Box>
        </Box>
    );
};
