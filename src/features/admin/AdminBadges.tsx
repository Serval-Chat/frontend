import type { ReactNode } from 'react';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';

import {
    Check,
    Edit2,
    ImageUp,
    Plus,
    Search,
    Trash2,
    UserPlus,
} from 'lucide-react';

import type { Badge, User } from '@/api/users/users.types';
import { ADMIN_CONSTANTS } from '@/constants/admin';
import {
    useAdminBadges,
    useAssignBadgeToUser,
    useCreateAdminBadge,
    useDeleteAdminBadge,
    useSetAdminBadgeIcon,
    useUpdateAdminBadge,
} from '@/features/admin/hooks/useAdminBadges';
import { useAdminUsers } from '@/features/admin/hooks/useAdminUsers';
import { ImageCropModal } from '@/features/settings/ImageCropModal';
import { StyledUserName } from '@/features/users/StyledUserName';
import { UserBadge } from '@/features/users/UserBadge';
import { UserProfilePicture } from '@/features/users/UserProfilePicture';
import { Box } from '@/ui/primitives/Box';
import { Button } from '@/ui/primitives/Button';
import { DropdownWithSearch } from '@/ui/primitives/DropdownWithSearch';
import { FileInput } from '@/ui/primitives/FileInput';
import { Heading } from '@/ui/primitives/Heading';
import { Input } from '@/ui/primitives/Input';
import { LoadingSpinner } from '@/ui/primitives/LoadingSpinner';
import { Modal } from '@/ui/primitives/Modal';
import { Stack } from '@/ui/primitives/Stack';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/ui/primitives/Table';
import { Text } from '@/ui/primitives/Text';
import { TextArea } from '@/ui/primitives/TextArea';
import { useToast } from '@/ui/primitives/Toast';
import { ICON_MAP } from '@/ui/utils/iconMap';
import { mergeReducer } from '@/utils/mergeReducer';

const BADGE_ICON_MAX_BYTES = 1024 * 1024;
const BADGE_ICON_ACCEPT = 'image/png,image/jpeg,image/gif,image/webp';

const AssignBadgeModal = ({
    badge,
    onClose,
}: {
    badge: Badge;
    onClose: () => void;
}): ReactNode => {
    const { showToast } = useToast();
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    useEffect((): (() => void) => {
        const timer = setTimeout((): void => {
            setDebouncedSearch(searchTerm);
        }, ADMIN_CONSTANTS.SEARCH_DEBOUNCE_MS);
        return (): void => {
            clearTimeout(timer);
        };
    }, [searchTerm]);

    const { data: users, isLoading } = useAdminUsers(debouncedSearch, 0, 10);
    const { mutate: assignBadge, isPending } = useAssignBadgeToUser();

    const handleAssign = (userId: string): void => {
        assignBadge(
            { userId, badgeId: badge.id },
            {
                onSuccess: (): void => {
                    showToast('Badge assigned successfully', 'success');
                },
                onError: (e): void => {
                    showToast(
                        e.message === '' ? 'Failed to assign badge' : e.message,
                        'error',
                    );
                },
            },
        );
    };

    return (
        <Modal isOpen title={`Assign Badge: ${badge.name}`} onClose={onClose}>
            <Stack gap="lg">
                <Box className="glass flex items-center gap-4 rounded-2xl border border-border-subtle bg-bg-subtle p-5">
                    <UserBadge badge={badge} />
                    <Stack gap="xs">
                        <Text as="span" size="lg" weight="black">
                            {badge.name}
                        </Text>
                        <Text
                            as="span"
                            className="font-mono text-[10px] uppercase opacity-50"
                        >
                            {badge.id}
                        </Text>
                    </Stack>
                </Box>

                <Box className="relative">
                    <Input
                        icon={<Search size={18} />}
                        placeholder="Search for a user..."
                        size="admin"
                        value={searchTerm}
                        variant="admin"
                        onChange={(e): void => {
                            setSearchTerm(e.target.value);
                        }}
                    />
                </Box>

                <Box className="custom-scrollbar max-h-[400px] min-h-[160px] overflow-y-auto pr-1">
                    <Stack gap="sm">
                        {isLoading ? (
                            <Box className="flex h-40 flex-col items-center justify-center gap-3 text-muted-foreground">
                                <LoadingSpinner />
                                <Text size="xs">Scanning user database...</Text>
                            </Box>
                        ) : users && users.length > 0 ? (
                            users.map((user) => (
                                <Box
                                    className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-secondary/20 p-4 transition hover:bg-bg-secondary/40"
                                    key={user.id}
                                >
                                    <Box className="flex items-center gap-4 overflow-hidden">
                                        <UserProfilePicture
                                            size="sm"
                                            src={user.profilePicture}
                                            username={user.username}
                                        />
                                        <Stack
                                            className="overflow-hidden"
                                            gap="none"
                                        >
                                            <StyledUserName
                                                className="text-sm font-bold"
                                                user={
                                                    {
                                                        ...user,
                                                        profilePicture:
                                                            user.profilePicture ??
                                                            undefined,
                                                    } as unknown as User
                                                }
                                            >
                                                {user.username}
                                            </StyledUserName>
                                        </Stack>
                                    </Box>
                                    <Button
                                        disabled={
                                            isPending ||
                                            user.badges.includes(badge.id)
                                        }
                                        size="sm"
                                        variant={
                                            user.badges.includes(badge.id)
                                                ? 'ghost'
                                                : 'primary'
                                        }
                                        onClick={(): void => {
                                            handleAssign(user.id);
                                        }}
                                    >
                                        {user.badges.includes(badge.id) ? (
                                            <>
                                                <Check size={14} /> Assigned
                                            </>
                                        ) : (
                                            <>
                                                <UserPlus size={14} /> Assign
                                            </>
                                        )}
                                    </Button>
                                </Box>
                            ))
                        ) : (
                            <Box className="flex h-40 flex-col items-center justify-center gap-2 text-muted-foreground">
                                <Text size="xs">
                                    {searchTerm === ''
                                        ? 'Awaiting search query...'
                                        : 'No matching users identified'}
                                </Text>
                            </Box>
                        )}
                    </Stack>
                </Box>

                <Box className="flex justify-end border-t border-border-subtle pt-4">
                    <Button variant="ghost" onClick={onClose}>
                        Return
                    </Button>
                </Box>
            </Stack>
        </Modal>
    );
};

