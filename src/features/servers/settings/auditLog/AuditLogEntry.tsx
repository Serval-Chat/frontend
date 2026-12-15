import React, { useState } from 'react';

import {
    AtSign,
    ChevronDown,
    ChevronRight,
    Crown,
    Edit2,
    Link,
    PlusCircle,
    Repeat,
    Settings,
    ShieldAlert,
    Smile,
    Trash2,
    UserMinus,
    UserPlus,
    UserX,
} from 'lucide-react';

import type { AuditLogEntry as IAuditLogEntry } from '@/api/auditLog/auditLog.types';
import { useMembers, useRoles } from '@/api/servers/servers.queries';
import type { Role } from '@/api/servers/servers.types';
import { UserProfilePicture } from '@/features/users/UserProfilePicture';
import { ProfilePopup } from '@/features/users/profile/ProfilePopup';
import { Box } from '@/ui/primitives/Box';
import { Pressable } from '@/ui/primitives/Pressable';
import { Text } from '@/ui/primitives/Text';
import { Tooltip } from '@/ui/primitives/Tooltip';
import { APP_LOCALE } from '@/utils/locale';
import { getRoleStyle } from '@/utils/roleColor';

import { AuditLogDiff } from './AuditLogDiff';

interface AuditLogEntryProps {
    entry: IAuditLogEntry;
    serverId: string;
    globalExpandState?: 'expanded' | 'collapsed' | null;
}

const getActionDetails = (
    action: string,
): { icon: React.ElementType; color: string; bg: string } => {
    switch (action) {
        case 'create_channel':
        case 'create_category':
        case 'role_created':
        case 'role_create': {
            return {
                icon: PlusCircle,
                color: 'text-green-500',
                bg: 'bg-green-500/10',
            };
        }
        case 'edit_channel':
        case 'edit_category':
        case 'role_edited':
        case 'role_update':
        case 'update_server':
        case 'role_icon_updated':
        case 'edit_message': {
            return {
                icon: Edit2,
                color: 'text-yellow-500',
                bg: 'bg-yellow-500/10',
            };
        }
        case 'delete_channel':
        case 'delete_category':
        case 'role_removed':
        case 'role_delete':
        case 'delete_message':
        case 'flush_deleted_messages':
        case 'reactions_removed':
        case 'reaction_clear': {
            return { icon: Trash2, color: 'text-red-500', bg: 'bg-red-500/10' };
        }
        case 'user_kick': {
            return {
                icon: UserMinus,
                color: 'text-orange-500',
                bg: 'bg-orange-500/10',
            };
        }
        case 'user_ban': {
            return { icon: UserX, color: 'text-red-500', bg: 'bg-red-500/10' };
        }
        case 'user_unban': {
            return {
                icon: UserPlus,
                color: 'text-green-500',
                bg: 'bg-green-500/10',
            };
        }
        case 'user_join':
        case 'member_join': {
            return {
                icon: UserPlus,
                color: 'text-green-500',
                bg: 'bg-green-500/10',
            };
        }
        case 'user_leave': {
            return {
                icon: UserMinus,
                color: 'text-orange-500',
                bg: 'bg-orange-500/10',
            };
        }
        case 'owner_changed': {
            return {
                icon: Crown,
                color: 'text-yellow-400',
                bg: 'bg-yellow-400/10',
            };
        }
        case 'role_given': {
            return {
                icon: ShieldAlert,
                color: 'text-blue-500',
                bg: 'bg-blue-500/10',
            };
        }
        case 'emoji_create':
        case 'emoji_delete': {
            return {
                icon: Smile,
                color: 'text-purple-500',
                bg: 'bg-purple-500/10',
            };
        }
        case 'invite_create':
        case 'invite_delete':
        case 'vanity_link_set':
        case 'vanity_link_delete': {
            return { icon: Link, color: 'text-cyan-500', bg: 'bg-cyan-500/10' };
        }
        case 'roles_reordered': {
            return {
                icon: Repeat,
                color: 'text-yellow-500',
                bg: 'bg-yellow-500/10',
            };
        }
        default: {
            return {
                icon: Settings,
                color: 'text-gray-500',
                bg: 'bg-gray-500/10',
            };
        }
    }
};

