import { useCallback, useEffect, useRef, useState } from 'react';

import {
    AnimatePresence,
    type MotionValue,
    animate,
    useMotionValue,
} from 'framer-motion';
import { m } from 'framer-motion';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import { useMe } from '@/api/users/users.queries';
import { MainContent } from '@/app/layout/MainContent';
import { MobileSwipeContext } from '@/app/shell/MobileSwipeContext';
import { PrimaryNavBar } from '@/app/shell/PrimaryNavBar';
import { SecondaryNavBar } from '@/app/shell/SecondaryNavBar';
import { TertiarySidebar } from '@/app/shell/TertiarySidebar';
import { ActiveVoicePanel } from '@/features/chat/ActiveVoicePanel';
import { UnacknowledgedWarningModal } from '@/features/moderation/UnacknowledgedWarningModal';
import { MiniProfile } from '@/features/users/profile/MiniProfile';
import { useResizable } from '@/hooks/useResizable';
import { useSwipeGesture } from '@/hooks/useSwipeGesture';
import { useAppDispatch, useAppShallowSelector } from '@/store/hooks';
import {
    setSelectedChannelId,
    setSelectedFriendId,
    toggleMobileHomeTab,
    toggleMobileMemberList,
} from '@/store/slices/navSlice';
import { transitions } from '@/ui/animations';
import { Box } from '@/ui/primitives/Box';
import { isServerSubpage } from '@/utils/serverSubpages';

const isMobileViewport = (): boolean =>
    globalThis.window !== undefined &&
    globalThis.matchMedia('(max-width: 767px)').matches;

const SPRING = { type: 'spring', stiffness: 300, damping: 35 } as const;

const DesktopChatLayout = ({
    isSplitViewActive,
    showDesktopMemberList,
    selectedFriendId,
    selectedServerId,
    memberListWidth,
    isMemberListResizing,
    onMemberListResizeStart,
}: {
    isSplitViewActive: boolean;
    showDesktopMemberList: boolean;
    selectedFriendId: string | null;
    selectedServerId: string | null;
    memberListWidth: number;
    isMemberListResizing: boolean;
    onMemberListResizeStart: (e: React.MouseEvent) => void;
}) => (
    <Box className="chat-background fixed inset-0 flex w-full overflow-hidden overscroll-none">
        <Outlet />
        <Box className="flex h-full shrink-0 flex-col">
            <Box className="flex min-h-0 flex-1">
                <PrimaryNavBar />
                <SecondaryNavBar />
            </Box>
            <Box className="border-r border-[var(--channel-sidebar-border,var(--border-subtle))] contain-inline-size">
                <ActiveVoicePanel />
                <MiniProfile />
            </Box>
        </Box>
        <MainContent />
        <AnimatePresence>
            {!isSplitViewActive &&
            showDesktopMemberList &&
            !!(selectedFriendId || selectedServerId) ? (
                <m.div
                    animate={{ width: memberListWidth, opacity: 1 }}
                    className="h-full overflow-hidden"
                    exit={{ width: 0, opacity: 0 }}
                    initial={{ width: 0, opacity: 0 }}
                    key="desktop-member-list"
                    transition={{
                        width: isMemberListResizing
                            ? { duration: 0 }
                            : transitions.sidebar,
                        opacity: transitions.sidebar,
                    }}
                >
                    <TertiarySidebar
                        isResizing={isMemberListResizing}
                        width={memberListWidth}
                        onResizeMouseDown={onMemberListResizeStart}
                    />
                </m.div>
            ) : null}
        </AnimatePresence>
    </Box>
);

const MobileChatLayout = ({
    swipeRef,
    x,
    visualViewportBounds,
    isSplitViewActive,
}: {
    swipeRef: ReturnType<typeof useSwipeGesture>['ref'];
    x: MotionValue<number>;
    visualViewportBounds: { top: number; height: number };
    isSplitViewActive: boolean;
}) => (
    <Box
        className="chat-background fixed right-0 left-0 w-full overflow-hidden overscroll-none"
        ref={swipeRef}
        style={{
            top: visualViewportBounds.top,
            height: visualViewportBounds.height,
        }}
    >
        <Outlet />
        <MobileSwipeContext.Provider value>
            <m.div className="flex h-full" style={{ x, width: '200vw' }}>
                {/* Panel 0: List (PrimaryNavBar + SecondaryNavBar) */}
                <div className="flex h-full w-screen shrink-0 overflow-hidden">
                    <PrimaryNavBar />
                    <div className="h-full min-w-0 flex-1">
                        <SecondaryNavBar />
                    </div>
                </div>
                {/* Panel 1: Chat (MainContent) */}
                <div className="flex h-full w-screen shrink-0 flex-col overflow-hidden">
                    <MainContent />
                </div>
            </m.div>
        </MobileSwipeContext.Provider>
        {/* TertiarySidebar: fixed overlay, slides in from right independently */}
        {isSplitViewActive ? null : <TertiarySidebar />}
    </Box>
);