const BadgeEditor = ({
    badge,
    onClose,
}: {
    badge: Badge | null;
    onClose: () => void;
}): ReactNode => {
    const isEdit = !!badge;
    const { showToast } = useToast();

    interface BadgeDraft {
        id: string;
        name: string;
        description: string;
        icon: string;
    }
    const [draft, patchDraft] = useReducer(mergeReducer<BadgeDraft>, {
        id: badge?.id ?? '',
        name: badge?.name ?? '',
        description: badge?.description ?? '',
        icon: badge?.icon ?? 'shield',
    });
    const { id, name, description, icon } = draft;
    const setId = (v: string): void => {
        patchDraft({ id: v });
    };
    const setName = (v: string): void => {
        patchDraft({ name: v });
    };
    const setDescription = (v: string): void => {
        patchDraft({ description: v });
    };
    const setIcon = (v: string): void => {
        patchDraft({ icon: v });
    };

    const { mutate: createBadge, isPending: isCreating } =
        useCreateAdminBadge();
    const { mutate: updateBadge, isPending: isUpdating } =
        useUpdateAdminBadge();
    const { mutate: setBadgeIcon, isPending: isSettingIcon } =
        useSetAdminBadgeIcon();

    const isPending = isCreating || isUpdating || isSettingIcon;

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [iconFile, setIconFile] = useState<File | null>(null);
    const [fileToCrop, setFileToCrop] = useState<File | null>(null);
    const [removeImage, setRemoveImage] = useState(false);
    const iconFileUrl = useMemo(
        () => (iconFile ? URL.createObjectURL(iconFile) : undefined),
        [iconFile],
    );
    useEffect(
        (): (() => void) => (): void => {
            if (iconFileUrl) URL.revokeObjectURL(iconFileUrl);
        },
        [iconFileUrl],
    );
    const hasImage =
        iconFile !== null || (Boolean(badge?.iconImage) && !removeImage);

    const handleCroppedIcon = (file: File): void => {
        if (file.size > BADGE_ICON_MAX_BYTES) {
            showToast('Image is too large. Max 1MB.', 'error');
            return;
        }
        setIconFile(file);
        setRemoveImage(false);
    };

    const finishSave = (badgeId: string, message: string): void => {
        if (!iconFile && !(removeImage && badge?.iconImage)) {
            showToast(message, 'success');
            onClose();
            return;
        }
        setBadgeIcon(
            { badgeId, file: iconFile },
            {
                onSuccess: (): void => {
                    showToast(message, 'success');
                    onClose();
                },
                // The badge itself is already saved; staying open would make
                // the next Save re-create it and fail with 409.
                onError: (e): void => {
                    showToast(
                        `${message}, but the image update failed${e.message === '' ? '' : `: ${e.message}`}`,
                        'error',
                    );
                    onClose();
                },
            },
        );
    };

    const iconOptions = useMemo(
        () =>
            Object.keys(ICON_MAP)
                .toSorted()
                .map((key) => {
                    const IconComponent = ICON_MAP[key]!;
                    return {
                        id: key,
                        label: key,
                        icon: (
                            <IconComponent
                                className="text-muted-foreground"
                                size={16}
                            />
                        ),
                    };
                }),
        [],
    );

    const selectedIcon =
        icon !== '' && ICON_MAP[icon] !== undefined ? icon : null;

    const previewBadge: Badge = useMemo(
        () => ({
            id: id === '' ? 'id' : id,
            name: name === '' ? 'Name' : name,
            description,
            icon: icon === '' ? 'shield' : icon,
            iconImage: removeImage ? undefined : badge?.iconImage,
            color: badge?.color ?? '#3b82f6',
            createdAt: badge?.createdAt ?? new Date().toISOString(),
        }),
        [
            badge?.color,
            badge?.createdAt,
            badge?.iconImage,
            description,
            icon,
            id,
            name,
            removeImage,
        ],
    );

    const handleSave = (): void => {
        if (
            name.trim() === '' ||
            description.trim() === '' ||
            icon.trim() === ''
        ) {
            showToast('name, description, and icon are required', 'error');
            return;
        }

        if (!isEdit && id.trim() === '') {
            showToast('id is required', 'error');
            return;
        }

        if (isEdit) {
            updateBadge(
                {
                    badgeId: badge.id,
                    patch: {
                        name,
                        description,
                        icon,
                    },
                },
                {
                    onSuccess: (): void => {
                        finishSave(badge.id, 'Badge updated');
                    },
                    onError: (e): void => {
                        showToast(
                            e.message === ''
                                ? 'Failed to update badge'
                                : e.message,
                            'error',
                        );
                    },
                },
            );
            return;
        }

        createBadge(
            {
                id,
                name,
                description,
                icon,
            },
            {
                onSuccess: (created): void => {
                    finishSave(created.id, 'Badge created');
                },
                onError: (e): void => {
                    showToast(e.message || 'Failed to create badge', 'error');
                },
            },
        );
    };

    return (
        <>
            <Modal
                isOpen
                title={isEdit ? `Edit Badge: ${badge.id}` : 'Create Badge'}
                onClose={onClose}
            >
                <div className="space-y-5">
                    <div className="glass flex items-center justify-between gap-4 rounded-xl border border-border-subtle bg-bg-subtle p-4">
                        <div className="space-y-1">
                            <Text as="p" weight="bold">
                                Preview
                            </Text>
                            <UserBadge
                                badge={previewBadge}
                                iconSrc={iconFileUrl}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                            <Text
                                as="label"
                                className="block text-xs font-bold tracking-wider text-muted-foreground uppercase"
                            >
                                ID
                            </Text>
                            <Input
                                disabled={isEdit}
                                placeholder="bug_hunter"
                                size="admin"
                                value={id}
                                variant="admin"
                                onChange={(e): void => {
                                    setId(e.target.value);
                                }}
                            />
                        </div>

                        <div className="space-y-2">
                            <Text
                                as="label"
                                className="block text-xs font-bold tracking-wider text-muted-foreground uppercase"
                            >
                                Name
                            </Text>
                            <Input
                                placeholder="Bug Hunter"
                                size="admin"
                                value={name}
                                variant="admin"
                                onChange={(e): void => {
                                    setName(e.target.value);
                                }}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Text
                            as="label"
                            className="block text-xs font-bold tracking-wider text-muted-foreground uppercase"
                        >
                            Icon
                        </Text>
                        <DropdownWithSearch
                            options={iconOptions}
                            placeholder="Select icon"
                            searchPlaceholder="Search icons..."
                            value={selectedIcon}
                            onChange={(value): void => {
                                setIcon(value ?? '');
                            }}
                        />
                        <Box className="flex items-center gap-2">
                            <Button
                                size="sm"
                                variant="normal"
                                onClick={(): void => {
                                    fileInputRef.current?.click();
                                }}
                            >
                                <ImageUp size={14} />
                                {hasImage ? 'Replace image' : 'Upload image'}
                            </Button>
                            {hasImage ? (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={(): void => {
                                        setIconFile(null);
                                        setRemoveImage(true);
                                    }}
                                >
                                    Remove
                                </Button>
                            ) : null}
                            <FileInput
                                accept={BADGE_ICON_ACCEPT}
                                ref={fileInputRef}
                                onChange={(e): void => {
                                    const file = e.target.files?.[0];
                                    if (file) setFileToCrop(file);
                                    e.target.value = '';
                                }}
                            />
                        </Box>
                        <Text as="p" size="xs" variant="muted">
                            PNG, JPEG, GIF or WebP up to 1MB. Replaces the icon
                            above; stored as a 128×128 WebP.
                        </Text>
                    </div>

                    <div className="space-y-2">
                        <Text
                            as="label"
                            className="block text-xs font-bold tracking-wider text-muted-foreground uppercase"
                        >
                            Description
                        </Text>
                        <TextArea
                            placeholder="Shown on hover"
                            value={description}
                            onChange={(e): void => {
                                setDescription(e.target.value);
                            }}
                        />
                    </div>

                    <div className="flex justify-end gap-3 border-t border-border-subtle pt-4">
                        <Button variant="ghost" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            disabled={isPending}
                            loading={isPending}
                            variant="primary"
                            onClick={handleSave}
                        >
                            Save
                        </Button>
                    </div>
                </div>
            </Modal>
            <ImageCropModal
                imageFile={fileToCrop}
                isOpen={fileToCrop !== null}
                type="badge-icon"
                onClose={(): void => {
                    setFileToCrop(null);
                }}
                onConfirm={handleCroppedIcon}
            />
        </>
    );
};

