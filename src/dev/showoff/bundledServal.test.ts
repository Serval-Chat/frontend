import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('loadBundledServal', (): void => {
    const originalCreateObjectURL = URL.createObjectURL;
    const okResponse = { ok: true, blob: async () => new Blob(['png']) };

    beforeEach((): void => {
        vi.resetModules();
        URL.createObjectURL = vi.fn(() => 'blob:serval');
    });

    afterEach((): void => {
        URL.createObjectURL = originalCreateObjectURL;
        vi.unstubAllGlobals();
    });

    it('fetches the bundled image once and shares the blob url', async (): Promise<void> => {
        const fetchMock = vi.fn(async () => okResponse);
        vi.stubGlobal('fetch', fetchMock);
        const { loadBundledServal } = await import('./bundledServal');

        expect(await loadBundledServal()).toBe('blob:serval');
        expect(await loadBundledServal()).toBe('blob:serval');
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith('/serval.png');
    });

    it('retries after a failed load instead of caching the failure', async (): Promise<void> => {
        const fetchMock = vi
            .fn()
            .mockRejectedValueOnce(new Error('offline'))
            .mockResolvedValueOnce(okResponse);
        vi.stubGlobal('fetch', fetchMock);
        const { loadBundledServal } = await import('./bundledServal');

        expect(await loadBundledServal()).toBeNull();
        expect(await loadBundledServal()).toBe('blob:serval');
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});