/**
 * @description Chat page with smooth swipe gesture navigation on mobile.
 */
export const Chat = () => {
    const { data: user, error } = useMe();
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const {
        selectedFriendId,
        selectedServerId,
        selectedChannelId,
        showMobileMemberList,
        navMode,
        mobileHomeTab,
        lastSelectedFriendId,
        lastOpenedChannelByServer,
        isSplitViewActive,
        showDesktopMemberList,
    } = useAppShallowSelector((state) => ({
        selectedFriendId: state.nav.selectedFriendId,
        selectedServerId: state.nav.selectedServerId,
        selectedChannelId: state.nav.selectedChannelId,
        showMobileMemberList: state.nav.showMobileMemberList,
        navMode: state.nav.navMode,
        mobileHomeTab: state.nav.mobileHomeTab,
        lastSelectedFriendId: state.nav.lastSelectedFriendId,
        lastOpenedChannelByServer: state.nav.lastOpenedChannelByServer,
        isSplitViewActive: !!(
            state.nav.splitView.left || state.nav.splitView.right
        ),
        showDesktopMemberList: state.nav.showDesktopMemberList,
    }));

    const [isMobile, setIsMobile] = useState(isMobileViewport);
    const {
        width: memberListWidth,
        isResizing: isMemberListResizing,
        handleMouseDown: onMemberListResizeStart,
    } = useResizable({
        initialWidth: 240,
        minWidth: 200,
        maxWidth: 480,
        storageKey: 'tertiary-sidebar-width',
        side: 'right',
    });
    const [visualViewportBounds, setVisualViewportBounds] = useState({
        top: 0,
        height:
            globalThis.window === undefined
                ? 0
                : window.visualViewport?.height || window.innerHeight,
    });
    useEffect((): (() => void) => {
        const mq = globalThis.matchMedia('(max-width: 767px)');
        const onChange = (e: MediaQueryListEvent): void => {
            setIsMobile(e.matches);
        };
        mq.addEventListener('change', onChange);
        return (): void => {
            mq.removeEventListener('change', onChange);
        };
    }, []);

    useEffect((): (() => void) | undefined => {
        if (!isMobile) return;

        const viewport = window.visualViewport;

        const updateBounds = (): void => {
            setVisualViewportBounds({
                top: viewport?.offsetTop ?? 0,
                height: viewport?.height ?? window.innerHeight,
            });
            window.scrollTo(0, 0);
        };

        updateBounds();
        viewport?.addEventListener('resize', updateBounds);
        viewport?.addEventListener('scroll', updateBounds, { passive: true });
        window.addEventListener('resize', updateBounds);

        return (): void => {
            viewport?.removeEventListener('resize', updateBounds);
            viewport?.removeEventListener('scroll', updateBounds);
            window.removeEventListener('resize', updateBounds);
        };
    }, [isMobile]);

    useEffect((): void => {
        if (error) console.error('Error fetching user:', error);
    }, [user, error]);

    const isServerSubpageView = isServerSubpage(location.pathname);

    // 0 = list view, 1 = chat view OR pending requests view OR server subpage view
    const inChat = !!(selectedFriendId || selectedChannelId);
    const panelIndex =
        inChat || isServerSubpageView
            ? 1
            : navMode === 'friends' && mobileHomeTab === 'requests'
              ? 1
              : 0;
    const targetX = useCallback(
        (): number => -panelIndex * window.innerWidth,
        [panelIndex],
    );

    const targetXRef = useRef<number | null>(null);
    useEffect((): void => {
        targetXRef.current = targetX();
    }, [targetX]);

    const x = useMotionValue(0);

    useEffect((): void => {
        void animate(x, targetX(), SPRING);
    }, [targetX, x]);

    const dragStartXRef = useRef(0);
    const isMobileRef = useRef(isMobile);
    useEffect((): void => {
        isMobileRef.current = isMobile;
    }, [isMobile]);

    const showMobileMemberListRef = useRef(showMobileMemberList);
    useEffect((): void => {
        showMobileMemberListRef.current = showMobileMemberList;
    }, [showMobileMemberList]);

    const handleDragStart = useCallback((): void => {
        if (!isMobileRef.current) return;
        dragStartXRef.current = x.get();
    }, [x]);

    const handleDragMove = useCallback(
        (deltaX: number): void => {
            if (!isMobileRef.current) return;
            if (showMobileMemberListRef.current) return;
            const base = dragStartXRef.current;
            const rawX = base + deltaX;

            const minX = -window.innerWidth;
            const maxX = 0;
            x.set(Math.max(minX, Math.min(maxX, rawX)));
        },
        [x],
    );

    const handleDragEnd = useCallback(
        (_deltaX: number): void => {
            if (!isMobileRef.current) return;
            setTimeout((): void => {
                void animate(x, targetXRef.current ?? targetX(), SPRING);
            }, 0);
        },
        [targetX, x],
    );

    const handleSwipeRight = useCallback((): void => {
        if (!isMobileRef.current) return;

        if (showMobileMemberList) {
            dispatch(toggleMobileMemberList());
            return;
        }

        if (selectedFriendId) {
            dispatch(setSelectedFriendId(null));
            void navigate('/chat/@me');
        } else if (selectedChannelId && selectedServerId) {
            dispatch(setSelectedChannelId(null));
            void navigate(`/chat/@server/${selectedServerId}`);
        } else if (isServerSubpageView && selectedServerId) {
            void navigate(`/chat/@server/${selectedServerId}`);
        } else if (
            navMode === 'friends' &&
            mobileHomeTab === 'requests' &&
            !selectedFriendId
        ) {
            dispatch(toggleMobileHomeTab());
        } else if (
            navMode === 'friends' &&
            mobileHomeTab === 'friends' &&
            !selectedFriendId &&
            lastSelectedFriendId
        ) {
            void navigate(`/chat/@user/${lastSelectedFriendId}`);
        }
    }, [
        showMobileMemberList,
        selectedFriendId,
        selectedChannelId,
        selectedServerId,
        navMode,
        mobileHomeTab,
        lastSelectedFriendId,
        isServerSubpageView,
        dispatch,
        navigate,
    ]);

    const handleSwipeLeft = useCallback((): void => {
        if (!isMobileRef.current) return;
        if (!selectedChannelId && navMode === 'servers' && selectedServerId) {
            const lastChannel = lastOpenedChannelByServer[selectedServerId];
            if (lastChannel) {
                dispatch(setSelectedChannelId(lastChannel));
                void navigate(
                    `/chat/@server/${selectedServerId}/channel/${lastChannel}`,
                );
                return;
            }
        }

        if (
            navMode === 'friends' &&
            !selectedFriendId &&
            mobileHomeTab === 'friends'
        ) {
            dispatch(toggleMobileHomeTab());
            return;
        }

        if (selectedChannelId && selectedServerId && !showMobileMemberList) {
            dispatch(toggleMobileMemberList());
        }
    }, [
        selectedChannelId,
        selectedServerId,
        selectedFriendId,
        showMobileMemberList,
        navMode,
        mobileHomeTab,
        lastOpenedChannelByServer,
        dispatch,
        navigate,
    ]);

    const { ref: swipeRef } = useSwipeGesture({
        enabled: isMobile,
        onDragStart: handleDragStart,
        onDragMove: handleDragMove,
        onDragEnd: handleDragEnd,
        onSwipeRight: handleSwipeRight,
        onSwipeLeft: handleSwipeLeft,
    });

    if (!isMobile) {
        return (
            <>
                <DesktopChatLayout
                    isMemberListResizing={isMemberListResizing}
                    isSplitViewActive={isSplitViewActive}
                    memberListWidth={memberListWidth}
                    selectedFriendId={selectedFriendId}
                    selectedServerId={selectedServerId}
                    showDesktopMemberList={showDesktopMemberList}
                    onMemberListResizeStart={onMemberListResizeStart}
                />
                <UnacknowledgedWarningModal />
            </>
        );
    }

    return (
        <>
            <MobileChatLayout
                isSplitViewActive={isSplitViewActive}
                swipeRef={swipeRef}
                visualViewportBounds={visualViewportBounds}
                x={x}
            />
            <UnacknowledgedWarningModal />
        </>
    );
};
