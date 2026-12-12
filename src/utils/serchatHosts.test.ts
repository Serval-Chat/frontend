import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    getSerchatHosts,
    isSerchatUrl,
    serchatOriginPattern,
} from './serchatHosts';

describe('serchatHosts', (): void => {
    afterEach((): void => {
        vi.unstubAllEnvs();
        vi.restoreAllMocks();
    });

    it('combines the API host, VITE_ALTERNATIVE_URLS and the page host', (): void => {
        vi.stubEnv('VITE_API_BASE_URL', 'https://ser.chat/');
        vi.stubEnv(
            'VITE_ALTERNATIVE_URLS',
            '["catfla.re","https://old.example:8443/"]',
        );

        expect(getSerchatHosts()).toEqual([
            'ser.chat',
            'catfla.re',
            'old.example:8443',
            globalThis.location.host,
        ]);
    });

    it('ignores a malformed VITE_ALTERNATIVE_URLS instead of throwing', (): void => {
        vi.spyOn(console, 'warn').mockImplementation((): void => undefined);
        vi.stubEnv('VITE_API_BASE_URL', 'https://ser.chat/');
        vi.stubEnv('VITE_ALTERNATIVE_URLS', 'not json');

        expect(isSerchatUrl(new URL('https://ser.chat/x'))).toBe(true);
    });

    it('matches exact hosts only, any port when the entry has none', (): void => {
        vi.stubEnv('VITE_API_BASE_URL', 'https://ser.chat/');
        vi.stubEnv('VITE_ALTERNATIVE_URLS', '["old.example:8443"]');

        expect(isSerchatUrl(new URL('https://ser.chat:444/'))).toBe(true);
        expect(isSerchatUrl(new URL('https://old.example:8443/'))).toBe(true);
        expect(isSerchatUrl(new URL('https://old.example:9000/'))).toBe(false);
        expect(isSerchatUrl(new URL('https://evil-ser.chat/'))).toBe(false);
        expect(isSerchatUrl(new URL('https://ser.chat.evil.com/'))).toBe(false);
    });

    it('builds an origin pattern that does not treat dots as wildcards', (): void => {
        vi.stubEnv('VITE_API_BASE_URL', 'https://ser.chat/');
        vi.stubEnv('VITE_ALTERNATIVE_URLS', '[]');
        const re = new RegExp(`^${serchatOriginPattern()}/`);

        expect(re.test('https://ser.chat/invite/a')).toBe(true);
        expect(re.test('https://serxchat/invite/a')).toBe(false);
    });
});
