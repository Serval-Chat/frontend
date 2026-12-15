import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { StickyMessageBar } from './StickyMessageBar';

vi.mock('@/api/chat/chat.queries', () => ({
    usePinnedMessages: (): unknown => ({
        data: [
            {
                id: 'msg-1',
                senderId: 'usr-1',
                text: ':emoji:',
                isSticky: true,
                createdAt: '2026-01-01T00:00:00.000Z',
            },
        ],
    }),
}));

vi.mock('@/api/servers/servers.queries', () => ({
    useMembers: (): unknown => ({ data: [] }),
    useRoles: (): unknown => ({ data: [] }),
    useServerDetails: (): unknown => ({ data: undefined }),
}));

vi.mock('@/api/users/users.queries', () => ({
    useMe: (): unknown => ({ data: undefined }),
}));

vi.mock('@/features/chat/Message', () => ({
    Message: (): React.ReactElement => <div>sticky content</div>,
}));

vi.mock('@/store/hooks', () => ({
    useAppDispatch: (): unknown => vi.fn(),
}));

let contentHeight = 0;
const resizeCallbacks: ResizeObserverCallback[] = [];

class FakeResizeObserver {
    constructor(cb: ResizeObserverCallback) {
        resizeCallbacks.push(cb);
    }
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
}

const growContentTo = (height: number): void => {
    contentHeight = height;
    act((): void => {
        for (const cb of resizeCallbacks) cb([], {} as ResizeObserver);
    });
};

describe('StickyMessageBar', () => {
    beforeEach((): void => {
        contentHeight = 40;
        resizeCallbacks.length = 0;
        vi.stubGlobal('ResizeObserver', FakeResizeObserver);
        vi.spyOn(
            HTMLElement.prototype,
            'scrollHeight',
            'get',
        ).mockImplementation((): number => contentHeight);
    });

    afterEach((): void => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('starts expanded when the sticky fits', (): void => {
        render(<StickyMessageBar channelId="ch-1" serverId="srv-1" />);

        expect(screen.getByText('Jump')).toBeInTheDocument();
    });

    it('collapses when the sticky grows past the limit after first paint', (): void => {
        render(<StickyMessageBar channelId="ch-1" serverId="srv-1" />);

        growContentTo(200);

        expect(screen.queryByText('Jump')).not.toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Show previous message' }),
        ).toBeInTheDocument();
    });

    it('stops auto-fitting once the user has toggled the view', (): void => {
        contentHeight = 200;
        render(<StickyMessageBar channelId="ch-1" serverId="srv-1" />);

        fireEvent.click(
            screen.getByRole('button', { name: 'Show previous message' }),
        );
        expect(screen.getByText('Jump')).toBeInTheDocument();

        growContentTo(300);

        expect(screen.getByText('Jump')).toBeInTheDocument();
    });
});
