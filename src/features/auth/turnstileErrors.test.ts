import { describe, expect, it } from 'vitest';

import { describeTurnstileError } from './turnstileErrors';

describe('describeTurnstileError', (): void => {
    it.each([
        ['110200', "isn't set up for this app"],
        ['400020', "isn't set up for this app"],
        ['110500', "isn't supported"],
        ['110600', 'clock'],
        ['200100', 'clock'],
        ['200500', 'blocking challenges.cloudflare.com'],
        ['600010', 'failed'],
        ['300030', 'failed'],
    ])('describes %s', (code, fragment): void => {
        const message = describeTurnstileError(code);
        expect(message).toContain(fragment);
        expect(message).toContain(`(error ${code})`);
    });
});
