import { invoke } from '@tauri-apps/api/core';
import { act, renderHook } from '@testing-library/react';
import { AxiosError, AxiosHeaders } from 'axios';
import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authApi } from '@/api/auth/auth.api';
import { completeLogin } from '@/features/auth/hooks/completeLogin';
import { useBrowserLogin } from '@/features/auth/hooks/useBrowserLogin';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({}) }));
vi.mock('@/api/auth/auth.api', () => ({
    authApi: { desktopToken: vi.fn() },
}));
vi.mock('@/features/auth/hooks/completeLogin', () => ({
    completeLogin: vi.fn(),
}));

const openedUrl = (): URL => {
    const [, args] = vi.mocked(invoke).mock.calls[0] ?? [];
    return new URL((args as { url: string }).url);
};

const answerWith = (build: (state: string) => string): void => {
    vi.mocked(invoke).mockImplementation(async (_cmd, args) => {
        const state =
            new URL((args as { url: string }).url).searchParams.get('state') ??
            '';
        return build(state);
    });
};

describe('useBrowserLogin', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.stubEnv('VITE_API_BASE_URL', 'https://ser.chat/');
        vi.stubEnv('VITE_WEB_URL', '');
    });

    it('opens the authorize page and exchanges the code with the matching verifier', async () => {
        answerWith((state) => `code=c0de&state=${state}`);
        vi.mocked(authApi.desktopToken).mockResolvedValue({
            token: 'serchat_x',
            username: 'serval',
        });
        const { result } = renderHook(() => useBrowserLogin());

        await act(() => result.current.loginWithBrowser());

        const url = openedUrl();
        expect(`${url.origin}${url.pathname}`).toBe(
            'https://ser.chat/desktop-login',
        );
        const [{ code, verifier }] = vi.mocked(authApi.desktopToken).mock
            .calls[0] ?? [{ code: '', verifier: '' }];
        expect(code).toBe('c0de');
        expect(createHash('sha256').update(verifier).digest('base64url')).toBe(
            url.searchParams.get('challenge'),
        );
        expect(completeLogin).toHaveBeenCalledWith(
            'serchat_x',
            true,
            expect.anything(),
            expect.anything(),
        );
    });

    it('opens VITE_WEB_URL when the website is served apart from the API', async () => {
        vi.stubEnv('VITE_WEB_URL', 'http://localhost:5173/');
        vi.mocked(invoke).mockResolvedValue('state=x');
        const { result } = renderHook(() => useBrowserLogin());

        await act(() => result.current.loginWithBrowser());

        expect(openedUrl().origin).toBe('http://localhost:5173');
    });

    it('refuses a callback whose state does not match', async () => {
        vi.mocked(invoke).mockResolvedValue('code=c0de&state=forged');
        const { result } = renderHook(() => useBrowserLogin());

        await act(() => result.current.loginWithBrowser());

        expect(authApi.desktopToken).not.toHaveBeenCalled();
        expect(result.current.error).toMatch(/failed/i);
    });

    it('reports a cancellation from the browser', async () => {
        answerWith((state) => `error=access_denied&state=${state}`);
        const { result } = renderHook(() => useBrowserLogin());

        await act(() => result.current.loginWithBrowser());

        expect(authApi.desktopToken).not.toHaveBeenCalled();
        expect(result.current.error).toMatch(/cancelled/i);
    });

    it('shows the ban screen data when the account is banned', async () => {
        answerWith((state) => `code=c0de&state=${state}`);
        vi.mocked(authApi.desktopToken).mockRejectedValue(
            new AxiosError('banned', '403', undefined, undefined, {
                status: 403,
                data: { error: 'banned', ban: { reason: 'spam' } },
                statusText: '',
                headers: {},
                config: { headers: new AxiosHeaders() },
            }),
        );
        const { result } = renderHook(() => useBrowserLogin());

        await act(() => result.current.loginWithBrowser());

        expect(result.current.banInfo).toEqual({ reason: 'spam' });
        expect(completeLogin).not.toHaveBeenCalled();
    });

    it('ignores the result of an attempt the user cancelled', async () => {
        let release: (value: string) => void = () => undefined;
        vi.mocked(invoke).mockImplementation(
            () =>
                new Promise((resolve) => {
                    release = resolve as (value: string) => void;
                }),
        );
        const { result } = renderHook(() => useBrowserLogin());

        let pending: Promise<void> = Promise.resolve();
        act(() => {
            pending = result.current.loginWithBrowser();
        });
        await vi.waitFor(() => {
            expect(invoke).toHaveBeenCalled();
        });
        act(() => {
            result.current.cancel();
        });
        const state = openedUrl().searchParams.get('state') ?? '';
        await act(async () => {
            release(`code=c0de&state=${state}`);
            await pending;
        });

        expect(result.current.isWaiting).toBe(false);
        expect(authApi.desktopToken).not.toHaveBeenCalled();
    });
});
