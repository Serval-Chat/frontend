import { StrictMode, act } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import type * as FramerMotion from 'framer-motion';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { serversApi } from '@/api/servers/servers.api';
import type { Category, Channel } from '@/api/servers/servers.types';
import * as Permissions from '@/hooks/usePermissions';
import { useAppSelector } from '@/store/hooks';

import { ChannelList } from './ChannelList';

vi.mock('@/store/hooks', () => ({
    useAppDispatch: vi.fn().mockReturnValue(vi.fn()),
    useAppSelector: vi.fn(),
}));

vi.mock('@/hooks/usePermissions', () => ({
    usePermissions: vi.fn(),
    usePermissionsForActiveServer: vi.fn(),
    useChannelAccessMap: vi.fn(),
}));

vi.mock('@/api/servers/servers.queries', () => ({
    useServerDetails: vi.fn().mockReturnValue({ data: undefined }),
    useVoiceStates: vi.fn(),
}));

vi.mock('@/api/users/users.queries', () => ({
    useMe: vi.fn().mockReturnValue({ data: { id: 'me-1' } }),
}));

vi.mock('@/api/pings/pings.queries', () => ({
    usePings: vi.fn().mockReturnValue({ data: { pings: [] } }),
}));

vi.mock('@/api/servers/servers.api', () => ({
    serversApi: {
        updateChannel: vi.fn().mockResolvedValue(undefined),
        reorderChannels: vi.fn().mockResolvedValue(undefined),
        reorderCategories: vi.fn().mockResolvedValue(undefined),
    },
}));

vi.mock('@/ws/messages', () => ({
    wsMessages: { markChannelRead: vi.fn() },
}));

vi.mock('react-router-dom', () => ({
    useNavigate: vi.fn().mockReturnValue(vi.fn()),
}));

vi.mock('./ChannelItem', () => {
    const ChannelItem = ({
        name,
        onClick,
    }: {
        name: string;
        onClick?: () => void;
    }) => (
        <button type="button" onClick={onClick}>
            {name}
        </button>
    );
    return { ChannelItem };
});

interface ReorderGroupProps {
    children: React.ReactNode;
    onReorder: (items: unknown[]) => void;
    style?: React.CSSProperties;
}
interface ReorderItemProps {
    children: React.ReactNode;
    value: { id: string };
    onDragStart?: () => void;
    onDragEnd?: () => void;
}

const reorderState: { onReorder: ((items: unknown[]) => void) | null } = {
    onReorder: null,
};
let dragHandlersById: Record<
    string,
    { onDragStart?: () => void; onDragEnd?: () => void }
> = {};

vi.mock('framer-motion', async (importOriginal) => {
    const actual = await importOriginal<typeof FramerMotion>();
    const Group = ({ children, onReorder, style }: ReorderGroupProps) => {
        reorderState.onReorder = onReorder;
        return (
            <div data-testid="reorder-group" style={style}>
                {children}
            </div>
        );
    };
    const Item = ({
        children,
        value,
        onDragStart,
        onDragEnd,
    }: ReorderItemProps) => {
        dragHandlersById[value.id] = { onDragStart, onDragEnd };
        return <div data-testid={`reorder-item-${value.id}`}>{children}</div>;
    };
    return {
        ...actual,
        Reorder: { Group, Item },
    };
});

vi.mock('@tanstack/react-virtual', () => ({
    useVirtualizer: vi
        .fn()
        .mockImplementation((options: { count: number }) => ({
            getVirtualItems: (): {
                index: number;
                start: number;
                key: number;
            }[] =>
                Array.from({ length: options.count }).map((_, i) => ({
                    index: i,
                    start: i * 32,
                    key: i,
                })),
            getTotalSize: (): number => options.count * 32,
            measurementsCache: Array.from({ length: options.count }).map(
                (_, i) => ({ index: i, start: i * 32, end: (i + 1) * 32 }),
            ),
            measureElement: vi.fn(),
        })),
}));

