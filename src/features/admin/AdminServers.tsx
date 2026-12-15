import { type ReactNode, useEffect, useState } from 'react';

import {
    BadgeCheck,
    Eye,
    Play,
    RotateCcw,
    Search,
    Server as ServerIconLucide,
    ShieldCheck,
    ShieldOff,
    Trash2,
    Users,
    XCircle,
} from 'lucide-react';

import type { Server } from '@/api/servers/servers.types';
import { ADMIN_CONSTANTS } from '@/constants/admin';
import {
    useAdminServerVerificationStats,
    useAdminServers,
    useDeleteServer,
    useRestoreServer,
    useRunServerVerificationNow,
    useSetServerVerificationOverride,
} from '@/features/admin/hooks/useAdminServers';
import { ServerIcon } from '@/features/servers/ServerIcon';
import { UserProfilePicture } from '@/features/users/UserProfilePicture';
import { Button } from '@/ui/primitives/Button';
import { Heading } from '@/ui/primitives/Heading';
import { Input } from '@/ui/primitives/Input';
import { LoadingSpinner } from '@/ui/primitives/LoadingSpinner';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/ui/primitives/Table';
import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';

const formatScore = (score?: number): string =>
    score === undefined ? '0.00' : score.toFixed(2);

const formatDate = (value?: string | Date | null): string => {
    if (value === undefined || value === null) return 'Never';
    return new Date(value).toLocaleString();
};

type AdminServerRowData = NonNullable<
    ReturnType<typeof useAdminServers>['data']
>[number];

const AdminServerRow = ({
    server,
    isSettingOverride,
    isDeleting,
    isRestoring,
    onViewServer,
    onSetOverride,
    onDelete,
    onRestore,
}: {
    server: AdminServerRowData;
    isSettingOverride: boolean;
    isDeleting: boolean;
    isRestoring: boolean;
    onViewServer: (serverId: string) => void;
    onSetOverride: (args: {
        serverId: string;
        override: 'verified' | 'unverified' | null;
    }) => void;
    onDelete: (serverId: string, serverName: string) => void;
    onRestore: (serverId: string) => void;
}) => (
    <TableRow>
        <TableCell className="min-w-0">
            <div className="flex items-center gap-3 overflow-hidden">
                <ServerIcon server={server as unknown as Server} size="sm" />
                <div className="flex max-w-[150px] min-w-0 flex-col truncate md:max-w-[250px]">
                    <div className="flex min-w-0 items-center gap-1.5">
                        {server.verified ? (
                            <BadgeCheck
                                className="shrink-0 text-primary"
                                size={16}
                                strokeWidth={2.5}
                            />
                        ) : null}
                        <Text
                            className="truncate"
                            variant="default"
                            weight="bold"
                        >
                            {server.name}
                        </Text>
                    </div>
                    <Text
                        className="font-mono text-[10px] opacity-60"
                        variant="muted"
                    >
                        {server.id}
                    </Text>
                </div>
            </div>
        </TableCell>

        <TableCell monospace>{formatScore(server.verificationScore)}</TableCell>

        <TableCell>
            <div className="flex flex-wrap items-center gap-1.5">
                <div
                    className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase',
                        server.verificationEligible
                            ? 'bg-primary/10 text-primary'
                            : 'bg-danger/10 text-danger',
                    )}
                >
                    {server.verificationEligible ? 'Yes' : 'No'}
                </div>
            </div>
        </TableCell>

        <TableCell>
            <div className="flex flex-wrap items-center gap-1.5">
                <div
                    className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase',
                        server.verified
                            ? 'bg-primary/10 text-primary'
                            : 'bg-bg-secondary text-muted-foreground',
                    )}
                >
                    {server.verified ? 'Yes' : 'No'}
                </div>
                {server.verificationOverride ? (
                    <div className="inline-flex rounded-full bg-caution/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-caution uppercase">
                        Override
                    </div>
                ) : null}
            </div>
        </TableCell>

        <TableCell className="max-w-[220px]">
            {server.verificationEligible ? (
                <Text size="xs" variant="muted">
                    -
                </Text>
            ) : (
                <Text className="line-clamp-2" size="xs" variant="muted">
                    {server.verificationFailureReasons?.join(', ') ||
                        'Not computed'}
                </Text>
            )}
        </TableCell>

        <TableCell className="min-w-0">
            {server.owner ? (
                <div className="flex min-w-0 items-center gap-3 space-x-0">
                    <UserProfilePicture
                        size="sm"
                        src={server.owner.profilePicture}
                        username={server.owner.username}
                    />
                    <div className="flex min-w-0 flex-col truncate">
                        <Text className="truncate" size="sm" weight="medium">
                            {server.owner.username}
                        </Text>
                    </div>
                </div>
            ) : (
                <Text className="italic" color="danger" size="xs">
                    Unknown Owner
                </Text>
            )}
        </TableCell>

        <TableCell>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="opacity-40" size={14} />
                <Text weight="bold">{server.memberCount}</Text>
            </div>
        </TableCell>

        <TableCell align="right" className="shrink-0">
            <div className="flex shrink-0 justify-end gap-1">
                <Button
                    size="sm"
                    title="View Server Details"
                    variant="ghost"
                    onClick={(): void => {
                        onViewServer(server.id);
                    }}
                >
                    <Eye size={16} />
                </Button>
                <Button
                    disabled={isSettingOverride}
                    size="sm"
                    title="Force Verified"
                    variant="ghost"
                    onClick={(): void => {
                        onSetOverride({
                            serverId: server.id,
                            override: 'verified',
                        });
                    }}
                >
                    <ShieldCheck size={16} />
                </Button>
                <Button
                    disabled={isSettingOverride}
                    size="sm"
                    title="Force Unverified"
                    variant="ghost"
                    onClick={(): void => {
                        onSetOverride({
                            serverId: server.id,
                            override: 'unverified',
                        });
                    }}
                >
                    <ShieldOff size={16} />
                </Button>
                {server.verificationOverride ? (
                    <Button
                        disabled={isSettingOverride}
                        size="sm"
                        title="Clear Verification Override"
                        variant="ghost"
                        onClick={(): void => {
                            onSetOverride({
                                serverId: server.id,
                                override: null,
                            });
                        }}
                    >
                        <XCircle size={16} />
                    </Button>
                ) : null}
                {server.deletedAt ? (
                    <Button
                        className="text-primary hover:bg-primary/10"
                        disabled={isRestoring}
                        size="sm"
                        title="Restore Server"
                        variant="ghost"
                        onClick={(): void => {
                            onRestore(server.id);
                        }}
                    >
                        <RotateCcw size={16} />
                    </Button>
                ) : (
                    <Button
                        className="text-danger hover:bg-danger/10"
                        disabled={isDeleting}
                        size="sm"
                        title="Delete Server"
                        variant="ghost"
                        onClick={(): void => {
                            onDelete(server.id, server.name);
                        }}
                    >
                        <Trash2 size={16} />
                    </Button>
                )}
            </div>
        </TableCell>
    </TableRow>
);

