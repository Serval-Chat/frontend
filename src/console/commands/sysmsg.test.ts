import { type InfiniteData, QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it } from 'vitest';

import { CHAT_QUERY_KEYS } from '@/api/chat/chat.queries';
import { type ChatMessage, SYSTEM_MESSAGE_TYPES } from '@/api/chat/chat.types';
import type { CommandContext } from '@/console/ConCommandRegistry';
import type { RootState } from '@/store';

import { sysmsgCommand } from './sysmsg';

const KEY = CHAT_QUERY_KEYS.channelMessages('s1', 'c1', null);

const run = (line: string, context: CommandContext): string[] => {
    const argv = line.split(' ');
    return (
        (
            sysmsgCommand.execute(argv.length, argv, context) as {
                output: string[];
            }
        ).output ?? []
    );
};

describe('sysmsg', () => {
    let queryClient: QueryClient;
    let context: CommandContext;

    beforeEach(() => {
        queryClient = new QueryClient();
        queryClient.setQueryData(['me'], { id: 'me-1' });
        queryClient.setQueryData<InfiniteData<ChatMessage[]>>(KEY, {
            pages: [[]],
            pageParams: [null],
        });
        context = {
            dispatch: (() =>
                undefined) as unknown as CommandContext['dispatch'],
            queryClient,
            getState: () =>
                ({
                    nav: { selectedServerId: 's1', selectedChannelId: 'c1' },
                }) as unknown as RootState,
        };
    });

    const cached = (): ChatMessage[] =>
        queryClient.getQueryData<InfiniteData<ChatMessage[]>>(KEY)?.pages[0] ??
        [];

    it('injects a join message about you into the open channel', () => {
        run('sysmsg member_join', context);

        expect(cached()).toEqual([
            expect.objectContaining({
                type: 'member_join',
                senderId: 'me-1',
                serverId: 's1',
                channelId: 'c1',
            }),
        ]);
    });

    it('/special flags join messages only', () => {
        run('sysmsg /all /special', context);

        expect(cached().map((m) => [m.type, m.specialUser ?? false])).toEqual(
            SYSTEM_MESSAGE_TYPES.map((type) => [type, type === 'member_join']),
        );
    });

    it('rolls a phrase variant, or uses /variant:', () => {
        run('sysmsg member_leave', context);
        const rolled = cached()[0]?.variant;
        expect(rolled).toBeGreaterThanOrEqual(0);
        expect(rolled).toBeLessThan(4);

        queryClient.setQueryData<InfiniteData<ChatMessage[]>>(KEY, {
            pages: [[]],
            pageParams: [null],
        });
        run('sysmsg member_join /variant:5', context);
        expect(cached()[0]?.variant).toBe(5);
    });

    it('uses /as: for the member it is about', () => {
        run('sysmsg member_join /as:other-7', context);

        expect(cached()[0]?.senderId).toBe('other-7');
    });

    it('rejects unknown types without touching the cache', () => {
        expect(run('sysmsg party_time', context)[0]).toContain('unknown type');
        expect(cached()).toEqual([]);
    });

    it('needs an open server channel', () => {
        context.getState = () =>
            ({
                nav: { selectedServerId: null, selectedChannelId: null },
            }) as unknown as RootState;

        expect(run('sysmsg member_join', context)).toEqual([
            'sysmsg: open a channel or DM first',
        ]);
    });

    it('points a pin note at the newest regular message by default', () => {
        queryClient.setQueryData<InfiniteData<ChatMessage[]>>(KEY, {
            pages: [
                [
                    { id: 'old', text: 'a' } as ChatMessage,
                    { id: 'newest', text: 'b' } as ChatMessage,
                    { id: 'j', text: '', type: 'member_join' } as ChatMessage,
                ],
            ],
            pageParams: [null],
        });

        run('sysmsg message_pinned', context);

        expect(cached().at(-1)).toMatchObject({
            type: 'message_pinned',
            referencedMessageId: 'newest',
        });
    });

    it('uses /ref: for the pinned message', () => {
        run('sysmsg message_pinned /ref:m42', context);

        expect(cached()[0]?.referencedMessageId).toBe('m42');
    });

    it('injects into the open DM', () => {
        const dmKey = CHAT_QUERY_KEYS.userMessages('friend1');
        queryClient.setQueryData<InfiniteData<ChatMessage[]>>(dmKey, {
            pages: [[]],
            pageParams: [null],
        });
        context.getState = () =>
            ({
                nav: {
                    selectedServerId: null,
                    selectedChannelId: null,
                    selectedFriendId: 'friend1',
                },
            }) as unknown as RootState;

        run('sysmsg friend_accepted', context);

        expect(
            queryClient.getQueryData<InfiniteData<ChatMessage[]>>(dmKey)
                ?.pages[0],
        ).toEqual([
            expect.objectContaining({
                type: 'friend_accepted',
                senderId: 'me-1',
                receiverId: 'friend1',
            }),
        ]);
    });

    it('/all shows one of every type, in order', () => {
        run('sysmsg /all', context);

        expect(cached().map((m) => m.type)).toEqual([...SYSTEM_MESSAGE_TYPES]);
        expect(new Set(cached().map((m) => m.id)).size).toBe(
            SYSTEM_MESSAGE_TYPES.length,
        );
    });
});
