import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Badge } from '@/api/users/users.types';

import { UserBadge } from './UserBadge';

const badge = {
    id: '1',
    name: 'Bug Hunter',
    description: 'Reported a confirmed bug',
    icon: 'Bug',
    color: '#ff0000',
    createdAt: '2026-01-01T00:00:00.000Z',
} as Badge;

describe('UserBadge', (): void => {
    afterEach((): void => {
        vi.restoreAllMocks();
    });

    it('renders only an icon, with no visible name or badge color', (): void => {
        const { container } = render(<UserBadge badge={badge} />);
        expect(screen.queryByText('Bug Hunter')).toBeNull();
        expect(screen.getByRole('img', { name: 'Bug Hunter' })).toBeTruthy();
        expect(container.innerHTML).not.toContain('ff0000');
        expect(container.innerHTML).not.toContain('255, 0, 0');
    });

    it('shows the name and description on hover', async (): Promise<void> => {
        vi.spyOn(globalThis, 'matchMedia').mockReturnValue({
            matches: true,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        } as unknown as MediaQueryList);
        const { container } = render(<UserBadge badge={badge} />);
        fireEvent.mouseEnter(container.firstElementChild as Element);
        expect(
            await screen.findByText(/Bug Hunter\s+Reported a confirmed bug/),
        ).toBeTruthy();
    });

    it('renders the uploaded image instead of the stock icon', (): void => {
        const { container } = render(
            <UserBadge
                badge={{ ...badge, iconImage: `${'a'.repeat(32)}.webp` }}
            />,
        );
        const img = container.querySelector('img');
        expect(img?.getAttribute('src')).toContain(
            `/api/v1/badges/icon/${'a'.repeat(32)}.webp`,
        );
        expect(container.querySelector('svg')).toBeNull();
    });

    it('prefers a local preview source over the stored image', (): void => {
        const { container } = render(
            <UserBadge
                badge={{ ...badge, iconImage: `${'a'.repeat(32)}.webp` }}
                iconSrc="blob:preview"
            />,
        );
        expect(container.querySelector('img')?.getAttribute('src')).toBe(
            'blob:preview',
        );
    });

    it('falls back to the stock icon without an image', (): void => {
        const { container } = render(<UserBadge badge={badge} />);
        expect(container.querySelector('img')).toBeNull();
        expect(container.querySelector('svg')).not.toBeNull();
    });
});
