import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getBrowserApiBaseUrl } from './apiBaseUrl';

describe('getBrowserApiBaseUrl', () => {
    beforeEach(() => {
        vi.stubEnv('DEV', true);
        vi.stubEnv('VITE_API_BASE_URL', 'http://127.0.0.1:3000/');
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        Reflect.deleteProperty(globalThis, '__TAURI_INTERNALS__');
    });

    it('uses the vite proxy for a local API in the browser', () => {
        expect(getBrowserApiBaseUrl()).toBe('');
    });

    it('keeps the absolute local API URL inside Tauri', () => {
        Object.assign(globalThis, { __TAURI_INTERNALS__: {} });
        expect(getBrowserApiBaseUrl()).toBe('http://127.0.0.1:3000');
    });

    it('keeps a remote API URL', () => {
        vi.stubEnv('VITE_API_BASE_URL', 'https://ser.chat/');
        expect(getBrowserApiBaseUrl()).toBe('https://ser.chat');
    });
});
