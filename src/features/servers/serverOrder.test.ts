import { describe, expect, it } from 'vitest';

import type { ServerFolder } from '@/api/users/users.types';

import {
    addServerToFolder,
    buildServerOrder,
    insertServerIntoFolder,
    removeServer,
    updateFolder,
} from './serverOrder';

const folder = (id: string, serverIds: string[]): ServerFolder => ({
    id,
    name: id,
    color: '#5865f2',
    serverIds,
});

describe('buildServerOrder', () => {
    it('puts a newly joined server at the top, not the end', () => {
        expect(buildServerOrder(['a', 'b'], ['a', 'b', 'new'])).toEqual([
            'new',
            'a',
            'b',
        ]);
    });

    it('puts a newly joined server above folders too', () => {
        const f = folder('f', ['b', 'c']);
        expect(buildServerOrder([f, 'a'], ['a', 'b', 'c', 'new'])).toEqual([
            'new',
            f,
            'a',
        ]);
    });

    it('keeps the saved order for servers that are already placed', () => {
        expect(buildServerOrder(['c', 'a', 'b'], ['a', 'b', 'c'])).toEqual([
            'c',
            'a',
            'b',
        ]);
    });

    it('does not duplicate servers placed inside a folder', () => {
        const f = folder('f', ['a']);
        expect(buildServerOrder([f], ['a'])).toEqual([f]);
    });

    it('drops saved servers the user is no longer in', () => {
        expect(buildServerOrder(['gone', 'a'], ['a'])).toEqual(['a']);
    });

    it('falls back to server list order when nothing is saved', () => {
        expect(buildServerOrder([], ['a', 'b'])).toEqual(['a', 'b']);
    });
});

describe('updateFolder', () => {
    it('changes only the matching folder', () => {
        const a = folder('a', ['1']);
        const b = folder('b', ['2']);
        const result = updateFolder(['x', a, b], 'b', (f) => ({
            ...f,
            name: 'renamed',
        }));
        expect(result).toEqual(['x', a, { ...b, name: 'renamed' }]);
        expect(result[1]).toBe(a);
    });
});

describe('removeServer', () => {
    it('removes the server from the top level and from folders', () => {
        expect(removeServer(['1', folder('f', ['1', '2']), '3'], '1')).toEqual([
            folder('f', ['2']),
            '3',
        ]);
    });
});

describe('insertServerIntoFolder', () => {
    it('moves a top-level server into a folder at the index', () => {
        expect(
            insertServerIntoFolder(['1', folder('f', ['2', '3'])], 'f', '1', 1),
        ).toEqual([folder('f', ['2', '1', '3'])]);
    });

    it('moves a server between folders', () => {
        expect(
            insertServerIntoFolder(
                [folder('a', ['1', '2']), folder('b', ['3'])],
                'b',
                '1',
                0,
            ),
        ).toEqual([folder('a', ['2']), folder('b', ['1', '3'])]);
    });
});

describe('addServerToFolder', () => {
    it('appends the server to the folder and drops it from the top level', () => {
        expect(addServerToFolder(['1', folder('f', ['2'])], 'f', '1')).toEqual([
            folder('f', ['2', '1']),
        ]);
    });

    it('takes the server out of the folder it was in before', () => {
        expect(
            addServerToFolder(
                [folder('a', ['1']), folder('b', ['2'])],
                'b',
                '1',
            ),
        ).toEqual([folder('a', []), folder('b', ['2', '1'])]);
    });

    it('leaves the order alone when the server is already in the folder', () => {
        const order = [folder('f', ['1', '2'])];
        expect(addServerToFolder(order, 'f', '1')).toBe(order);
    });
});
