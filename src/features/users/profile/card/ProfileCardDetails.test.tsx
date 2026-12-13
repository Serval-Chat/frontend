import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { User } from '@/api/users/users.types';

import { ProfileCardDetails } from './ProfileCardDetails';

const baseUser = {
    id: 'user-b',
    username: 'userb',
    createdAt: '2025-03-04T00:00:00Z',
} as unknown as User;

const connections = [
    { id: 'c1', type: 'Website', value: 'example.com', status: 'verified' },
] as NonNullable<User['connections']>;

const renderDetails = ({
    user = baseUser,
    visibleConnections = [],
    joinedAt,
    isWebhook = false,
    use24HourTime,
    onBioChange,
}: Partial<React.ComponentProps<typeof ProfileCardDetails>> = {}) =>
    render(
        <MemoryRouter>
            <ProfileCardDetails
                bioNodes={[]}
                isOwnProfile={false}
                isWebhook={isWebhook}
                joinedAt={joinedAt}
                use24HourTime={use24HourTime}
                user={user}
                visibleConnections={visibleConnections}
                onBioChange={onBioChange}
            />
        </MemoryRouter>,
    );

const cellFor = (title: string): HTMLElement => {
    const cell = screen.getByText(title).closest('.min-w-0');
    if (!(cell instanceof HTMLElement)) throw new Error(`no cell: ${title}`);
    return cell;
};

describe('ProfileCardDetails grid', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-01-15T12:00:00Z'));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('places connections, local time, member since and joined server in a 2x2 grid', () => {
        renderDetails({
            user: { ...baseUser, timezone: 'Asia/Tokyo' },
            visibleConnections: connections,
            joinedAt: '2025-06-01T00:00:00Z',
        });

        const cells = [
            cellFor('Connections'),
            cellFor('Local Time'),
            cellFor('Member Since'),
            cellFor('Joined Server'),
        ];
        const grid = cellFor('Connections').parentElement;
        expect(grid).toHaveClass('grid', 'grid-cols-2');
        expect([...(grid?.children ?? [])]).toEqual(cells);
        expect(cells.map((cell) => cell.className)).toEqual([
            expect.stringContaining('col-start-1'),
            expect.stringContaining('col-start-2'),
            expect.stringContaining('col-start-1'),
            expect.stringContaining('col-start-2'),
        ]);
    });

    it("shows the user's local time and offset", () => {
        renderDetails({ user: { ...baseUser, timezone: 'Asia/Tokyo' } });

        expect(screen.getByText('9:00 PM')).toBeInTheDocument();
        expect(screen.getByText('GMT+9')).toBeInTheDocument();
    });

    it("uses the viewer's 24-hour setting", () => {
        renderDetails({
            user: { ...baseUser, timezone: 'Asia/Tokyo' },
            use24HourTime: true,
        });

        expect(screen.getByText('21:00')).toBeInTheDocument();
    });

    it('advances the clock on the minute', () => {
        renderDetails({ user: { ...baseUser, timezone: 'Asia/Tokyo' } });

        act(() => {
            vi.advanceTimersByTime(60_000);
        });

        expect(screen.getByText('9:01 PM')).toBeInTheDocument();
    });

    it('omits local time when the user has not opted in', () => {
        renderDetails({ user: { ...baseUser, timezone: null } });

        expect(screen.queryByText('Local Time')).not.toBeInTheDocument();
        expect(screen.getByText('Member Since')).toBeInTheDocument();
    });

    it('shows the shared city and country above the local time', () => {
        renderDetails({
            user: {
                ...baseUser,
                country: 'PL',
                city: 'Kraków',
                timezone: 'Europe/Warsaw',
            },
        });

        const cell = cellFor('Location');
        expect(cell).toHaveClass('col-start-2');
        expect(screen.queryByText('Local Time')).not.toBeInTheDocument();
        expect(cell).toHaveTextContent(/Kraków, Poland.*1:00 PM/);
    });

    it("shows the country's flag in the location row without adding it to the text", () => {
        renderDetails({ user: { ...baseUser, country: 'PL', city: null } });

        const flag = cellFor('Location').querySelector('[aria-hidden="true"]');
        expect(flag).toBeInTheDocument();
        expect(screen.queryByTitle('flag-pl')).not.toBeInTheDocument();
        expect(cellFor('Location')).toHaveTextContent(/^LocationPoland$/);
    });

    it("shows a clock face matching the person's local hour, not the viewer's", () => {
        renderDetails({ user: { ...baseUser, timezone: 'Asia/Tokyo' } });

        expect(
            cellFor('Local Time').querySelector('.lucide-clock-9'),
        ).toBeInTheDocument();
    });

    it('truncates a long city but never the country', () => {
        const city =
            'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch';
        renderDetails({
            user: { ...baseUser, country: 'GS', city },
        });

        expect(screen.getByText(`${city},`)).toHaveClass('truncate');
        const country = screen.getByText(
            'South Georgia & South Sandwich Islands',
        );
        expect(country).not.toHaveClass('truncate');
        expect(country).toHaveClass('break-words');
    });

    it('shows just the country when no city is shared', () => {
        renderDetails({ user: { ...baseUser, country: 'PL', city: null } });

        expect(cellFor('Location')).toContainElement(
            screen.getByText('Poland'),
        );
    });

    describe('location beside the bio', () => {
        const bioUser = {
            ...baseUser,
            bio: 'A cool person',
            country: 'IR',
            city: 'Tehran',
            timezone: 'Asia/Tehran',
        } as User;
        const aboutMeSection = (): HTMLElement | null =>
            screen.getByText('About Me').closest('.mb-4');
        const dateGrid = (): HTMLElement | null =>
            cellFor('Member Since').parentElement;

        it('moves up next to the bio when there are no connections to share its row', () => {
            renderDetails({ user: bioUser, joinedAt: '2025-06-01T00:00:00Z' });

            expect(aboutMeSection()).toContainElement(cellFor('Location'));
            expect(dateGrid()).not.toContainElement(cellFor('Location'));
            expect([...(dateGrid()?.children ?? [])]).toEqual([
                cellFor('Member Since'),
                cellFor('Joined Server'),
            ]);
        });

        it('stays in the grid next to connections', () => {
            renderDetails({ user: bioUser, visibleConnections: connections });

            expect(aboutMeSection()).not.toContainElement(cellFor('Location'));
            expect(dateGrid()).toContainElement(cellFor('Location'));
        });

        it('stays in the grid while the bio is editable, since the editor needs the full width', () => {
            renderDetails({ user: bioUser, onBioChange: vi.fn() });

            expect(aboutMeSection()).not.toContainElement(cellFor('Location'));
            expect(dateGrid()).toContainElement(cellFor('Location'));
        });
    });

    it('omits member since for webhooks', () => {
        renderDetails({ isWebhook: true });

        expect(screen.queryByText('Member Since')).not.toBeInTheDocument();
    });
});
