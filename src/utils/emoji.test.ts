import { describe, expect, it } from 'vitest';

import { emojiMap, findEmoji, matchEmojiAt } from './emoji';

const escapeRegex = (string: string): string =>
    string.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

const referenceRegex = new RegExp(
    `(${[...emojiMap.keys()]
        .toSorted((a, b): number => b.length - a.length)
        .map(escapeRegex)
        .join('|')})`,
);

const samples = [
    'Cześć! Zażółć gęślą jaźń 😀 dzięki',
    '👍🏽👍👨‍👩‍👧‍👦 family',
    '🇵🇱🇺🇸 flags',
    '#️⃣ keycap #⃣ and 1️⃣ plain # 1',
    '❤️ vs ❤ vs ♥',
    '👩🏻‍💻 at work',
    'no emoji here at all',
    '',
];

describe('emoji matching', (): void => {
    it('matches every known emoji in full at its own start', (): void => {
        for (const unicode of emojiMap.keys()) {
            expect(matchEmojiAt(`${unicode}tail`, 0)).toBe(unicode);
        }
    });

    it('agrees with the longest-first alternation regex', (): void => {
        for (const sample of samples) {
            for (let index = 0; index < sample.length; index++) {
                const expected =
                    new RegExp(`^${referenceRegex.source}`).exec(
                        sample.slice(index),
                    )?.[0] ?? null;
                expect(matchEmojiAt(sample, index)).toBe(expected);
            }
            const match = referenceRegex.exec(sample);
            expect(findEmoji(sample)).toEqual(
                match ? { emoji: match[0], index: match.index } : null,
            );
        }
    });
});
