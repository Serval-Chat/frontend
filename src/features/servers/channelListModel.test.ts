import { describe, expect, it } from 'vitest';

import type { Category, Channel } from '@/api/servers/servers.types';

import {
    buildListItems,
    getCategoryBackgrounds,
    getRowBackgrounds,
} from './channelListModel';

const category = (id: string, position: number, bg?: string): Category => ({
    id,
    name: id,
    serverId: 's',
    position,
    backgroundImage: bg,
});
const channel = (id: string, categoryId?: string): Channel => ({
    id,
    name: id,
    serverId: 's',
    type: 'text',
    position: 0,
    categoryId,
});

const rows = (count: number): { start: number; end: number }[] =>
    Array.from({ length: count }, (_, i) => ({
        start: i * 10,
        end: i * 10 + 10,
    }));

const items = (categories: Category[], channels: Channel[]) =>
    buildListItems({
        categories,
        channels,
        existingCategoryIds: new Set(categories.map((c) => c.id)),
        hiddenCategories: new Set(),
        hiddenChannels: new Set(),
    });

describe('getCategoryBackgrounds', (): void => {
    it('spans a category header through its last channel, skipping uncategorized rows above it', (): void => {
        const list = items(
            [category('a', 0, '/a.webp'), category('b', 1)],
            [
                channel('loose'),
                channel('a1', 'a'),
                channel('a2', 'a'),
                channel('b1', 'b'),
            ],
        );

        expect(getCategoryBackgrounds(list, rows(list.length))).toEqual([
            { categoryId: 'a', image: '/a.webp', top: 10, height: 30 },
        ]);
    });

    it('covers just the header of an empty or collapsed category', (): void => {
        const list = items(
            [category('a', 0, '/a.webp'), category('b', 1, '/b.webp')],
            [channel('b1', 'b')],
        );

        expect(getCategoryBackgrounds(list, rows(list.length))).toEqual([
            { categoryId: 'a', image: '/a.webp', top: 0, height: 10 },
            { categoryId: 'b', image: '/b.webp', top: 10, height: 20 },
        ]);
    });

    it('stops at rows that have not been measured yet', (): void => {
        const list = items(
            [category('a', 0, '/a.webp')],
            [channel('a1', 'a'), channel('a2', 'a')],
        );

        expect(getCategoryBackgrounds(list, rows(2))).toEqual([
            { categoryId: 'a', image: '/a.webp', top: 0, height: 20 },
        ]);
    });
});

describe('getRowBackgrounds', (): void => {
    it('gives each row of a category its offset into the shared box, and skips other rows', (): void => {
        const list = items(
            [category('a', 0, '/a.webp'), category('b', 1)],
            [
                channel('loose'),
                channel('a1', 'a'),
                channel('a2', 'a'),
                channel('b1', 'b'),
            ],
        );

        expect(getRowBackgrounds(list, rows(list.length))).toEqual(
            new Map([
                ['a', { image: '/a.webp', offset: 0, height: 30 }],
                ['a1', { image: '/a.webp', offset: -10, height: 30 }],
                ['a2', { image: '/a.webp', offset: -20, height: 30 }],
            ]),
        );
    });
});
