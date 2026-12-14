import { describe, expect, it } from 'vitest';

import { SYSTEM_MESSAGE_TYPES } from '@/api/chat/chat.types';

import {
    pickSystemMessagePhrase,
    systemMessagePhraseCount,
} from './systemMessagePhrases';

describe('pickSystemMessagePhrase', () => {
    it('uses the stored variant, whatever the id', () => {
        const first = pickSystemMessagePhrase('member_join', 'a', 0);

        expect(pickSystemMessagePhrase('member_join', 'zzz', 0)).toBe(first);
        expect(pickSystemMessagePhrase('member_join', 'a', 1)).not.toBe(first);
    });

    it('falls back to the id when the variant is missing or unknown', () => {
        const fromId = pickSystemMessagePhrase('member_join', 'm1');

        expect(pickSystemMessagePhrase('member_join', 'm1', 999)).toBe(fromId);
        expect(pickSystemMessagePhrase('member_join', 'm1', -1)).toBe(fromId);
    });

    it('matches the phrase counts the backend rolls from', () => {
        expect(
            Object.fromEntries(
                SYSTEM_MESSAGE_TYPES.map((type) => [
                    type,
                    systemMessagePhraseCount(type),
                ]),
            ),
        ).toEqual({
            member_join: 8,
            member_leave: 4,
            friend_accepted: 4,
            message_pinned: 4,
        });
    });
});
