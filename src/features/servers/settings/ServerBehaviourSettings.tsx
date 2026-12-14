import { useMemo, useReducer } from 'react';

import { Hash } from 'lucide-react';

import {
    useChannels,
    useRoles,
    useServerDetails,
    useUpdateServer,
} from '@/api/servers/servers.queries';
import type { Channel, Role, Server } from '@/api/servers/servers.types';
import { RoleDot } from '@/features/servers/RoleDot';
import { DropdownWithSearch } from '@/ui/primitives/DropdownWithSearch';
import { Heading } from '@/ui/primitives/Heading';
import { LoadingSpinner } from '@/ui/primitives/LoadingSpinner';
import { SettingsFloatingBar } from '@/ui/primitives/SettingsFloatingBar';
import { Text } from '@/ui/primitives/Text';
import { Toggle } from '@/ui/primitives/Toggle';
import { mergeReducer } from '@/utils/mergeReducer';

import { MarkdownBlockadeSettings } from './MarkdownBlockadeSettings';

interface ServerBehaviourSettingsProps {
    serverId: string;
}

interface ServerBehaviourSettingsFormProps {
    server: Server;
    roles: Role[];
    channels: Channel[];
    serverId: string;
}

const ServerBehaviourSettingsForm = ({
    server,
    roles,
    channels,
    serverId,
}: ServerBehaviourSettingsFormProps) => {
    const { mutate: updateServer, isPending: isUpdating } =
        useUpdateServer(serverId);

    interface BehaviourState {
        selectedRoleId: string | null;
        originalRoleId: string | null;
        disableCustomFonts: boolean;
        originalFonts: boolean;
        disableUsernameGlowAndCustomColor: boolean;
        originalGlow: boolean;
        systemChannelId: string | null;
        originalSystemChannelId: string | null;
        joinMessagesEnabled: boolean;
        originalJoinMessages: boolean;
        leaveMessagesEnabled: boolean;
        originalLeaveMessages: boolean;
    }
    const [state, patch] = useReducer(mergeReducer<BehaviourState>, {
        selectedRoleId: server.defaultRoleId || null,
        originalRoleId: server.defaultRoleId || null,
        disableCustomFonts: server.disableCustomFonts || false,
        originalFonts: server.disableCustomFonts || false,
        disableUsernameGlowAndCustomColor:
            server.disableUsernameGlowAndCustomColor || false,
        originalGlow: server.disableUsernameGlowAndCustomColor || false,
        systemChannelId: server.systemChannelId ?? null,
        originalSystemChannelId: server.systemChannelId ?? null,
        joinMessagesEnabled: server.joinMessagesEnabled ?? true,
        originalJoinMessages: server.joinMessagesEnabled ?? true,
        leaveMessagesEnabled: server.leaveMessagesEnabled ?? true,
        originalLeaveMessages: server.leaveMessagesEnabled ?? true,
    });
    const {
        selectedRoleId,
        originalRoleId,
        disableCustomFonts,
        originalFonts,
        disableUsernameGlowAndCustomColor,
        originalGlow,
        systemChannelId,
        originalSystemChannelId,
        joinMessagesEnabled,
        originalJoinMessages,
        leaveMessagesEnabled,
        originalLeaveMessages,
    } = state;
    const setSelectedRoleId = (v: string | null): void => {
        patch({ selectedRoleId: v });
    };
    const setOriginalRoleId = (v: string | null): void => {
        patch({ originalRoleId: v });
    };
    const setDisableCustomFonts = (v: boolean): void => {
        patch({ disableCustomFonts: v });
    };
    const setOriginalFonts = (v: boolean): void => {
        patch({ originalFonts: v });
    };
    const setDisableUsernameGlowAndCustomColor = (v: boolean): void => {
        patch({ disableUsernameGlowAndCustomColor: v });
    };
    const setOriginalGlow = (v: boolean): void => {
        patch({ originalGlow: v });
    };

    const hasChanges =
        selectedRoleId !== originalRoleId ||
        disableCustomFonts !== originalFonts ||
        disableUsernameGlowAndCustomColor !== originalGlow ||
        systemChannelId !== originalSystemChannelId ||
        joinMessagesEnabled !== originalJoinMessages ||
        leaveMessagesEnabled !== originalLeaveMessages;

    const handleSave = (): void => {
        if (!hasChanges) return;
        updateServer(
            {
                defaultRoleId: selectedRoleId ?? undefined,
                disableCustomFonts,
                disableUsernameGlowAndCustomColor,
                ...(systemChannelId === originalSystemChannelId
                    ? {}
                    : { systemChannelId }),
                joinMessagesEnabled,
                leaveMessagesEnabled,
            },
            {
                onSuccess: (): void => {
                    setOriginalRoleId(selectedRoleId);
                    setOriginalFonts(disableCustomFonts);
                    setOriginalGlow(disableUsernameGlowAndCustomColor);
                    patch({
                        originalSystemChannelId: systemChannelId,
                        originalJoinMessages: joinMessagesEnabled,
                        originalLeaveMessages: leaveMessagesEnabled,
                    });
                },
            },
        );
    };

    const handleReset = (): void => {
        setSelectedRoleId(originalRoleId);
        setDisableCustomFonts(originalFonts);
        setDisableUsernameGlowAndCustomColor(originalGlow);
        patch({
            systemChannelId: originalSystemChannelId,
            joinMessagesEnabled: originalJoinMessages,
            leaveMessagesEnabled: originalLeaveMessages,
        });
    };

    const systemChannelOptions = useMemo(
        () => [
            {
                id: 'none',
                label: 'None',
                description: 'No system messages will be sent.',
            },
            ...channels
                .filter((channel): boolean => channel.type === 'text')
                .map((channel) => ({
                    id: channel.id,
                    label: channel.name,
                    icon: <Hash size={14} />,
                })),
        ],
        [channels],
    );

    // Filter out @everyone
    const selectableRoles = useMemo(
        (): Role[] =>
            roles.filter((role): boolean => role.name !== '@everyone'),
        [roles],
    );

    const dropdownOptions = useMemo(() => {
        const roleOptions = selectableRoles.map((role) => ({
            id: role.id,
            label: role.name,
            icon: <RoleDot role={role} />,
        }));

        return [
            {
                id: 'none',
                label: 'None',
                description: 'Users will only have the @everyone role.',
            },
            ...roleOptions,
        ];
    }, [selectableRoles]);

    const handleDropdownChange = (value: string | null): void => {
        setSelectedRoleId(value === 'none' ? null : value);
    };

    return (
        <div className="max-w-3xl space-y-10 pb-20">
            <div>
                <Heading className="mb-1" level={2} variant="section">
                    Server Behaviour
                </Heading>
                <Text variant="muted">
                    Configure how users interact with your server and automated
                    actions (one day).
                </Text>
            </div>

            <div className="space-y-6">
                <div className="space-y-4">
                    <div className="space-y-1">
                        <Text as="p" weight="semibold">
                            Default Join Role
                        </Text>
                        <Text as="p" size="xs" variant="muted">
                            Automatically assign this role to new members when
                            they join the server.
                        </Text>
                    </div>

                    <div className="max-w-md">
                        <DropdownWithSearch
                            noOptionsMessage="No roles found"
                            options={dropdownOptions}
                            placeholder="Select a role..."
                            searchPlaceholder="Search roles..."
                            value={
                                selectedRoleId === null
                                    ? 'none'
                                    : selectedRoleId
                            }
                            onChange={handleDropdownChange}
                        />
                    </div>
                </div>

                <div className="border-t border-border-subtle pt-6">
                    <div className="flex items-center justify-between">
                        <div className="space-y-1">
                            <Text as="p" weight="semibold">
                                Disable Custom Fonts
                            </Text>
                            <Text as="p" size="xs" variant="muted">
                                Force all members to use system fonts in this
                                server.
                            </Text>
                        </div>
                        <Toggle
                            checked={disableCustomFonts}
                            onCheckedChange={setDisableCustomFonts}
                        />
                    </div>
                </div>

                <div className="border-t border-border-subtle pt-6">
                    <div className="flex items-center justify-between">
                        <div className="space-y-1">
                            <Text as="p" weight="semibold">
                                Disable Username Glow and Custom Color
                            </Text>
                            <Text as="p" size="xs" variant="muted">
                                Force all members to use standard colors without
                                glow.
                            </Text>
                        </div>
                        <Toggle
                            checked={disableUsernameGlowAndCustomColor}
                            onCheckedChange={
                                setDisableUsernameGlowAndCustomColor
                            }
                        />
                    </div>
                </div>

                <div className="space-y-4 border-t border-border-subtle pt-6">
                    <div className="space-y-1">
                        <Text as="p" weight="semibold">
                            System Messages Channel
                        </Text>
                        <Text as="p" size="xs" variant="muted">
                            Where friendly little notes, like a new member
                            arriving, get posted.
                        </Text>
                    </div>

                    <div className="max-w-md">
                        <DropdownWithSearch
                            noOptionsMessage="No text channels found"
                            options={systemChannelOptions}
                            placeholder="Select a channel..."
                            searchPlaceholder="Search channels..."
                            value={systemChannelId ?? 'none'}
                            onChange={(value): void => {
                                patch({
                                    systemChannelId:
                                        value === 'none' ? null : value,
                                });
                            }}
                        />
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="space-y-1">
                            <Text as="p" weight="semibold">
                                Welcome New Members
                            </Text>
                            <Text as="p" size="xs" variant="muted">
                                Post a cozy hello when someone joins.
                            </Text>
                        </div>
                        <Toggle
                            aria-label="Welcome New Members"
                            checked={joinMessagesEnabled}
                            disabled={systemChannelId === null}
                            onCheckedChange={(checked): void => {
                                patch({ joinMessagesEnabled: checked });
                            }}
                        />
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="space-y-1">
                            <Text as="p" weight="semibold">
                                Say Goodbye to Members
                            </Text>
                            <Text as="p" size="xs" variant="muted">
                                Post a gentle farewell when someone leaves.
                            </Text>
                        </div>
                        <Toggle
                            aria-label="Say Goodbye to Members"
                            checked={leaveMessagesEnabled}
                            disabled={systemChannelId === null}
                            onCheckedChange={(checked): void => {
                                patch({ leaveMessagesEnabled: checked });
                            }}
                        />
                    </div>
                </div>

                <MarkdownBlockadeSettings
                    isPending={isUpdating}
                    rules={server.markdownBlockadeRules}
                    serverId={serverId}
                    onSave={(markdownBlockadeRules): void => {
                        updateServer({ markdownBlockadeRules });
                    }}
                />
            </div>

            <SettingsFloatingBar
                isPending={isUpdating}
                isVisible={hasChanges}
                onReset={handleReset}
                onSave={handleSave}
            />
        </div>
    );
};

export const ServerBehaviourSettings = ({
    serverId,
}: ServerBehaviourSettingsProps) => {
    const { data: server, isLoading: isServerLoading } =
        useServerDetails(serverId);
    const { data: roles, isLoading: isRolesLoading } = useRoles(serverId);
    const { data: channels, isLoading: isChannelsLoading } =
        useChannels(serverId);

    if (isServerLoading || isRolesLoading || isChannelsLoading) {
        return (
            <div className="flex h-full items-center justify-center">
                <LoadingSpinner />
            </div>
        );
    }

    if (!server || !roles) return null;

    return (
        <ServerBehaviourSettingsForm
            channels={channels ?? []}
            key={server.id}
            roles={roles}
            server={server}
            serverId={serverId}
        />
    );
};
