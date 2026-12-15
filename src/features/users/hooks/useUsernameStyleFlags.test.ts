import { describe, expect, it } from 'vitest';

import { resolveUsernameStyleFlags } from './useUsernameStyleFlags';

describe('resolveUsernameStyleFlags', (): void => {
    it('enables everything when nothing is set', (): void => {
        expect(resolveUsernameStyleFlags(undefined, undefined)).toEqual({
            disableColors: false,
            disableGlow: false,
            disableCustomFonts: false,
        });
    });

    it('maps each user setting to its own flag', (): void => {
        expect(
            resolveUsernameStyleFlags(
                { disableCustomUsernameColors: true },
                undefined,
            ),
        ).toMatchObject({ disableColors: true, disableGlow: false });
        expect(
            resolveUsernameStyleFlags(
                { disableCustomUsernameGlow: true },
                undefined,
            ),
        ).toMatchObject({ disableColors: false, disableGlow: true });
        expect(
            resolveUsernameStyleFlags(
                { disableCustomUsernameFonts: true },
                undefined,
            ).disableCustomFonts,
        ).toBe(true);
    });

    it('turns off both colours and glow for the server rule', (): void => {
        expect(
            resolveUsernameStyleFlags(undefined, {
                disableUsernameGlowAndCustomColor: true,
            }),
        ).toEqual({
            disableColors: true,
            disableGlow: true,
            disableCustomFonts: false,
        });
        expect(
            resolveUsernameStyleFlags(undefined, { disableCustomFonts: true })
                .disableCustomFonts,
        ).toBe(true);
    });

    it('lets overrides turn a flag on but never off', (): void => {
        expect(
            resolveUsernameStyleFlags(undefined, undefined, {
                disableGlow: true,
            }).disableGlow,
        ).toBe(true);
        expect(
            resolveUsernameStyleFlags(
                { disableCustomUsernameColors: true },
                undefined,
                { disableColors: false },
            ).disableColors,
        ).toBe(true);
    });
});