const BADGES_PER_ROW = 3;
const COLUMNS_PER_BADGE = 3;
const ICON_COLUMN = 'w-px whitespace-nowrap bg-primary-muted/40';
const DETAILS_COLUMN = 'bg-success-muted/25';
const ACTIONS_COLUMN = 'w-px whitespace-nowrap bg-caution-muted/40';

const BadgeHeadCells = (): ReactNode => (
    <>
        <TableHead align="center" className={ICON_COLUMN}>
            Badge
        </TableHead>
        <TableHead className={DETAILS_COLUMN}>Name · Description</TableHead>
        <TableHead align="center" className={ACTIONS_COLUMN}>
            Actions
        </TableHead>
    </>
);

const BadgeCells = ({
    badge,
    isDeleting,
    onAssign,
    onEdit,
    onDelete,
}: {
    badge: Badge;
    isDeleting: boolean;
    onAssign: (badge: Badge) => void;
    onEdit: () => void;
    onDelete: (badge: Badge) => void;
}): ReactNode => (
    <>
        <TableCell align="center" className={ICON_COLUMN}>
            <UserBadge badge={badge} className="inline-flex" />
        </TableCell>
        <TableCell className={DETAILS_COLUMN}>
            <Text className="wrap-break-word" variant="muted">
                <Text as="span" weight="bold">
                    {badge.name}
                </Text>
                {badge.description ? (
                    <>
                        <Text
                            aria-hidden
                            as="span"
                            className="mx-1.5"
                            variant="muted"
                        >
                            ·
                        </Text>
                        {badge.description}
                    </>
                ) : null}
            </Text>
        </TableCell>
        <TableCell align="center" className={ACTIONS_COLUMN}>
            <div className="flex justify-center gap-1">
                <Button
                    size="sm"
                    title="Assign badge to user"
                    variant="ghost"
                    onClick={(): void => {
                        onAssign(badge);
                    }}
                >
                    <UserPlus size={16} />
                </Button>
                <Button
                    size="sm"
                    title="Edit badge"
                    variant="ghost"
                    onClick={onEdit}
                >
                    <Edit2 size={16} />
                </Button>
                <Button
                    disabled={isDeleting}
                    size="sm"
                    title="Delete badge"
                    variant="ghost"
                    onClick={(): void => {
                        onDelete(badge);
                    }}
                >
                    <Trash2 size={16} />
                </Button>
            </div>
        </TableCell>
    </>
);

