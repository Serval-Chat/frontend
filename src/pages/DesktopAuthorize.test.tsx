import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { authApi } from '@/api/auth/auth.api';
import { takeDesktopLoginReturn } from '@/features/auth/desktopLogin';
import { useAuth } from '@/hooks/useAuth';

import { DesktopAuthorize } from './DesktopAuthorize';

vi.mock('@/api/auth/auth.api', () => ({
    authApi: { desktopAuthorize: vi.fn() },
}));
vi.mock('@/api/users/users.queries', () => ({
    useMe: () => ({ data: { username: 'serval' } }),
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: vi.fn() }));

const CHALLENGE = 'c'.repeat(43);
const STATE = 's'.repeat(22);
const search = `?challenge=${CHALLENGE}&state=${STATE}&port=49152`;

const renderAt = (query: string): void => {
    render(
        <MemoryRouter initialEntries={[`/desktop-login${query}`]}>
            <Routes>
                <Route element={<DesktopAuthorize />} path="/desktop-login" />
                <Route element={<p>login page</p>} path="/login" />
            </Routes>
        </MemoryRouter>,
    );
};

describe('DesktopAuthorize', () => {
    const assign = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(useAuth).mockReturnValue({ isAuthenticated: true });
        vi.spyOn(globalThis, 'location', 'get').mockReturnValue({
            ...globalThis.location,
            assign,
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
        sessionStorage.clear();
    });

    it('hands a code for the challenge back to the loopback callback', async () => {
        vi.mocked(authApi.desktopAuthorize).mockResolvedValue({ code: 'c0de' });
        renderAt(search);

        expect(screen.getByText('serval')).toBeTruthy();
        fireEvent.click(screen.getByText('Log in to the app'));

        await waitFor(() => {
            expect(assign).toHaveBeenCalled();
        });
        expect(authApi.desktopAuthorize).toHaveBeenCalledWith(CHALLENGE);
        expect(assign).toHaveBeenCalledWith(
            `http://127.0.0.1:49152/callback?code=c0de&state=${STATE}`,
        );
    });

    it('tells the app when the user cancels', () => {
        renderAt(search);

        fireEvent.click(screen.getByText('Cancel'));

        expect(authApi.desktopAuthorize).not.toHaveBeenCalled();
        expect(assign).toHaveBeenCalledWith(
            `http://127.0.0.1:49152/callback?error=access_denied&state=${STATE}`,
        );
    });

    it('sends a logged-out user to log in and remembers where to come back', async () => {
        vi.mocked(useAuth).mockReturnValue({ isAuthenticated: false });
        renderAt(search);

        await screen.findByText('login page');
        expect(takeDesktopLoginReturn()).toBe(`/desktop-login${search}`);
    });

    it('refuses a malformed link without contacting the API', () => {
        renderAt('?challenge=x&state=y&port=80');

        expect(screen.getByText('Link expired')).toBeTruthy();
        expect(screen.queryByText('Log in to the app')).toBeNull();
    });
});
