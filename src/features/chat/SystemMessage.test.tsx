import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { User } from '@/api/users/users.types';
import type { ProcessedChatMessage } from '@/types/chat.ui';

import { MessageItem } from './MessageItem';
import { OpenPinsProvider } from './OpenPinsContext';
import { pickSystemMessagePhrase, splitPhrase } from './systemMessagePhrases';

const deleteMessage = vi.fn();

vi.mock('@/api/chat/chat.queries', () => ({
    useDeleteMessage: () => ({ mutate: deleteMessage, isPending: false }),
}));

vi.mock('@/features/chat/Message', () => ({
    Message: ({
        message,
        isGroupStart,
    }: {
        message: ProcessedChatMessage;
        isGroupStart: boolean;
    }) => (
        <div data-group-start={String(isGroupStart)} data-testid="regular">
            {message.text}
        </div>
    ),
}));

const joiner = { id: 'u1', username: 'catflare' } as User;

const makeMessage = (
    overrides: Partial<ProcessedChatMessage> = {},
): ProcessedChatMessage =>
    ({
        id: 'join1',
        type: 'member_join',
        serverId: 's1',
        channelId: 'c1',
        senderId: joiner.id,
        text: '',
        createdAt: '2026-12-14T12:00:00.000Z',
        isEdited: false,
        isPinned: false,
        isSticky: false,
        isWebhook: false,
        embeds: [],
        attachments: [],
        reactions: [],
        interaction: null,
        poll: null,
        stickerId: null,
        senderIsBot: false,
        user: joiner,
        ...overrides,
    }) as ProcessedChatMessage;