export const AdminBadges = (): ReactNode => {
    const { data: badges, isLoading, error } = useAdminBadges();
    const { mutate: deleteBadge, isPending: isDeleting } =
        useDeleteAdminBadge();
    const { showToast } = useToast();

    const [editorOpen, setEditorOpen] = useState(false);
    const [editingBadge, setEditingBadge] = useState<Badge | null>(null);
    const [assigningBadge, setAssigningBadge] = useState<Badge | null>(null);

    const badgeRows = useMemo((): Badge[][] => {
        const rows: Badge[][] = [];
        for (let i = 0; i < (badges?.length ?? 0); i += BADGES_PER_ROW) {
            rows.push((badges ?? []).slice(i, i + BADGES_PER_ROW));
        }
        return rows;
    }, [badges]);

    const handleDelete = (badge: Badge): void => {
        if (!globalThis.confirm(`Delete badge ${badge.id}?`)) return;
        deleteBadge(
            { badgeId: badge.id },
            {
                onSuccess: (): void => {
                    showToast('Badge deleted', 'success');
                },
                onError: (e): void => {
                    showToast(e.message || 'Failed to delete badge', 'error');
                },
            },
        );
    };

    return (
        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 duration-700">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <Heading level={2} variant="admin-page">
                        Badges
                    </Heading>
                    <Text as="p" variant="muted">
                        Create, edit, and delete platform badges.
                    </Text>
                </div>
                <Button
                    variant="primary"
                    onClick={(): void => {
                        setEditingBadge(null);
                        setEditorOpen(true);
                    }}
                >
                    <Plus size={16} /> New badge
                </Button>
            </div>

            <Table>
                <TableHeader>
                    <TableRow className="border-b border-border-subtle bg-bg-secondary/50">
                        {Array.from({ length: BADGES_PER_ROW }, (_, i) => (
                            <BadgeHeadCells key={i} />
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell
                                align="center"
                                colSpan={COLUMNS_PER_BADGE * BADGES_PER_ROW}
                            >
                                <div className="py-10 text-muted-foreground">
                                    Loading badges...
                                </div>
                            </TableCell>
                        </TableRow>
                    ) : error ? (
                        <TableRow>
                            <TableCell
                                align="center"
                                colSpan={COLUMNS_PER_BADGE * BADGES_PER_ROW}
                            >
                                <div className="py-10 text-danger">
                                    {error.message}
                                </div>
                            </TableCell>
                        </TableRow>
                    ) : badgeRows.length > 0 ? (
                        badgeRows.map((row) => (
                            <TableRow key={row.map((b) => b.id).join(':')}>
                                {row.map((badgeItem) => (
                                    <BadgeCells
                                        badge={badgeItem}
                                        isDeleting={isDeleting}
                                        key={badgeItem.id}
                                        onAssign={setAssigningBadge}
                                        onDelete={handleDelete}
                                        onEdit={(): void => {
                                            setEditingBadge(badgeItem);
                                            setEditorOpen(true);
                                        }}
                                    />
                                ))}
                                {row.length < BADGES_PER_ROW ? (
                                    <TableCell
                                        colSpan={
                                            COLUMNS_PER_BADGE *
                                            (BADGES_PER_ROW - row.length)
                                        }
                                    >
                                        {null}
                                    </TableCell>
                                ) : null}
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell
                                align="center"
                                colSpan={COLUMNS_PER_BADGE * BADGES_PER_ROW}
                            >
                                <div className="py-12 text-muted-foreground">
                                    No badges yet.
                                </div>
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>

            {editorOpen ? (
                <BadgeEditor
                    badge={editingBadge}
                    onClose={(): void => {
                        setEditorOpen(false);
                    }}
                />
            ) : null}

            {assigningBadge ? (
                <AssignBadgeModal
                    badge={assigningBadge}
                    onClose={(): void => {
                        setAssigningBadge(null);
                    }}
                />
            ) : null}
        </div>
    );
};
