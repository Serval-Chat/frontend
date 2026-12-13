import { describe, expect, it } from 'vitest';

import { getMessageWindow } from './messageWindow';

describe('getMessageWindow', () => {
    it('renders the newest messages when there is no centre', () => {
        expect(getMessageWindow(300, null, 10)).toEqual({
            start: 279,
            end: 300,
        });
    });

    it('renders everything when fewer messages than a window are loaded', () => {
        expect(getMessageWindow(15, null, 10)).toEqual({ start: 0, end: 15 });
        expect(getMessageWindow(15, 3, 10)).toEqual({ start: 0, end: 15 });
    });

    it('centres on the given message', () => {
        expect(getMessageWindow(300, 150, 10)).toEqual({
            start: 140,
            end: 161,
        });
    });

    it('keeps its full size near either end', () => {
        expect(getMessageWindow(300, 2, 10)).toEqual({ start: 0, end: 21 });
        expect(getMessageWindow(300, 298, 10)).toEqual({
            start: 279,
            end: 300,
        });
    });

    it('falls back to the newest messages for an unknown centre', () => {
        expect(getMessageWindow(300, -1, 10)).toEqual({ start: 279, end: 300 });
    });
});