export const AdminServers = ({
    onViewServer,
}: {
    onViewServer: (serverId: string) => void;
}): ReactNode => {
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page, setPage] = useState(0);
    const LIMIT = ADMIN_CONSTANTS.DEFAULT_PAGE_SIZE;

    useEffect((): (() => void) => {
        const timer = setTimeout((): void => {
            setDebouncedSearch(searchTerm);
            setPage(0);
        }, ADMIN_CONSTANTS.SEARCH_DEBOUNCE_MS);
        return (): void => {
            clearTimeout(timer);
        };
    }, [searchTerm]);

    const { data: servers, isLoading } = useAdminServers(
        debouncedSearch,
        page,
        LIMIT,
    );
    const { data: verificationStats } = useAdminServerVerificationStats();
    const { mutate: runVerificationNow, isPending: isRunningVerification } =
        useRunServerVerificationNow();
    const { mutate: setVerificationOverride, isPending: isSettingOverride } =
        useSetServerVerificationOverride();
    const { mutate: deleteServer, isPending: isDeleting } = useDeleteServer();
    const { mutate: restoreServer, isPending: isRestoring } =
        useRestoreServer();

    const handleDelete = (serverId: string, serverName: string): void => {
        if (
            confirm(
                `Are you sure you want to delete the server "${serverName}"?`,
            )
        ) {
            deleteServer(serverId);
        }
    };

    const handleRestore = (serverId: string): void => {
        restoreServer(serverId);
    };

    return (
        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-4 duration-700">
            {/* Header */}
            <div className="flex flex-col gap-1">
                <Heading
                    className="flex items-center gap-3"
                    level={2}
                    variant="admin-page"
                >
                    <ServerIconLucide className="text-primary" />
                    Server Moderation
                </Heading>
                <Text as="p" variant="muted">
                    Monitor and manage all servers across the platform.
                </Text>
            </div>

            {/* Toolbar */}
            <div className="glass flex items-center gap-4 rounded-lg border border-border-subtle bg-bg-subtle p-3">
                <div className="relative flex-1">
                    <Input
                        icon={<Search size={16} />}
                        placeholder="Search servers by name..."
                        size="admin"
                        type="text"
                        value={searchTerm}
                        variant="admin"
                        onChange={(e): void => {
                            setSearchTerm(e.target.value);
                        }}
                    />
                </div>
                <Button
                    retainSize
                    disabled={isRunningVerification}
                    icon={Play}
                    loading={isRunningVerification}
                    size="sm"
                    onClick={(): void => {
                        runVerificationNow();
                    }}
                >
                    Run now
                </Button>
            </div>

            <div className="glass grid gap-3 rounded-lg border border-border-subtle bg-bg-subtle p-3 text-sm sm:grid-cols-2 xl:grid-cols-5">
                <div>
                    <Text
                        as="p"
                        className="text-[10px] uppercase"
                        variant="muted"
                    >
                        P80 threshold
                    </Text>
                    <Text className="font-mono" weight="bold">
                        {formatScore(verificationStats?.p80Threshold)}
                    </Text>
                </div>
                <div>
                    <Text
                        as="p"
                        className="text-[10px] uppercase"
                        variant="muted"
                    >
                        P65 threshold
                    </Text>
                    <Text className="font-mono" weight="bold">
                        {formatScore(verificationStats?.p65Threshold)}
                    </Text>
                </div>
                <div>
                    <Text
                        as="p"
                        className="text-[10px] uppercase"
                        variant="muted"
                    >
                        Eligible
                    </Text>
                    <Text weight="bold">
                        {verificationStats?.eligibleServerCount ?? 0}
                    </Text>
                </div>
                <div>
                    <Text
                        as="p"
                        className="text-[10px] uppercase"
                        variant="muted"
                    >
                        Verified
                    </Text>
                    <Text weight="bold">
                        {verificationStats?.verifiedServerCount ?? 0}
                    </Text>
                </div>
                <div>
                    <Text
                        as="p"
                        className="text-[10px] uppercase"
                        variant="muted"
                    >
                        Last run
                    </Text>
                    <Text size="xs" weight="medium">
                        {formatDate(verificationStats?.lastRunAt)}
                    </Text>
                </div>
            </div>

            {/* Servers List */}
            <Table>
                <TableHeader>
                    <TableRow className="border-b border-border-subtle bg-bg-secondary/50">
                        <TableHead>Server</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Eligible</TableHead>
                        <TableHead>Verified</TableHead>
                        <TableHead>Failure reasons</TableHead>
                        <TableHead>Owner</TableHead>
                        <TableHead>Members</TableHead>
                        <TableHead align="right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell align="center" colSpan={8}>
                                <div className="py-12">
                                    <LoadingSpinner size="lg" />
                                </div>
                            </TableCell>
                        </TableRow>
                    ) : servers && servers.length > 0 ? (
                        servers.map((server) => (
                            <AdminServerRow
                                isDeleting={isDeleting}
                                isRestoring={isRestoring}
                                isSettingOverride={isSettingOverride}
                                key={server.id}
                                server={server}
                                onDelete={handleDelete}
                                onRestore={handleRestore}
                                onSetOverride={setVerificationOverride}
                                onViewServer={onViewServer}
                            />
                        ))
                    ) : (
                        <TableRow>
                            <TableCell align="center" colSpan={8}>
                                <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
                                    <ServerIconLucide
                                        className="mb-4 opacity-20"
                                        size={48}
                                    />
                                    <Text as="p" weight="medium">
                                        No servers found
                                    </Text>
                                    <Text
                                        as="p"
                                        className="opacity-60"
                                        size="sm"
                                    >
                                        Try searching for a different server
                                        name
                                    </Text>
                                </div>
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>

            {/* Pagination Controls */}
            {!isLoading && servers && (servers.length > 0 || page > 0) ? (
                <div className="glass flex items-center justify-between rounded-xl border border-border-subtle bg-bg-subtle px-4 py-2">
                    <Button
                        disabled={page === 0}
                        variant="ghost"
                        onClick={(): void => {
                            setPage((p): number => Math.max(0, p - 1));
                        }}
                    >
                        Previous
                    </Button>
                    <Text size="sm" variant="muted" weight="medium">
                        Page {page + 1}
                    </Text>
                    <Button
                        disabled={servers.length < LIMIT}
                        variant="ghost"
                        onClick={(): void => {
                            setPage((p): number => p + 1);
                        }}
                    >
                        Next
                    </Button>
                </div>
            ) : null}
        </div>
    );
};
