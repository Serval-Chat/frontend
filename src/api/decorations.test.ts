import { afterEach, describe, expect, it, vi } from 'vitest';

import { getDecorationUrl } from '@/api/decorations';

describe('getDecorationUrl', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it('points at the configured API host, not the page origin', () => {
        vi.stubEnv('VITE_API_BASE_URL', 'http://127.0.0.1:3000/');

        expect(getDecorationUrl('123', 32)).toMatch(
            /^http:\/\/127\.0\.0\.1:3000\/api\/v1\/decorations\/file\/123\?size=\d+$/,
        );
    });
});
