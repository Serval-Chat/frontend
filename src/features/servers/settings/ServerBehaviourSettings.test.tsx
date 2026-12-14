import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Channel, Server } from '@/api/servers/servers.types';

import { ServerBehaviourSettings } from './ServerBehaviourSettings';

const mocks = vi.hoisted(() => ({
    updateServer: vi.fn(),
    useServerDetails: vi.fn(),
    useRoles: vi.fn(),
    useChannels: vi.fn(),
}));

vi.mock('@/api/servers/servers.queries', () => ({
    useServerDetails: mocks.useServerDetails,
    useRoles: mocks.useRoles,
    useChannels: mocks.useChannels,
    useUpdateServer: () => ({ mutate: mocks.updateServer, isPending: false }),
}));

vi.mock('./MarkdownBlockadeSettings', () => ({
    MarkdownBlockadeSettings: () => null,
}));

const baseServer: Server = {
    id: 'server-1',
    name: 'Test server',
    ownerId: 'owner-1',
};

const channels = [
    { id: 'c-general', name: 'general', type: 'text' },
    { id: 'c-voice', name: 'Lounge', type: 'voice' },
] as Channel[];

const renderWith = (server: Server): void => {
    mocks.useServerDetails.mockReturnValue({ data: server, isLoading: false });
    render(<ServerBehaviourSettings serverId="server-1" />);
};

describe('ServerBehaviourSettings system messages', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.useRoles.mockReturnValue({ data: [], isLoading: false });
        mocks.useChannels.mockReturnValue({ data: channels, isLoading: false });
    });

    it('disables the welcome toggle while no system channel is set', () => {
        renderWith({ ...baseServer, systemChannelId: null });

        expect(
            screen.getByRole('checkbox', { name: 'Welcome New Members' }),
        ).toBeDisabled();
    });

    it('saves the welcome toggle without resending an unchanged channel', () => {
        renderWith({
            ...baseServer,
            systemChannelId: 'c-general',
            joinMessagesEnabled: true,
        });

        fireEvent.click(
            screen.getByRole('checkbox', { name: 'Welcome New Members' }),
        );
        fireEvent.click(
            screen.getByRole('button', { name: 'Save unsaved changes' }),
        );

        const [updates] = mocks.updateServer.mock.calls[0] as [
            Record<string, unknown>,
        ];
        expect(updates.joinMessagesEnabled).toBe(false);
        expect(updates).not.toHaveProperty('systemChannelId');
    });

    it('saves the goodbye toggle on its own', () => {
        renderWith({
            ...baseServer,
            systemChannelId: 'c-general',
            joinMessagesEnabled: true,
            leaveMessagesEnabled: true,
        });

        fireEvent.click(
            screen.getByRole('checkbox', { name: 'Say Goodbye to Members' }),
        );
        fireEvent.click(
            screen.getByRole('button', { name: 'Save unsaved changes' }),
        );

        const [updates] = mocks.updateServer.mock.calls[0] as [
            Record<string, unknown>,
        ];
        expect(updates.leaveMessagesEnabled).toBe(false);
        expect(updates.joinMessagesEnabled).toBe(true);
    });
});
