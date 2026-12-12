import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Link } from './Link';

const renderLink = (href: string): void => {
    render(
        <MemoryRouter>
            <Link href={href}>link</Link>
        </MemoryRouter>,
    );
};

describe('Link', (): void => {
    beforeEach((): void => {
        vi.stubEnv('VITE_API_BASE_URL', 'https://ser.chat/');
        vi.stubEnv('VITE_ALTERNATIVE_URLS', '["catfla.re"]');
    });

    afterEach((): void => {
        vi.restoreAllMocks();
        vi.unstubAllEnvs();
    });

    it('opens links on the API host without the leaving-Serchat prompt when the page is served elsewhere (Tauri)', (): void => {
        const open = vi.spyOn(window, 'open').mockReturnValue(null);
        const url = 'https://ser.chat/invite/abc123';
        renderLink(url);

        fireEvent.click(screen.getByText('link'));

        expect(open).toHaveBeenCalledWith(url, '_blank', 'noopener,noreferrer');
        expect(screen.queryByText(/You are leaving Serchat/)).toBeNull();
    });

    it('opens links on a VITE_ALTERNATIVE_URLS host without the prompt', (): void => {
        const open = vi.spyOn(window, 'open').mockReturnValue(null);
        renderLink('https://catfla.re/invite/old');

        fireEvent.click(screen.getByText('link'));

        expect(open).toHaveBeenCalled();
        expect(screen.queryByText(/You are leaving Serchat/)).toBeNull();
    });

    it('asks before opening a link to another site', (): void => {
        const open = vi.spyOn(window, 'open').mockReturnValue(null);
        renderLink('https://example.com/');

        fireEvent.click(screen.getByText('link'));

        expect(open).not.toHaveBeenCalled();
        expect(screen.getByText(/You are leaving Serchat/)).toBeTruthy();
    });
});