const category1: Category = {
    id: 'cat-1',
    name: 'General',
    serverId: 'server-1',
    position: 0,
};
const channel1: Channel = {
    id: 'chan-1',
    name: 'general',
    serverId: 'server-1',
    type: 'text',
    position: 0,
    categoryId: 'cat-1',
};
const channel2: Channel = {
    id: 'chan-2',
    name: 'random',
    serverId: 'server-1',
    type: 'text',
    position: 1,
    categoryId: 'cat-1',
};
const category2: Category = {
    id: 'cat-2',
    name: 'Off Topic',
    serverId: 'server-1',
    position: 1,
};
const channel3: Channel = {
    id: 'chan-3',
    name: 'memes',
    serverId: 'server-1',
    type: 'text',
    position: 0,
    categoryId: 'cat-2',
};

const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
});

function listElement(
    categories: Category[],
    channels: Channel[],
    selectedChannelId: string | null = null,
): React.ReactElement {
    return (
        <QueryClientProvider client={queryClient}>
            <ChannelList
                categories={categories}
                channels={channels}
                scrollRef={{ current: null }}
                selectedChannelId={selectedChannelId}
            />
        </QueryClientProvider>
    );
}

function renderChannelList(props: {
    channels: Channel[];
    categories: Category[];
    selectedChannelId?: string | null;
}): ReturnType<typeof render> {
    const result = render(listElement([], [], props.selectedChannelId ?? null));
    act((): void => {
        result.rerender(
            listElement(
                props.categories,
                props.channels,
                props.selectedChannelId ?? null,
            ),
        );
    });
    return result;
}

