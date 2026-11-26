import { describe, expect, it } from 'vitest';

import { cardTextVars } from './cardColors';

describe('cardTextVars', (): void => {
    it('overrides the custom status color so it contrasts with a dark card, regardless of the theme', (): void => {
        const { vars } = cardTextVars('#1a0033');

        expect(vars['--color-status-text']).toBe('#ffffff');
        expect(vars['--status-text']).toBe('#ffffff');
    });

    it('uses dark status text on a light card', (): void => {
        const { vars } = cardTextVars('#f0e0ff');

        expect(vars['--color-status-text']).toBe('#000000');
        expect(vars['--status-text']).toBe('#000000');
    });
});