describe('system messages in the message list', (): void => {
    beforeEach((): void => {
        deleteMessage.mockClear();
    });

    it('renders a join message with the member name instead of a regular message', (): void => {
        const message = makeMessage();
        const phrase = pickSystemMessagePhrase('member_join', message.id);

        const { container } = render(<MessageItem message={message} />);

        expect(screen.queryByTestId('regular')).not.toBeInTheDocument();
        expect(container.textContent).toContain(
            phrase.replace('{name}', 'catflare'),
        );
        expect(container.querySelector('#message-join1')).not.toBeNull();
    });

    it('starts a new group for a message right after a join by the same member', (): void => {
        render(
            <MessageItem
                message={makeMessage({
                    id: 'm2',
                    type: undefined,
                    text: 'hi all',
                })}
                prevMessage={makeMessage()}
            />,
        );

        expect(screen.getByTestId('regular')).toHaveAttribute(
            'data-group-start',
            'true',
        );
    });

    it('lets moderators delete it', (): void => {
        render(
            <MessageItem
                message={makeMessage()}
                messagePermissions={{ manageMessages: true }}
            />,
        );

        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

        expect(deleteMessage).toHaveBeenCalledWith({
            serverId: 's1',
            channelId: 'c1',
            messageId: 'join1',
        });
    });

    it('offers no delete to the member it is about', (): void => {
        render(<MessageItem me={joiner} message={makeMessage()} />);

        expect(
            screen.queryByRole('button', { name: 'Delete' }),
        ).not.toBeInTheDocument();
    });

    it('picks the same phrase for the same message every time', (): void => {
        expect(pickSystemMessagePhrase('member_join', '123')).toBe(
            pickSystemMessagePhrase('member_join', '123'),
        );
    });

    it('waves the pastel phrase, not the name, for a special join', (): void => {
        const message = makeMessage({
            id: 'j1',
            type: 'member_join',
            specialUser: true,
            createdAt: new Date().toISOString(),
        });

        const { container } = render(<MessageItem message={message} />);

        const chars = Array.from(
            container.querySelectorAll<HTMLElement>('[data-wave-char]'),
        );
        const phraseText = splitPhrase(
            pickSystemMessagePhrase('member_join', 'j1'),
        )
            .filter((part) => part !== '{name}')
            .join('');
        expect(chars.map((c) => c.textContent).join('')).toBe(phraseText);
        expect(chars.map((c) => c.textContent).join('')).not.toContain(
            'catflare',
        );
        expect(chars[0]?.style.getPropertyValue('--wave-color')).toBe(
            'var(--pastel-pink)',
        );
        expect(chars[1]?.style.getPropertyValue('--wave-color')).toBe(
            'var(--pastel-peach)',
        );
        expect(
            chars.every((c) => c.className.includes('animate-system-wave')),
        ).toBe(true);
    });

    it('waves an old special join again on hover, once the wave ends', (): void => {
        const { container } = render(
            <MessageItem
                message={makeMessage({
                    id: 'j4',
                    type: 'member_join',
                    specialUser: true,
                })}
            />,
        );
        const row = container.querySelector('[data-system-message]')!;
        expect(container.querySelector('.animate-system-wave')).toBeNull();

        fireEvent.mouseEnter(row);
        const waving = container.querySelectorAll('.animate-system-wave');
        expect(waving.length).toBeGreaterThan(0);

        fireEvent.animationEnd(waving[waving.length - 1]!);
        expect(container.querySelector('.animate-system-wave')).toBeNull();

        fireEvent.mouseEnter(row);
        expect(
            container.querySelectorAll('.animate-system-wave').length,
        ).toBeGreaterThan(0);
    });

    it('keeps old special joins still and plain joins unwaved', (): void => {
        const { container: old } = render(
            <MessageItem
                message={makeMessage({
                    id: 'j2',
                    type: 'member_join',
                    specialUser: true,
                })}
            />,
        );
        const oldChars = old.querySelectorAll('[data-wave-char]');
        expect(oldChars.length).toBeGreaterThan(0);
        expect(old.querySelector('.animate-system-wave')).toBeNull();

        const { container: plain } = render(
            <MessageItem
                message={makeMessage({
                    id: 'j3',
                    type: 'member_join',
                    createdAt: new Date().toISOString(),
                })}
            />,
        );
        expect(plain.querySelector('[data-wave-char]')).toBeNull();
    });

    it('shows the phrase the server stored for the message', (): void => {
        const message = makeMessage({
            id: 'j10',
            type: 'member_join',
            variant: 3,
        });

        const { container } = render(<MessageItem message={message} />);

        expect(container.textContent).toContain(
            'catflare brought snacks and good vibes.',
        );
    });

    it('renders a farewell note about the member who left', (): void => {
        const message = makeMessage({ id: 'bye1', type: 'member_leave' });

        const { container } = render(<MessageItem message={message} />);

        expect(container.textContent).toContain(
            pickSystemMessagePhrase('member_leave', 'bye1').replace(
                '{name}',
                'catflare',
            ),
        );
    });

    it('renders a friend note about the member who accepted', (): void => {
        const message = makeMessage({ id: 'fa1', type: 'friend_accepted' });

        const { container } = render(<MessageItem message={message} />);

        expect(container.textContent).toContain(
            pickSystemMessagePhrase('friend_accepted', 'fa1').replace(
                '{name}',
                'catflare',
            ),
        );
    });

    it('jumps to the pinned message from a pin note', (): void => {
        const onReplyClick = vi.fn();
        render(
            <MessageItem
                message={makeMessage({
                    id: 'pin1',
                    type: 'message_pinned',
                    referencedMessageId: 'target9',
                })}
                onReplyClick={onReplyClick}
            />,
        );

        fireEvent.click(screen.getByRole('button', { name: 'a message' }));

        expect(onReplyClick).toHaveBeenCalledWith('target9');
    });

    it('opens the pins drawer from the place word in a pin note', (): void => {
        const openPins = vi.fn();
        const message = makeMessage({
            id: 'pin2',
            type: 'message_pinned',
            referencedMessageId: 'target9',
            variant: 3,
        });

        render(
            <OpenPinsProvider openPins={openPins}>
                <MessageItem message={message} />
            </OpenPinsProvider>,
        );
        fireEvent.click(screen.getByRole('button', { name: 'special' }));

        expect(openPins).toHaveBeenCalledTimes(1);
    });

    it('shows the place word as plain text where there is no pins drawer', (): void => {
        const message = makeMessage({
            id: 'pin3',
            type: 'message_pinned',
            variant: 0,
        });

        const { container } = render(<MessageItem message={message} />);

        expect(container.textContent).toContain('into the pins.');
        expect(container.textContent).not.toContain('[[');
        expect(screen.queryByRole('button', { name: 'the pins' })).toBeNull();
    });
});
