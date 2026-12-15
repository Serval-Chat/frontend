import { type ReactNode, useEffect, useState } from 'react';

import {
    AlertTriangle,
    Check,
    ChevronLeft,
    ChevronRight,
    Edit2,
    Eye,
    Search,
    ShieldAlert,
    ShieldCheck,
    User as UserIcon,
    VolumeX,
} from 'lucide-react';

import { useMe } from '@/api/users/users.queries';
import { ADMIN_CONSTANTS, ROLE_PRESETS } from '@/constants/admin';
import {
    useAdminUsers,
    useUpdateUserPermissions,
} from '@/features/admin/hooks/useAdminUsers';
import { UserProfilePicture } from '@/features/users/UserProfilePicture';
import type { AdminPermissions, AdminUser } from '@/types/admin';
import { Button } from '@/ui/primitives/Button';
import { Heading } from '@/ui/primitives/Heading';
import { Input } from '@/ui/primitives/Input';
import { LoadingOverlay } from '@/ui/primitives/LoadingOverlay';
import { LoadingSpinner } from '@/ui/primitives/LoadingSpinner';
import { Modal } from '@/ui/primitives/Modal';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/ui/primitives/Table';
import { Text } from '@/ui/primitives/Text';
import { Toggle } from '@/ui/primitives/Toggle';
import { cn } from '@/utils/cn';
import { APP_LOCALE } from '@/utils/locale';

const createDefaultPermissions = () => ({
    adminAccess: false,
    viewUsers: false,
    manageUsers: false,
    manageBadges: false,
    banUsers: false,
    viewBans: false,
    warnUsers: false,
    viewLogs: false,
    viewReports: false,
    manageServer: false,
    manageInvites: false,
    manageBots: false,
});

const PERMISSION_KEYS: (keyof AdminPermissions)[] = [
    'adminAccess',
    'viewUsers',
    'manageUsers',
    'manageBadges',
    'banUsers',
    'viewBans',
    'warnUsers',
    'viewLogs',
    'viewReports',
    'manageServer',
    'manageInvites',
    'manageBots',
];

