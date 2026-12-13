import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type * as TimezoneModule from '@/utils/timezone';

import { PrivacySettings } from './PrivacySettings';

beforeEach(() => {
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe = vi.fn();
            disconnect = vi.fn();
            unobserve = vi.fn();
        },
    );
});

afterEach(() => {
    vi.unstubAllGlobals();
});

const updateTimezoneMock = vi.fn();
const updateLocationMock = vi.fn();
const meMock = vi.fn();

vi.mock('@/api/users/users.queries', () => ({
    useMe: () => meMock(),
    useUpdatePrivacySettings: () => ({ mutate: vi.fn(), isPending: false }),
    useUpdateLocation: () => ({
        mutate: updateLocationMock,
        isPending: false,
    }),
    useUpdateTimezone: () => ({
        mutate: updateTimezoneMock,
        isPending: false,
    }),
}));

vi.mock('@/ui/primitives/Toast', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock('@/utils/timezone', async () => {
    const actual =
        await vi.importActual<typeof TimezoneModule>('@/utils/timezone');
    return { ...actual, detectTimezone: () => 'Asia/Tokyo' };
});

const renderWithTimezone = (timezone: string | null) => {
    meMock.mockReturnValue({ data: { id: 'me', timezone } });
    render(<PrivacySettings />);
};

const renderWithLocation = (country: string | null, city: string | null) => {
    meMock.mockReturnValue({
        data: { id: 'me', timezone: null, country, city },
    });
    render(<PrivacySettings />);
};

const pick = (
    dropdown: string,
    search: string,
    option: RegExp | string,
): void => {
    fireEvent.click(
        screen.getByRole('button', { name: new RegExp(`^${dropdown}:`) }),
    );
    fireEvent.change(screen.getByPlaceholderText(/^Search/), {
        target: { value: search },
    });
    fireEvent.click(screen.getByRole('button', { name: option }));
};

const locationToggle = (): HTMLElement =>
    screen.getByRole('checkbox', { name: 'Show My Location' });

describe('PrivacySettings local time', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('is off by default and hides the timezone picker', () => {
        renderWithTimezone(null);

        expect(
            screen.getByRole('checkbox', { name: 'Show My Local Time' }),
        ).not.toBeChecked();
        expect(
            screen.queryByRole('button', { name: /^Timezone:/ }),
        ).not.toBeInTheDocument();
    });

    it('shares the detected timezone when turned on', () => {
        renderWithTimezone(null);

        fireEvent.click(
            screen.getByRole('checkbox', { name: 'Show My Local Time' }),
        );

        expect(updateTimezoneMock).toHaveBeenCalledWith(
            'Asia/Tokyo',
            expect.anything(),
        );
    });

    it('stops sharing when turned off', () => {
        renderWithTimezone('Europe/Warsaw');

        fireEvent.click(
            screen.getByRole('checkbox', { name: 'Show My Local Time' }),
        );

        expect(updateTimezoneMock).toHaveBeenCalledWith(
            null,
            expect.anything(),
        );
    });

    it('saves a timezone picked from the list', () => {
        renderWithTimezone('Europe/Warsaw');
        expect(
            screen.getByRole('button', { name: /^Timezone: Europe\/Warsaw/ }),
        ).toBeInTheDocument();

        pick('Timezone', 'utc', /^UTC \(GMT/);

        expect(updateTimezoneMock).toHaveBeenCalledWith(
            'UTC',
            expect.anything(),
        );
    });
});

describe('PrivacySettings location', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('is off by default', () => {
        renderWithLocation(null, null);

        expect(locationToggle()).not.toBeChecked();
        expect(
            screen.queryByRole('button', { name: /^Country:/ }),
        ).not.toBeInTheDocument();
    });

    it('asks for a country before saving anything, and keeps the city locked until then', () => {
        renderWithLocation(null, null);

        fireEvent.click(locationToggle());

        expect(updateLocationMock).not.toHaveBeenCalled();
        expect(screen.getByRole('textbox', { name: 'City' })).toBeDisabled();

        expect(
            screen.getByRole('button', { name: 'Country: Choose a country' }),
        ).toBeInTheDocument();

        pick('Country', 'pol', 'Poland');

        expect(updateLocationMock).toHaveBeenCalledWith(
            { country: 'PL', city: null },
            expect.anything(),
        );
    });

    it('saves a trimmed city with the country', () => {
        renderWithLocation('PL', null);

        fireEvent.change(screen.getByRole('textbox', { name: 'City' }), {
            target: { value: '  Kraków ' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));

        expect(updateLocationMock).toHaveBeenCalledWith(
            { country: 'PL', city: 'Kraków' },
            expect.anything(),
        );
    });

    it('clears the city when it is emptied', () => {
        renderWithLocation('PL', 'Kraków');

        fireEvent.change(screen.getByRole('textbox', { name: 'City' }), {
            target: { value: '' },
        });
        fireEvent.keyDown(screen.getByRole('textbox', { name: 'City' }), {
            key: 'Enter',
        });

        expect(updateLocationMock).toHaveBeenCalledWith(
            { country: 'PL', city: null },
            expect.anything(),
        );
    });

    it('stops sharing country and city when turned off', () => {
        renderWithLocation('PL', 'Kraków');

        fireEvent.click(locationToggle());

        expect(updateLocationMock).toHaveBeenCalledWith(
            { country: null, city: null },
            expect.anything(),
        );
    });
});
