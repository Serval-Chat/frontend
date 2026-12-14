import type { SystemMessageType } from '@/api/chat/chat.types';

// Please append here only!! or ull break it
const PHRASES: Record<SystemMessageType, readonly string[]> = {
    member_join: [
        '{name} padded in softly.',
        '{name} curled up in a cozy corner.',
        '{name} shook off the rain and settled in.',
        '{name} brought snacks and good vibes.',
        'Make some room on the couch for {name}!',
        '{name} found their way home.',
        '{name} snuggled in, cozy socks and all.',
        '{name} arrived, all bright-eyed and fluffy.',
    ],
    member_leave: [
        '{name} wandered off. Safe travels!',
        '{name} tiptoed out, waving goodbye.',
        '{name} packed their snacks and headed home.',
        '{name} slipped out for now. The door stays open!',
    ],
    friend_accepted: [
        '{name} said yes! Time to share all the snacks.',
        '{name} is your new friend. Cozy times ahead!',
        '{name} said yes. Kettle’s on, time to catch up!',
        '{name} waved back. You’re friends now!',
    ],
    message_pinned: [
        '{name} tucked {message} into [[the pins]].',
        '{name} pinned {message} for [[safekeeping]].',
        '{name} put {message} up on [[the corkboard]].',
        '{name} saved {message} somewhere [[special]].',
    ],
};

// Messages saved before variants existed fall back to the id.
export const pickSystemMessagePhrase = (
    type: SystemMessageType,
    messageId: string,
    variant?: number,
): string => {
    const phrases = PHRASES[type];
    const stored = variant === undefined ? undefined : phrases[variant];
    if (stored !== undefined) return stored;
    let hash = 0;
    for (const char of messageId) {
        hash = (hash * 31 + char.codePointAt(0)!) % 1_000_003;
    }
    return phrases[hash % phrases.length]!;
};

export const systemMessagePhraseCount = (type: SystemMessageType): number =>
    PHRASES[type].length;

export const splitPhrase = (phrase: string): string[] =>
    phrase.split(/(\{name\}|\{message\}|\[\[[^\]]+\]\])/).filter(Boolean);