const formatActionName = (action: string): string =>
    action
        .split('_')
        .map((word): string => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');

const UserWithAvatar = ({
    username,
    avatarUrl,
    userId,
    onClick,
}: {
    username: string;
    avatarUrl?: string;
    userId?: string;
    onClick?: (e: React.MouseEvent) => void;
}): React.ReactNode => {
    const content = (
        <>
            <UserProfilePicture
                noIndicator
                size="xs"
                src={avatarUrl}
                username={username}
            />
            {`@${username}`}
        </>
    );

    if (!userId) {
        return (
            <Text className="relative top-[-1px] inline-flex items-center gap-1.5 align-middle mix-blend-plus-lighter">
                {content}
            </Text>
        );
    }

    return (
        <Pressable
            className="relative top-[-1px] inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 align-middle mix-blend-plus-lighter hover:underline"
            onClick={onClick}
        >
            {content}
        </Pressable>
    );
};

const asNonEmptyString = (value: unknown): string | undefined =>
    typeof value === 'string' && value !== '' ? value : undefined;

const getAuditTargetDisplay = ({
    entry,
    onProfileClick,
}: {
    entry: IAuditLogEntry;
    onProfileClick: (id: string) => (e: React.MouseEvent) => void;
}): React.ReactNode => {
    if (entry.action === 'role_given' || entry.action === 'role_removed') {
        const roleNameValue = asNonEmptyString(entry.metadata?.roleName);
        const roleName =
            roleNameValue === undefined ? 'a role' : `role "${roleNameValue}"`;
        const userNode = entry.target?.username ? (
            <UserWithAvatar
                avatarUrl={entry.target.avatarUrl}
                userId={entry.target.id}
                username={entry.target.username}
                onClick={
                    entry.target.id
                        ? onProfileClick(entry.target.id)
                        : undefined
                }
            />
        ) : entry.target?.name ? (
            ` @${entry.target.name}`
        ) : (
            ''
        );
        const preposition = entry.action === 'role_given' ? 'to ' : 'from ';
        return (
            <Text className="inline-flex items-center gap-1">
                {roleName}
                {userNode ? (
                    <>
                        {` ${preposition}`}
                        {userNode}
                    </>
                ) : (
                    ''
                )}
            </Text>
        );
    }

    if (
        entry.action === 'delete_message' ||
        entry.action === 'edit_message' ||
        entry.action === 'pin_message' ||
        entry.action === 'unpin_message' ||
        entry.action === 'sticky_message' ||
        entry.action === 'unsticky_message'
    ) {
        const author = entry.target?.username ? (
            <>
                <UserWithAvatar
                    avatarUrl={entry.target.avatarUrl}
                    userId={entry.target.id}
                    username={entry.target.username}
                    onClick={
                        entry.target.id
                            ? onProfileClick(entry.target.id)
                            : undefined
                    }
                />
                's
            </>
        ) : (
            'a'
        );
        const channel = entry.metadata?.channelName
            ? `#${entry.metadata.channelName}`
            : entry.metadata?.channelId
              ? `channel ${entry.metadata.channelId}`
              : 'a channel';
        return (
            <Text className="inline-flex items-center gap-1">
                {author} message in {channel}
            </Text>
        );
    }

    if (entry.action === 'emoji_create' || entry.action === 'emoji_delete') {
        return entry.metadata?.emojiName
            ? `emoji :${entry.metadata.emojiName}:`
            : 'an emoji';
    }

    if (entry.action === 'invite_create' || entry.action === 'invite_delete') {
        return entry.metadata?.code
            ? `invite ${String(entry.metadata.code)}`
            : 'an invite';
    }

    if (
        entry.action === 'vanity_link_set' ||
        entry.action === 'vanity_link_delete'
    ) {
        return entry.metadata?.code
            ? `vanity link ${String(entry.metadata.code)}`
            : 'a vanity link';
    }

    if (entry.action === 'member_join') {
        const code = entry.metadata?.inviteCode
            ? ` via ${String(entry.metadata.inviteCode)}`
            : '';
        return entry.target?.username ? (
            <Text className="inline-flex items-center gap-1">
                server{code} as{' '}
                <UserWithAvatar
                    avatarUrl={entry.target.avatarUrl}
                    userId={entry.target.id}
                    username={entry.target.username}
                    onClick={
                        entry.target.id
                            ? onProfileClick(entry.target.id)
                            : undefined
                    }
                />
            </Text>
        ) : (
            `server${code}`
        );
    }

    if (entry.action === 'roles_reordered') return 'role order';
    if (entry.action === 'owner_changed') {
        return entry.target?.username ? (
            <UserWithAvatar
                avatarUrl={entry.target.avatarUrl}
                userId={entry.target.id}
                username={entry.target.username}
                onClick={
                    entry.target.id
                        ? onProfileClick(entry.target.id)
                        : undefined
                }
            />
        ) : (
            'new owner'
        );
    }

    if (entry.target?.name) {
        if (entry.targetType === 'channel')
            return `channel "#${entry.target.name}"`;
        if (entry.targetType === 'role') return `role "${entry.target.name}"`;
        if (entry.targetType === 'category')
            return `category "${entry.target.name}"`;
        if (entry.targetType === 'user')
            return (
                <Text className="inline-flex items-center gap-1">
                    user{' '}
                    <UserWithAvatar
                        avatarUrl={entry.target.avatarUrl}
                        userId={entry.target.id}
                        username={entry.target.name}
                        onClick={
                            entry.target.id
                                ? onProfileClick(entry.target.id)
                                : undefined
                        }
                    />
                </Text>
            );
        return `target "${entry.target.name}"`;
    }

    if (entry.metadata?.channelName)
        return `channel "#${entry.metadata.channelName}"`;
    if (entry.metadata?.roleName) return `role "${entry.metadata.roleName}"`;
    if (entry.metadata?.categoryName)
        return `category "${entry.metadata.categoryName}"`;

    if (entry.target?.username)
        return (
            <UserWithAvatar
                avatarUrl={entry.target.avatarUrl}
                userId={entry.target.id}
                username={entry.target.username}
                onClick={
                    entry.target.id
                        ? onProfileClick(entry.target.id)
                        : undefined
                }
            />
        );

    if (entry.targetType === 'server') return 'the server';

    if (entry.metadata?.channelId) return `channel ${entry.metadata.channelId}`;
    if (entry.targetId) return `ID: ${entry.targetId}`;

    return 'the server';
};

const RoleReorderVisualizer = ({
    oldOrder,
    newOrder,
    roles,
}: {
    oldOrder: string[];
    newOrder: string[];
    roles: Role[] | undefined;
}): React.ReactNode => {
    const ITEM_HEIGHT_PX = 28;
    const SVG_WIDTH_PX = 50;

    const renderRoleItem = (
        roleName: string,
        indicator?: React.ReactNode,
    ): React.ReactNode => {
        const role = roles?.find((r): boolean => r.name === roleName);
        const style = getRoleStyle(role);

        return (
            <li
                className={`mb-1.5 flex items-center truncate rounded px-2 text-sm shadow-sm transition-all ${role ? 'font-medium text-white' : 'border border-border-subtle bg-background text-text-muted'}`}
                key={String(roleName)}
                style={{
                    height: ITEM_HEIGHT_PX,
                    ...(role ? style : {}),
                }}
                title={String(roleName)}
            >
                <AtSign className="mr-1 shrink-0" size={14} />
                <Text className="truncate">{String(roleName)}</Text>
                {indicator ? (
                    <div className="ml-auto flex items-center pl-2">
                        {indicator}
                    </div>
                ) : null}
            </li>
        );
    };

    return (
        <div className="relative mt-4 flex items-start gap-2 overflow-x-auto pb-2 opacity-90">
            {/* Left List */}
            <div className="min-w-[120px] flex-1">
                <div className="mb-2 text-xs font-medium tracking-wider text-text-muted uppercase">
                    Previous
                </div>
                <ul className="flex flex-col" style={{ padding: 0, margin: 0 }}>
                    {oldOrder.map(
                        (roleName): React.ReactNode =>
                            renderRoleItem(String(roleName)),
                    )}
                </ul>
            </div>

            {/* Middle SVG Canvas */}
            <div
                className="hidden flex-none pt-6 sm:block"
                style={{ width: SVG_WIDTH_PX }}
            >
                <svg
                    height={oldOrder.length * (ITEM_HEIGHT_PX + 6)}
                    style={{ overflow: 'visible' }}
                    width={SVG_WIDTH_PX}
                >
                    <defs>
                        <marker
                            id="arrowhead-moved"
                            markerHeight="8"
                            markerUnits="userSpaceOnUse"
                            markerWidth="8"
                            orient="auto"
                            refX="0"
                            refY="4"
                        >
                            <polygon fill="#3b82f6" points="0 0, 8 4, 0 8" />
                        </marker>
                        <marker
                            id="arrowhead-static"
                            markerHeight="8"
                            markerUnits="userSpaceOnUse"
                            markerWidth="8"
                            orient="auto"
                            refX="0"
                            refY="4"
                        >
                            <polygon
                                fill="#52525b"
                                opacity="0.5"
                                points="0 0, 8 4, 0 8"
                            />
                        </marker>
                    </defs>
                    {oldOrder.map((roleName, i) => {
                        const j = newOrder.indexOf(roleName);
                        if (j === -1) return null;

                        const gap = 6;
                        const y1 =
                            i * (ITEM_HEIGHT_PX + gap) + ITEM_HEIGHT_PX / 2;
                        const y2 =
                            j * (ITEM_HEIGHT_PX + gap) + ITEM_HEIGHT_PX / 2;

                        const isMoved = i !== j;
                        const strokeColor = isMoved ? '#3b82f6' : '#52525b';
                        const opacity = isMoved ? 1 : 0.3;
                        const marker = isMoved
                            ? 'url(#arrowhead-moved)'
                            : 'url(#arrowhead-static)';

                        const endX = SVG_WIDTH_PX - 8;
                        const d = `M 0 ${y1} C ${SVG_WIDTH_PX / 2} ${y1}, ${SVG_WIDTH_PX / 2} ${y2}, ${endX} ${y2}`;

                        return (
                            <path
                                className="transition-[d,opacity,stroke] duration-300"
                                d={d}
                                fill="none"
                                key={`path-${roleName}`}
                                markerEnd={marker}
                                opacity={opacity}
                                stroke={strokeColor}
                                strokeWidth="1.5"
                            />
                        );
                    })}
                </svg>
            </div>

            {/* Right List */}
            <div className="min-w-[140px] flex-1">
                <div className="mb-2 text-xs font-medium tracking-wider text-text-muted uppercase">
                    New
                </div>
                <ul className="flex flex-col" style={{ padding: 0, margin: 0 }}>
                    {newOrder.map((roleName): React.ReactNode => {
                        const oldIndex = oldOrder.indexOf(String(roleName));
                        const newIndex = newOrder.indexOf(String(roleName));
                        const diff = oldIndex === -1 ? 0 : oldIndex - newIndex;
                        let indicator = null;
                        if (diff > 0) {
                            indicator = (
                                <Text
                                    className="rounded bg-black/20 px-1 text-green-300"
                                    size="xs"
                                    weight="bold"
                                >
                                    ↑ {diff}
                                </Text>
                            );
                        } else if (diff < 0) {
                            indicator = (
                                <Text
                                    className="rounded bg-black/20 px-1 text-red-300"
                                    size="xs"
                                    weight="bold"
                                >
                                    ↓ {Math.abs(diff)}
                                </Text>
                            );
                        }

                        return renderRoleItem(String(roleName), indicator);
                    })}
                </ul>
            </div>
        </div>
    );
};

export const AuditLogEntry = ({
    entry,
    serverId,
    globalExpandState,
}: AuditLogEntryProps) => {
    const { icon: Icon, color, bg } = getActionDetails(entry.action);
    const [expandedRoles, setExpandedRoles] = useState(false);
    const [profileState, setProfileState] = useState<{
        id: string;
        x: number;
        y: number;
    } | null>(null);

    const handleProfileClick =
        (id: string): ((e: React.MouseEvent) => void) =>
        (e: React.MouseEvent): void => {
            e.stopPropagation();
            setProfileState({ id, x: e.clientX, y: e.clientY });
        };

    const [syncedGlobalExpandState, setSyncedGlobalExpandState] =
        useState(globalExpandState);
    if (globalExpandState !== syncedGlobalExpandState) {
        setSyncedGlobalExpandState(globalExpandState);
        if (globalExpandState === 'expanded') {
            setExpandedRoles(true);
        } else if (globalExpandState === 'collapsed') {
            setExpandedRoles(false);
        }
    }

    const { data: roles } = useRoles(serverId);
    const { data: members } = useMembers(serverId);

    const currentMember = profileState?.id
        ? members?.find((m): boolean => m.user.id === profileState.id)
        : undefined;

    const currentMemberRoles = currentMember?.roles
        ? currentMember.roles.reduce<Role[]>((resolvedRoles, roleId) => {
              const role = roles?.find((r): boolean => r.id === roleId);
              if (role) resolvedRoles.push(role);
              return resolvedRoles;
          }, [])
        : undefined;

    const topRoleWithColor = currentMemberRoles
        ?.slice()
        .sort((a, b): number => b.position - a.position)
        .find((r): string | undefined => r.color || r.startColor);

    const topRoleWithIcon = currentMemberRoles
        ?.slice()
        .sort((a, b): number => b.position - a.position)
        .find((r): string | undefined => r.icon);

    const targetDisplay = getAuditTargetDisplay({
        entry,
        onProfileClick: handleProfileClick,
    });

    return (
        <div className="glass flex items-center gap-4 rounded-lg border border-border-subtle bg-bg-subtle p-4 transition-colors hover:bg-bg-subtle">
            <div
                className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${bg}`}
            >
                <Icon className={`h-5 w-5 ${color}`} />
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                        <Box className="mr-0.5 flex items-center gap-2">
                            <UserProfilePicture
                                noIndicator
                                size="xs"
                                src={entry.moderator.avatarUrl}
                                username={entry.moderator.username}
                                onClick={handleProfileClick(entry.moderator.id)}
                            />
                            <Text
                                className="cursor-pointer hover:underline"
                                weight="medium"
                                onClick={handleProfileClick(entry.moderator.id)}
                            >
                                {entry.moderator.username}
                            </Text>
                        </Box>
                        <Text variant="muted">performed</Text>
                        <Text className={color} weight="medium">
                            {formatActionName(entry.action)}
                        </Text>
                        <Text variant="muted">on</Text>
                        <Text weight="medium">{targetDisplay}</Text>
                    </div>

                    <Tooltip
                        content={new Date(entry.createdAt).toLocaleString(
                            APP_LOCALE,
                        )}
                    >
                        <Text
                            className="cursor-help whitespace-nowrap"
                            size="sm"
                            variant="muted"
                        >
                            {new Date(entry.createdAt).toLocaleString(
                                APP_LOCALE,
                            )}
                        </Text>
                    </Tooltip>
                </div>

                {entry.reason ? (
                    <Text className="mt-2 italic" size="sm" variant="muted">
                        Reason: {entry.reason}
                    </Text>
                ) : null}

                {entry.metadata?.messageText ? (
                    <div className="mt-2 rounded border-l-2 border-red-500/50 bg-background p-2 text-sm break-words whitespace-pre-wrap text-text-muted">
                        {String(entry.metadata.messageText)}
                    </div>
                ) : null}

                {entry.action !== 'roles_reordered' &&
                entry.changes &&
                entry.changes.length > 0 ? (
                    <AuditLogDiff changes={entry.changes} />
                ) : null}

                {entry.action === 'roles_reordered' &&
                Array.isArray(entry.metadata?.roleOrder) ? (
                    <div className="mt-2 text-sm">
                        <Pressable
                            className="flex items-center gap-1 text-xs text-text-muted hover:text-foreground"
                            onClick={(): void => {
                                setExpandedRoles(!expandedRoles);
                            }}
                        >
                            {expandedRoles ? (
                                <ChevronDown className="h-3 w-3" />
                            ) : (
                                <ChevronRight className="h-3 w-3" />
                            )}
                            {expandedRoles
                                ? 'Hide Order Changes'
                                : 'Show Order Changes'}
                        </Pressable>
                        {expandedRoles ? (
                            <div className="mt-2 rounded-md bg-bg-subtle p-3">
                                {entry.metadata.oldRoleOrder &&
                                Array.isArray(entry.metadata.oldRoleOrder) ? (
                                    <RoleReorderVisualizer
                                        newOrder={
                                            entry.metadata.roleOrder as string[]
                                        }
                                        oldOrder={
                                            entry.metadata
                                                .oldRoleOrder as string[]
                                        }
                                        roles={roles}
                                    />
                                ) : (
                                    <>
                                        <div className="mb-2 text-xs font-medium text-text-muted">
                                            New Order (Highest to Lowest):
                                        </div>
                                        <ol className="ml-1 list-inside list-decimal space-y-0.5 text-text-muted">
                                            {(
                                                entry.metadata
                                                    .roleOrder as string[]
                                            ).map((roleName) => (
                                                <li key={`role-${roleName}`}>
                                                    {String(roleName)}
                                                </li>
                                            ))}
                                        </ol>
                                    </>
                                )}
                            </div>
                        ) : null}
                    </div>
                ) : null}

                {entry.metadata?.uses !== undefined ||
                entry.metadata?.inviteUses !== undefined ||
                entry.metadata?.maxUses !== undefined ||
                entry.metadata?.inviteMaxUses !== undefined ||
                entry.metadata?.expiresAt ||
                entry.metadata?.inviteExpiresAt ? (
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-border-subtle pt-2 text-sm text-text-muted">
                        {entry.metadata?.uses !== undefined ||
                        entry.metadata?.inviteUses !== undefined ? (
                            <Text size="sm">
                                Uses:{' '}
                                <Text className="text-foreground">
                                    {
                                        (entry.metadata?.uses ??
                                            entry.metadata?.inviteUses) as
                                            | string
                                            | number
                                    }
                                </Text>
                            </Text>
                        ) : null}
                        {entry.metadata?.maxUses !== undefined ||
                        entry.metadata?.inviteMaxUses !== undefined ? (
                            <Text size="sm">
                                Max Uses:{' '}
                                <Text className="text-foreground">
                                    {Number(
                                        entry.metadata?.maxUses ??
                                            entry.metadata?.inviteMaxUses,
                                    ) > 0
                                        ? ((entry.metadata?.maxUses ??
                                              entry.metadata?.inviteMaxUses) as
                                              | string
                                              | number)
                                        : 'Infinite'}
                                </Text>
                            </Text>
                        ) : null}
                        {entry.metadata?.expiresAt ||
                        entry.metadata?.inviteExpiresAt ? (
                            <Text size="sm">
                                Expires:{' '}
                                <Text className="text-foreground">
                                    {new Date(
                                        String(
                                            entry.metadata?.expiresAt ??
                                                entry.metadata?.inviteExpiresAt,
                                        ),
                                    ).toLocaleString(APP_LOCALE)}
                                </Text>
                            </Text>
                        ) : null}
                    </div>
                ) : null}
            </div>

            {profileState ? (
                <ProfilePopup
                    iconRole={topRoleWithIcon}
                    isOpen={!!profileState}
                    joinedAt={currentMember?.joinedAt}
                    position={{ x: profileState.x, y: profileState.y }}
                    role={topRoleWithColor}
                    roles={currentMemberRoles}
                    serverId={serverId}
                    userId={profileState.id}
                    onClose={(): void => {
                        setProfileState(null);
                    }}
                />
            ) : null}
        </div>
    );
};
