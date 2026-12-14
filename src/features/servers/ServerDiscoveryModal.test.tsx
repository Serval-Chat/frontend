import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as ServerQueries from '@/api/servers/servers.queries';
import type {
    DiscoveryServer,
    DiscoveryServersResponse,
} from '@/api/servers/servers.types';

import { ServerDiscoveryModal } from './ServerDiscoveryModal';

vi.mock('react-router-dom', () => ({
    useNavigate: (): (() => void) => vi.fn(),
}));

vi.mock('@/hooks/useDebounce', () => ({
    useDebounce: <T,>(value: T): T => value,
}));

vi.mock('@/features/servers/ServerBannerMedia', () => ({
    ServerBannerMedia: (): null => null,
}));

vi.mock('@/api/servers/servers.queries', () => ({
    useDiscoveryServers: vi.fn(),
    useJoinServer: vi.fn(),
    useServers: vi.fn(),
}));

const makeServer = (id: string, tags: string[]): DiscoveryServer => ({
    id,
    name: `Server ${id}`,
    description: 'desc',
    verified: false,
    tags,
    memberCount: 10,
    inviteCode: `invite-${id}`,
});

const respond = (
    impl: (params: { tags?: string[]; q?: string }) => {
        data?: DiscoveryServersResponse;
        isFetching: boolean;
    },
): void => {
    vi.mocked(ServerQueries.useDiscoveryServers).mockImplementation(
        (params) => impl(params) as never,
    );
};

describe('ServerDiscoveryModal', (): void => {
    beforeEach((): void => {
        vi.mocked(ServerQueries.useServers).mockReturnValue({
            data: [],
        } as never);
        vi.mocked(ServerQueries.useJoinServer).mockReturnValue({
            mutate: vi.fn(),
            isPending: false,
        } as never);
    });

    it('keeps previous results visible while a new filter loads', (): void => {
        const loaded = {
            data: { items: [makeServer('1', ['gaming'])], tagFacets: [] },
            isFetching: false,
        };
        const loading = { data: undefined, isFetching: true };
        respond((params) => (params.tags?.length ? loading : loaded));

        render(<ServerDiscoveryModal isOpen onClose={vi.fn()} />);
        fireEvent.click(screen.getAllByRole('button', { name: 'gaming' })[0]!);

        expect(screen.getByText('Server 1')).toBeInTheDocument();
        expect(
            screen.getByText('Server 1').closest('[aria-busy="true"]'),
        ).not.toBeNull();
    });

    it('marks card tags matching an active filter and clears tags', (): void => {
        const loaded = {
            data: {
                items: [makeServer('1', ['gaming', 'art'])],
                tagFacets: [],
            },
            isFetching: false,
        };
        respond(() => loaded);

        render(<ServerDiscoveryModal isOpen onClose={vi.fn()} />);
        fireEvent.click(screen.getAllByRole('button', { name: 'gaming' })[0]!);

        for (const button of screen.getAllByRole('button', {
            name: 'gaming',
        })) {
            expect(button).toHaveAttribute('aria-pressed', 'true');
        }

        fireEvent.click(screen.getByRole('button', { name: 'Clear tags' }));

        for (const button of screen.getAllByRole('button', {
            name: 'gaming',
        })) {
            expect(button).toHaveAttribute('aria-pressed', 'false');
        }
    });

    it('offers to clear search and tags from the empty state', (): void => {
        const empty = {
            data: { items: [], tagFacets: [] },
            isFetching: false,
        };
        const loaded = {
            data: { items: [makeServer('1', [])], tagFacets: [] },
            isFetching: false,
        };
        respond((params) => (params.q ? empty : loaded));

        render(<ServerDiscoveryModal isOpen onClose={vi.fn()} />);
        fireEvent.change(
            screen.getByPlaceholderText(
                'Search by server name, description, or tag',
            ),
            { target: { value: 'nothing matches' } },
        );

        expect(screen.getByText('No servers found')).toBeInTheDocument();
        fireEvent.click(
            screen.getByRole('button', { name: 'Clear search and tags' }),
        );

        expect(screen.getByText('Server 1')).toBeInTheDocument();
    });
});