describe('ChannelList state cluster', (): void => {
    beforeEach((): void => {
        vi.clearAllMocks();
        reorderState.onReorder = null;
        dragHandlersById = {};

        vi.mocked(useAppSelector).mockImplementation((selector) =>
            selector({
                nav: { selectedServerId: 'server-1' },
                voice: { voiceParticipants: {} },
            } as never),
        );

        vi.mocked(Permissions.usePermissions).mockReturnValue({
            hasPermission: (): boolean => true,
            permissions: {} as never,
            isOwner: true,
            isLoading: false,
            isTimedOut: false,
            remainingTimeoutMs: 0,
        });
        vi.mocked(Permissions.usePermissionsForActiveServer).mockReturnValue({
            hasPermission: (): boolean => true,
            permissions: {} as never,
            isOwner: true,
            isLoading: false,
            isTimedOut: false,
            remainingTimeoutMs: 0,
        });
        vi.mocked(Permissions.useChannelAccessMap).mockImplementation(
            (_serverId, channels) => ({
                accessByChannelId: new Map(
                    channels.map(
                        (channel) =>
                            [
                                channel.id,
                                { canViewChannels: true, canConnect: true },
                            ] as const,
                    ),
                ),
                canManageChannels: true,
                isOwner: true,
                isLoading: false,
            }),
        );
    });

    afterEach((): void => {
        vi.useRealTimers();
    });

    it('renders channels grouped under their category', (): void => {
        renderChannelList({
            channels: [channel1, channel2],
            categories: [category1],
        });

        expect(screen.getByText('General')).toBeInTheDocument();
        expect(screen.getByText('general')).toBeInTheDocument();
        expect(screen.getByText('random')).toBeInTheDocument();
    });

    it('draws a category background behind the category and its channels, and none for categories without one', (): void => {
        renderChannelList({
            channels: [channel1, channel2, channel3],
            categories: [
                {
                    ...category1,
                    backgroundImage: '/api/v1/servers/banner/cat-1-bg.webp',
                },
                category2,
            ],
        });

        const background = screen.getByTestId('category-background-cat-1');
        expect(background.style.backgroundImage).toContain(
            '/api/v1/servers/banner/cat-1-bg.webp',
        );
        expect(background.style.top).toBe('12px');
        expect(background.style.height).toBe('84px');
        expect(
            screen.queryByTestId('category-background-cat-2'),
        ).not.toBeInTheDocument();
    });

    it('renders channels when categories/channels are already loaded on the very first render', (): void => {
        render(listElement([category1], [channel1, channel2]));

        expect(screen.getByText('General')).toBeInTheDocument();
        expect(screen.getByText('general')).toBeInTheDocument();
        expect(screen.getByText('random')).toBeInTheDocument();
    });

    it('keeps channels rendered under StrictMode, whose double-invoked effects must not strand the list empty', (): void => {
        render(
            <StrictMode>
                {listElement([category1], [channel1, channel2])}
            </StrictMode>,
        );

        expect(screen.getByText('General')).toBeInTheDocument();
        expect(screen.getByText('general')).toBeInTheDocument();
        expect(screen.getByText('random')).toBeInTheDocument();
    });

    it('toggling a category collapses and re-expands its channels', (): void => {
        renderChannelList({
            channels: [channel1, channel2],
            categories: [category1],
        });

        expect(screen.getByText('general')).toBeInTheDocument();

        act((): void => {
            screen.getByText('General').click();
        });
        expect(screen.queryByText('general')).not.toBeInTheDocument();

        act((): void => {
            screen.getByText('General').click();
        });
        expect(screen.getByText('general')).toBeInTheDocument();
    });

    it('resets collapsed-category state when the selected server changes', (): void => {
        const { rerender } = renderChannelList({
            channels: [channel1, channel2],
            categories: [category1],
        });

        act((): void => {
            screen.getByText('General').click();
        });
        expect(screen.queryByText('general')).not.toBeInTheDocument();

        vi.mocked(useAppSelector).mockImplementation((selector) =>
            selector({
                nav: { selectedServerId: 'server-2' },
                voice: { voiceParticipants: {} },
            } as never),
        );

        // Switching servers means a fresh channel/category fetch for server-2:
        // starts empty, then populates - same loading transition as initial mount.
        act((): void => {
            rerender(listElement([], []));
        });
        act((): void => {
            rerender(listElement([category1], [channel1, channel2]));
        });

        expect(screen.getByText('general')).toBeInTheDocument();
    });

    it('reflects a drag reorder immediately in the rendered order', (): void => {
        renderChannelList({
            channels: [channel1, channel2],
            categories: [category1],
        });

        const itemsBefore = screen
            .getAllByRole('button')
            .map((el) => el.textContent);
        expect(itemsBefore).toContain('general');

        act((): void => {
            reorderState.onReorder?.([
                { type: 'category', id: 'cat-1', data: category1 },
                { type: 'channel', id: 'chan-2', data: channel2 },
                { type: 'channel', id: 'chan-1', data: channel1 },
            ]);
        });

        const group = screen.getByTestId('reorder-group');
        const order = [
            ...group.querySelectorAll<HTMLElement>(
                '[data-testid^="reorder-item-"]',
            ),
        ].map((el) => el.dataset.testid);
        expect(order).toEqual([
            'reorder-item-cat-1',
            'reorder-item-chan-2',
            'reorder-item-chan-1',
        ]);
    });

    it('lets a dragged category advance past its own channels one framer-swap at a time, instead of snapping back to its original spot', (): void => {
        renderChannelList({
            channels: [channel1, channel2, channel3],
            categories: [category1, category2],
        });

        act((): void => {
            dragHandlersById['cat-1']?.onDragStart?.();
        });

        const group = screen.getByTestId('reorder-group');
        const orderedTestIds = (): (string | undefined)[] =>
            [
                ...group.querySelectorAll<HTMLElement>(
                    '[data-testid^="reorder-item-"], [data-testid="drop-indicator"]',
                ),
            ].map((el) => el.dataset.testid);

        act((): void => {
            reorderState.onReorder?.([
                { type: 'channel', id: 'chan-1', data: channel1 },
                { type: 'category', id: 'cat-1', data: category1 },
                { type: 'channel', id: 'chan-2', data: channel2 },
                { type: 'category', id: 'cat-2', data: category2 },
                { type: 'channel', id: 'chan-3', data: channel3 },
            ]);
        });

        expect(orderedTestIds()).toEqual([
            'reorder-item-chan-1',
            'drop-indicator',
            'reorder-item-cat-1',
            'reorder-item-chan-2',
            'reorder-item-cat-2',
            'reorder-item-chan-3',
        ]);

        act((): void => {
            reorderState.onReorder?.([
                { type: 'channel', id: 'chan-1', data: channel1 },
                { type: 'channel', id: 'chan-2', data: channel2 },
                { type: 'category', id: 'cat-1', data: category1 },
                { type: 'category', id: 'cat-2', data: category2 },
                { type: 'channel', id: 'chan-3', data: channel3 },
            ]);
        });

        expect(orderedTestIds()).toEqual([
            'reorder-item-chan-1',
            'reorder-item-chan-2',
            'drop-indicator',
            'reorder-item-cat-1',
            'reorder-item-cat-2',
            'reorder-item-chan-3',
        ]);

        // Only now has cat-1 cleared both its own channels and reached
        // cat-2 - this is where the block should finally regroup.
        act((): void => {
            reorderState.onReorder?.([
                { type: 'channel', id: 'chan-1', data: channel1 },
                { type: 'channel', id: 'chan-2', data: channel2 },
                { type: 'category', id: 'cat-2', data: category2 },
                { type: 'category', id: 'cat-1', data: category1 },
                { type: 'channel', id: 'chan-3', data: channel3 },
            ]);
        });

        expect(orderedTestIds()).toEqual([
            'reorder-item-cat-2',
            'drop-indicator',
            'reorder-item-cat-1',
            'reorder-item-chan-1',
            'reorder-item-chan-2',
            'reorder-item-chan-3',
        ]);
    });

    it('normalizes a category still mid-shuffle through its own channels at drop time, so they are not misassigned', async (): Promise<void> => {
        renderChannelList({
            channels: [channel1, channel2, channel3],
            categories: [category1, category2],
        });

        act((): void => {
            dragHandlersById['cat-1']?.onDragStart?.();
        });

        // Drop right after the very first framer swap - cat-1 has only
        // cleared chan-1 so far and isn't first in its own block yet.
        act((): void => {
            reorderState.onReorder?.([
                { type: 'channel', id: 'chan-1', data: channel1 },
                { type: 'category', id: 'cat-1', data: category1 },
                { type: 'channel', id: 'chan-2', data: channel2 },
                { type: 'category', id: 'cat-2', data: category2 },
                { type: 'channel', id: 'chan-3', data: channel3 },
            ]);
        });

        await act(async (): Promise<void> => {
            dragHandlersById['cat-1']?.onDragEnd?.();
            await Promise.resolve();
            await Promise.resolve();
        });

        // chan-1/chan-2 never actually left cat-1 - dropping mid-shuffle
        // must not reassign either of them to a different category.
        expect(serversApi.updateChannel).not.toHaveBeenCalled();
        expect(serversApi.reorderChannels).toHaveBeenCalledWith('server-1', [
            { channelId: 'chan-1', position: 0 },
            { channelId: 'chan-2', position: 1 },
            { channelId: 'chan-3', position: 2 },
        ]);
    });

    it('grays out channels outside the dragged category while it is being dragged, and clears it once the drag ends', async (): Promise<void> => {
        renderChannelList({
            channels: [channel1, channel2, channel3],
            categories: [category1, category2],
        });

        const isDimmed = (channelName: string): boolean =>
            screen.getByText(channelName).closest('.opacity-40') !== null;

        expect(isDimmed('general')).toBe(false);
        expect(isDimmed('random')).toBe(false);
        expect(isDimmed('memes')).toBe(false);

        act((): void => {
            dragHandlersById['cat-1']?.onDragStart?.();
        });

        // chan-1/chan-2 belong to the dragged category (cat-1) - stay normal.
        expect(isDimmed('general')).toBe(false);
        expect(isDimmed('random')).toBe(false);
        // chan-3 belongs to cat-2 - gets grayed out.
        expect(isDimmed('memes')).toBe(true);

        await act(async (): Promise<void> => {
            dragHandlersById['cat-1']?.onDragEnd?.();
            await Promise.resolve();
            await Promise.resolve();
        });

        expect(isDimmed('memes')).toBe(false);
    });

    it('shows a drop indicator right before the dragged item, tracking it as it moves, and hides it once the drag ends', async (): Promise<void> => {
        renderChannelList({
            channels: [channel1, channel2, channel3],
            categories: [category1, category2],
        });

        expect(screen.queryByTestId('drop-indicator')).not.toBeInTheDocument();

        act((): void => {
            dragHandlersById['cat-1']?.onDragStart?.();
        });

        const group = screen.getByTestId('reorder-group');
        const orderedTestIds = (): (string | undefined)[] =>
            [
                ...group.querySelectorAll<HTMLElement>(
                    '[data-testid^="reorder-item-"], [data-testid="drop-indicator"]',
                ),
            ].map((el) => el.dataset.testid);

        // dragStart alone fires a reorder with the unchanged order, so cat-1
        // hasn't moved yet - the indicator should sit right above it.
        expect(orderedTestIds()).toEqual([
            'drop-indicator',
            'reorder-item-cat-1',
            'reorder-item-chan-1',
            'reorder-item-chan-2',
            'reorder-item-cat-2',
            'reorder-item-chan-3',
        ]);

        // Drag cat-1 down past cat-2; the indicator should follow it to its
        // new position, still immediately above it.
        act((): void => {
            reorderState.onReorder?.([
                { type: 'channel', id: 'chan-1', data: channel1 },
                { type: 'channel', id: 'chan-2', data: channel2 },
                { type: 'category', id: 'cat-2', data: category2 },
                { type: 'category', id: 'cat-1', data: category1 },
                { type: 'channel', id: 'chan-3', data: channel3 },
            ]);
        });

        expect(orderedTestIds()).toEqual([
            'reorder-item-cat-2',
            'drop-indicator',
            'reorder-item-cat-1',
            'reorder-item-chan-1',
            'reorder-item-chan-2',
            'reorder-item-chan-3',
        ]);

        await act(async (): Promise<void> => {
            dragHandlersById['cat-1']?.onDragEnd?.();
            await Promise.resolve();
            await Promise.resolve();
        });

        expect(screen.queryByTestId('drop-indicator')).not.toBeInTheDocument();
    });

    it("keeps a dragged category's own channels attached to it, even when they were left behind by the raw drag reorder", (): void => {
        renderChannelList({
            channels: [channel1, channel2, channel3],
            categories: [category1, category2],
        });

        act((): void => {
            dragHandlersById['cat-1']?.onDragStart?.();
        });

        // framer-motion repositions only the dragged row; chan-1/chan-2 (still
        // sitting where cat-1 used to be) are left behind ahead of it here,
        // matching what actually comes out of dragging cat-1 down past its
        // own channels and cat-2.
        act((): void => {
            reorderState.onReorder?.([
                { type: 'channel', id: 'chan-1', data: channel1 },
                { type: 'channel', id: 'chan-2', data: channel2 },
                { type: 'category', id: 'cat-2', data: category2 },
                { type: 'category', id: 'cat-1', data: category1 },
                { type: 'channel', id: 'chan-3', data: channel3 },
            ]);
        });

        const group = screen.getByTestId('reorder-group');
        const order = [
            ...group.querySelectorAll<HTMLElement>(
                '[data-testid^="reorder-item-"]',
            ),
        ].map((el) => el.dataset.testid);

        const cat1Index = order.indexOf('reorder-item-cat-1');
        expect(order.slice(cat1Index, cat1Index + 3)).toEqual([
            'reorder-item-cat-1',
            'reorder-item-chan-1',
            'reorder-item-chan-2',
        ]);
    });

    it('ignores prop-driven channel updates while a reorder is in flight, then resyncs after drag end', async (): Promise<void> => {
        vi.useFakeTimers();
        const { rerender } = renderChannelList({
            channels: [channel1, channel2],
            categories: [category1],
        });

        act((): void => {
            dragHandlersById['chan-1']?.onDragStart?.();
        });

        // While reordering, a new channel arriving via props should not appear yet.
        const channel3: Channel = {
            ...channel2,
            id: 'chan-3',
            name: 'newcomer',
        };
        act((): void => {
            rerender(listElement([category1], [channel1, channel2, channel3]));
        });
        expect(screen.queryByText('newcomer')).not.toBeInTheDocument();

        await act(async (): Promise<void> => {
            dragHandlersById['chan-1']?.onDragEnd?.();
            await Promise.resolve();
            await Promise.resolve();
        });

        expect(serversApi.reorderChannels).toHaveBeenCalled();

        // Still within the 500ms syncLock window: still suppressed.
        act((): void => {
            rerender(listElement([category1], [channel1, channel2, channel3]));
        });
        expect(screen.queryByText('newcomer')).not.toBeInTheDocument();

        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(500);
        });

        act((): void => {
            rerender(listElement([category1], [channel1, channel2, channel3]));
        });
        expect(screen.getByText('newcomer')).toBeInTheDocument();
    });
});
