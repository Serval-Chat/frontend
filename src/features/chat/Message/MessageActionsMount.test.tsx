import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { User } from '@/api/users/users.types';
import { store } from '@/store';
import type { ProcessedChatMessage } from '@/types/chat.ui';

import { Message } from './Message';

const user = { id: 'u1', username: 'neko', createdAt: new Date() } as User;
const message = {
    id: 'm1',
    channelId: 'c1',
    serverId: 's1',
    senderId: 'u1',
    createdAt: '2026-12-13T10:00:00Z',
    text: 'hello',
    user,
} as unknown as ProcessedChatMessage;

describe('Message action bar', () => {
    const pseudo = { hover: false, focusWithin: false };

    beforeEach(() => {
        pseudo.hover = false;
        pseudo.focusWithin = false;
        const matches = Element.prototype.matches;
        vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
            this: Element,
            selector: string,
        ): boolean {
            if (selector === ':hover') return pseudo.hover;
            if (selector === ':focus-within') return pseudo.focusWithin;
            return matches.call(this, selector);
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    const renderMessage = () =>
        render(
            <Provider store={store}>
                <QueryClientProvider client={new QueryClient()}>
                    <MemoryRouter>
                        <Message
                            hasPermission={() => true}
                            me={user}
                            message={message}
                            user={user}
                        />
                    </MemoryRouter>
                </QueryClientProvider>
            </Provider>,
        );

    const row = (container: HTMLElement): HTMLElement =>
        container.querySelector<HTMLElement>('#message-m1')!;

    it('keeps idle messages free of the action bar', () => {
        const { container } = renderMessage();
        expect(screen.queryByLabelText('Add Reaction')).toBeNull();
        expect(row(container).getElementsByTagName('*').length).toBeLessThan(
            25,
        );
    });

    it('mounts the action bar while the message is hovered', () => {
        const { container } = renderMessage();
        pseudo.hover = true;
        act((): void => {
            row(container).dispatchEvent(new MouseEvent('mouseenter'));
        });
        expect(screen.getByLabelText('Add Reaction')).toBeTruthy();

        pseudo.hover = false;
        act((): void => {
            row(container).dispatchEvent(new MouseEvent('mouseleave'));
        });
        expect(screen.queryByLabelText('Add Reaction')).toBeNull();
    });

    it('mounts the action bar while keyboard focus is inside the message', () => {
        const { container } = renderMessage();
        pseudo.focusWithin = true;
        act((): void => {
            row(container).dispatchEvent(
                new FocusEvent('focusin', { bubbles: true }),
            );
        });
        expect(screen.getByLabelText('Add Reaction')).toBeTruthy();
    });
});