const PermissionEditor = ({
    user,
    onClose,
}: {
    user: AdminUser;
    onClose: () => void;
}): ReactNode => {
    // Deliberately editable draft, not a stale-prop-copy bug: the only caller
    // renders this behind `key={editingUser.id}`, so a different user forces a
    // full remount (fresh initial state) instead of leaving stale permissions.
    // react-doctor-disable-next-line react-doctor/no-derived-useState
    const [permissions, setPermissions] = useState<AdminPermissions>(
        user.permissions,
    );
    const { mutate: updatePermissions, isPending } = useUpdateUserPermissions();
    const { data: currentUser } = useMe();
    const [showConfirm, setShowConfirm] = useState(false);

    const canEdit =
        currentUser?.permissions?.adminAccess ||
        currentUser?.permissions?.manageUsers;

    const handleSave = (): void => {
        setShowConfirm(true);
    };

    const confirmSave = (): void => {
        updatePermissions(
            { userId: user.id, permissions },
            {
                onSuccess: (): void => {
                    setShowConfirm(false);
                    onClose();
                },
            },
        );
    };

    const togglePermission = (key: keyof AdminPermissions): void => {
        if (!canEdit) return;
        setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const setRole = (role: 'admin' | 'moderator' | 'user'): void => {
        if (!canEdit) return;
        setPermissions({
            ...createDefaultPermissions(),
            ...ROLE_PRESETS[role],
        } as AdminPermissions);
    };

    return (
        <Modal
            isOpen
            title={`Edit Permissions: ${user.username}`}
            onClose={onClose}
        >
            <div className="space-y-6">
                {/* Quick Roles */}
                <div className="flex gap-2 rounded-lg bg-bg-secondary p-1">
                    <Button
                        className="flex-1 rounded-md py-1 text-xs font-bold transition-colors"
                        disabled={!canEdit}
                        variant="ghost"
                        onClick={(): void => {
                            setRole('user');
                        }}
                    >
                        User
                    </Button>
                    <Button
                        className="flex-1 rounded-md py-1 text-xs font-bold text-caution transition-colors"
                        disabled={!canEdit}
                        variant="ghost"
                        onClick={(): void => {
                            setRole('moderator');
                        }}
                    >
                        Moderator
                    </Button>
                    <Button
                        className="flex-1 rounded-md py-1 text-xs font-bold text-danger transition-colors"
                        disabled={!canEdit}
                        variant="ghost"
                        onClick={(): void => {
                            setRole('admin');
                        }}
                    >
                        Admin
                    </Button>
                </div>

                <div className="grid max-h-[60vh] grid-cols-1 gap-3 overflow-y-auto pr-2 md:grid-cols-2">
                    {PERMISSION_KEYS.map((key) => (
                        <div
                            className={cn(
                                'flex items-center justify-between rounded-xl border p-3 transition-all',
                                permissions[key]
                                    ? 'border-primary/50 bg-primary/5'
                                    : 'border-border-subtle bg-bg-secondary/30',
                            )}
                            key={key}
                        >
                            <div className="flex flex-col">
                                <Text size="sm" weight="medium">
                                    {key
                                        .replaceAll(/([A-Z])/g, ' $1')
                                        .replace(/^./, (str): string =>
                                            str.toUpperCase(),
                                        )}
                                </Text>
                                <Text
                                    className="text-[10px] opacity-70"
                                    variant="muted"
                                >
                                    {getPermissionDescription(key)}
                                </Text>
                            </div>
                            <Toggle
                                checked={permissions[key]}
                                onChange={(): void => {
                                    togglePermission(key);
                                }}
                            />
                        </div>
                    ))}
                </div>

                <div className="flex justify-end gap-3 border-t border-border-subtle pt-4">
                    <Button variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    {canEdit ? null : (
                        <Text
                            className="mr-2 self-center"
                            size="xs"
                            variant="danger"
                        >
                            You do not have permission to edit users.
                        </Text>
                    )}
                    <Button
                        className="rounded-xl px-6"
                        disabled={isPending || !canEdit}
                        loading={isPending}
                        variant="primary"
                        onClick={handleSave}
                    >
                        <Check size={16} /> Save Changes
                    </Button>
                </div>
            </div>

            {/* Confirmation Modal */}
            {showConfirm ? (
                <div className="animate-in fade-in fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm duration-200">
                    <div className="animate-in zoom-in-95 glass w-full max-w-md scale-100 rounded-2xl border border-border-subtle bg-background p-6 shadow-2xl duration-200">
                        <div className="mb-4 flex items-center gap-3 text-caution">
                            <AlertTriangle size={24} />
                            <Heading level={3}>Confirm Changes</Heading>
                        </div>
                        <Text as="p" className="mb-6" variant="muted">
                            Are you sure you want to update permissions for{' '}
                            <Text variant="default" weight="bold">
                                {user.username}
                            </Text>
                            ?
                            {permissions.adminAccess &&
                            !user.permissions.adminAccess ? (
                                <Text
                                    className="mt-2 block"
                                    variant="danger"
                                    weight="bold"
                                >
                                    Warning: You are granting Super Admin
                                    access!
                                </Text>
                            ) : null}
                        </Text>
                        <div className="flex justify-end gap-3">
                            <Button
                                variant="ghost"
                                onClick={(): void => {
                                    setShowConfirm(false);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                disabled={isPending}
                                loading={isPending}
                                variant="primary"
                                onClick={confirmSave}
                            >
                                Confirm Update
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}
            {/* Loading State Overlay */}
            <LoadingOverlay
                isOpen={isPending}
                message="Updating Permissions..."
            />
        </Modal>
    );
};

const getPermissionDescription = (key: string): string => {
    switch (key) {
        case 'adminAccess': {
            return 'Full super-admin access bypassing checks';
        }
        case 'viewUsers': {
            return 'Can list and search all users';
        }
        case 'manageUsers': {
            return 'Can edit profiles and delete users';
        }
        case 'manageBadges': {
            return 'Allows creating, editing, and deleting platform badges';
        }
        case 'banUsers': {
            return 'Can ban users from the platform';
        }
        case 'viewBans': {
            return 'Allows viewing active and historical platform bans';
        }
        case 'warnUsers': {
            return 'Allows issuing formal warnings to users';
        }
        case 'viewLogs': {
            return 'Allows viewing granular administrative audit logs';
        }
        case 'viewReports': {
            return 'Allows reviewing submitted user reports and internal notes';
        }
        case 'manageServer': {
            return 'Allows management and oversight of all user-created servers';
        }
        case 'manageInvites': {
            return 'Allows managing and revoking invite codes';
        }
        case 'manageBots': {
            return 'Allows reviewing and granting bot verification badges';
        }
        default: {
            return 'Grants access to this feature';
        }
    }
};

export const AdminIAM = ({
    onViewUser,
}: {
    onViewUser: (userId: string) => void;
}): ReactNode => {
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page, setPage] = useState(0);
    const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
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

    const { data: users, isLoading } = useAdminUsers(
        debouncedSearch,
        page,
        LIMIT,
    );

    return (
        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-4 duration-700">
            {/* Header */}
            <div className="flex flex-col gap-1">
                <Heading
                    className="flex items-center gap-3"
                    level={2}
                    variant="admin-page"
                >
                    <ShieldCheck className="text-primary" />
                    Identity & Access
                </Heading>
                <Text as="p" variant="muted">
                    Manage user roles, permissions, and administrative access.
                </Text>
            </div>

            {/* Toolbar */}
            <div className="glass flex items-center gap-4 rounded-lg border border-border-subtle bg-bg-subtle p-3">
                <div className="relative flex-1">
                    <Input
                        icon={<Search size={16} />}
                        placeholder="Search users by username or ID..."
                        size="admin"
                        type="text"
                        value={searchTerm}
                        variant="admin"
                        onChange={(e): void => {
                            setSearchTerm(e.target.value);
                        }}
                    />
                </div>
            </div>

            {/* Users List */}
            <Table>
                <TableHeader>
                    <TableRow className="border-b border-border-subtle bg-bg-secondary/50">
                        <TableHead>User</TableHead>
                        <TableHead>Access Level</TableHead>
                        <TableHead>Joined</TableHead>
                        <TableHead align="right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell align="center" colSpan={4}>
                                <div className="py-12">
                                    <LoadingSpinner size="lg" />
                                </div>
                            </TableCell>
                        </TableRow>
                    ) : users && users.length > 0 ? (
                        users.map((user) => (
                            <TableRow key={user.id}>
                                <TableCell className="min-w-0">
                                    <div className="flex min-w-0 items-center gap-3 overflow-hidden">
                                        <UserProfilePicture
                                            size="sm"
                                            src={user.profilePicture}
                                            username={user.username}
                                        />
                                        <div className="flex max-w-[150px] min-w-0 flex-col truncate md:max-w-[250px]">
                                            <Text
                                                className="truncate"
                                                variant="default"
                                                weight="bold"
                                            >
                                                {user.username}
                                            </Text>
                                        </div>
                                        {user.permissions.adminAccess ? (
                                            <ShieldAlert
                                                className="ml-1 shrink-0 text-danger"
                                                size={14}
                                            />
                                        ) : null}
                                        {user.muteActive ? (
                                            <Text
                                                className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-caution/10 px-2 py-0.5 text-[10px]"
                                                title={
                                                    user.muteReason
                                                        ? `Muted: ${user.muteReason}`
                                                        : 'Muted'
                                                }
                                                transform="uppercase"
                                                variant="caution"
                                                weight="bold"
                                            >
                                                <VolumeX size={12} />
                                                Muted
                                            </Text>
                                        ) : null}
                                    </div>
                                </TableCell>

                                <TableCell>
                                    <div
                                        className={cn(
                                            'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wider uppercase',
                                            user.permissions.adminAccess
                                                ? 'bg-danger/10 text-danger'
                                                : Object.values(
                                                        user.permissions,
                                                    ).some(Boolean)
                                                  ? 'bg-caution/10 text-caution'
                                                  : 'bg-bg-secondary text-muted-foreground',
                                        )}
                                    >
                                        {user.permissions.adminAccess
                                            ? 'Super Admin'
                                            : Object.values(
                                                    user.permissions,
                                                ).some(Boolean)
                                              ? 'Staff'
                                              : 'User'}
                                    </div>
                                </TableCell>

                                <TableCell muted>
                                    {new Date(
                                        user.createdAt,
                                    ).toLocaleDateString(APP_LOCALE)}
                                </TableCell>

                                <TableCell align="right">
                                    <div className="flex justify-end gap-1">
                                        <Button
                                            size="sm"
                                            title="View Full Details"
                                            variant="ghost"
                                            onClick={(): void => {
                                                onViewUser(user.id);
                                            }}
                                        >
                                            <Eye size={16} />
                                        </Button>
                                        <Button
                                            size="sm"
                                            title="Edit Permissions"
                                            variant="ghost"
                                            onClick={(): void => {
                                                setEditingUser(user);
                                            }}
                                        >
                                            <Edit2 size={16} />
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell align="center" colSpan={4}>
                                <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
                                    <UserIcon
                                        className="mb-4 opacity-20"
                                        size={48}
                                    />
                                    <Text as="p" weight="medium">
                                        No users found
                                    </Text>
                                    <Text
                                        as="p"
                                        className="opacity-60"
                                        size="sm"
                                    >
                                        Try searching for a different username
                                    </Text>
                                </div>
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>

            {/* Pagination Controls */}
            {!isLoading && users && (users.length > 0 || page > 0) ? (
                <div className="glass flex items-center justify-between rounded-xl border border-border-subtle bg-bg-subtle px-4 py-2">
                    <Button
                        disabled={page === 0}
                        variant="ghost"
                        onClick={(): void => {
                            setPage((p): number => Math.max(0, p - 1));
                        }}
                    >
                        <ChevronLeft size={16} />
                        Previous
                    </Button>
                    <Text size="sm" variant="muted" weight="medium">
                        Page {page + 1}
                    </Text>
                    <Button
                        disabled={users.length < LIMIT}
                        variant="ghost"
                        onClick={(): void => {
                            setPage((p): number => p + 1);
                        }}
                    >
                        Next
                        <ChevronRight size={16} />
                    </Button>
                </div>
            ) : null}

            {/* Permission Editor Modal */}
            {editingUser ? (
                <PermissionEditor
                    key={editingUser.id}
                    user={editingUser}
                    onClose={(): void => {
                        setEditingUser(null);
                    }}
                />
            ) : null}
        </div>
    );
};
