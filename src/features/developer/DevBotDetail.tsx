import React, { useMemo, useReducer, useRef, useState } from 'react';

import {
    ArrowLeft,
    BadgeCheck,
    CheckCircle,
    RefreshCw,
    Trash2,
} from 'lucide-react';

import type { User } from '@/api/users/users.types';
import {
    useBot,
    useBotServers,
    useDeleteBot,
    useRequestBotVerification,
    useResetBotToken,
    useUpdateBot,
    useUpdateBotPermissions,
    useUploadBotBanner,
    useUploadBotPicture,
} from '@/features/developer/hooks/useBots';
import { ImageCropModal } from '@/features/settings/ImageCropModal';
import { UserProfileCard } from '@/features/users/profile/UserProfileCard';
import type { BotPermissionKey, BotPermissions } from '@/types/bot';
import { Button } from '@/ui/primitives/Button';
import { Checkbox } from '@/ui/primitives/Checkbox';
import { CopyInput } from '@/ui/primitives/CopyInput';
import { FileInput } from '@/ui/primitives/FileInput';
import { Input } from '@/ui/primitives/Input';
import { Modal } from '@/ui/primitives/Modal';
import { Pressable } from '@/ui/primitives/Pressable';
import { Text } from '@/ui/primitives/Text';
import { TextArea } from '@/ui/primitives/TextArea';
import { colors } from '@/ui/theme';
import {
    BOT_PERMISSION_GROUPS,
    BOT_PERMISSION_LABELS,
    permissionsToBitmask,
} from '@/utils/botPermissions';
import { mergeReducer } from '@/utils/mergeReducer';

interface DevBotDetailProps {
    clientId: string;
    onBack: () => void;
}

const PermissionRow = ({
    label,
    value,
    onChange,
}: {
    label: string;
    value: boolean;
    onChange: (v: boolean) => void;
}): React.ReactNode => (
    <Text
        as="label"
        className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-bg-subtle"
    >
        <Checkbox
            checked={value}
            className="h-4 w-4 accent-primary"
            onChange={(e): void => {
                onChange(e.target.checked);
            }}
        />
        <Text size="sm" variant="default">
            {label}
        </Text>
    </Text>
);

const Section = ({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}): React.ReactNode => (
    <div className="glass rounded-xl border border-border-subtle bg-bg-secondary p-5">
        <Text as="p" className="mb-4" variant="default" weight="semibold">
            {title}
        </Text>
        {children}
    </div>
);

const BotAboutSection = ({
    name,
    description,
    bannerColor,
    serversCount,
    hasChanges,
    isSaving,
    onNameChange,
    onDescriptionChange,
    onBannerColorChange,
    onSave,
}: {
    name: string;
    description: string;
    bannerColor: string;
    serversCount?: number;
    hasChanges: boolean;
    isSaving: boolean;
    onNameChange: (v: string) => void;
    onDescriptionChange: (v: string) => void;
    onBannerColorChange: (v: string) => void;
    onSave: () => void;
}) => (
    <Section title="About Bot">
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
                <Text
                    as="label"
                    className="text-sm font-medium text-foreground"
                    htmlFor="bot-name"
                >
                    Name
                </Text>
                <Input
                    id="bot-name"
                    maxLength={32}
                    value={name}
                    onChange={(e): void => {
                        onNameChange(e.target.value);
                    }}
                />
            </div>

            <div className="flex flex-col gap-1">
                <Text
                    as="label"
                    className="text-sm font-medium text-foreground"
                    htmlFor="bot-desc"
                >
                    Description
                </Text>
                <TextArea
                    autoResize
                    className="min-h-25"
                    id="bot-desc"
                    maxLength={500}
                    value={description}
                    onChange={(e): void => {
                        onDescriptionChange(e.target.value);
                    }}
                />
            </div>

            <div className="flex flex-col gap-1">
                <Text
                    as="label"
                    className="text-sm font-medium text-foreground"
                    htmlFor="bot-banner-color"
                >
                    Banner Color (Hex)
                </Text>
                <div className="flex items-center gap-2">
                    <Input
                        className="w-32"
                        id="bot-banner-color"
                        placeholder="#5865F2"
                        value={bannerColor}
                        onChange={(e): void => {
                            onBannerColorChange(e.target.value);
                        }}
                    />
                    {bannerColor ? (
                        <div
                            className="h-8 w-8 rounded-md border border-border-subtle"
                            style={{ backgroundColor: bannerColor }}
                        />
                    ) : null}
                </div>
            </div>

            <div className="flex items-center justify-between">
                {serversCount === undefined ? null : (
                    <div className="flex items-center gap-2">
                        <Text as="p" size="sm" variant="muted">
                            Servers:
                        </Text>
                        <Text className="font-bold text-foreground" size="sm">
                            {serversCount}
                        </Text>
                    </div>
                )}
                {hasChanges ? (
                    <Button
                        className="self-end"
                        loading={isSaving}
                        variant="primary"
                        onClick={onSave}
                    >
                        Save Changes
                    </Button>
                ) : null}
            </div>
        </div>
    </Section>
);

const BotConfigSections = ({
    clientId,
    token,
    permissions,
    isResetting,
    onResetToken,
    onPermissionsChange,
}: {
    clientId: string;
    token: string | null;
    permissions: BotPermissions;
    isResetting: boolean;
    onResetToken: () => void;
    onPermissionsChange: (key: BotPermissionKey, value: boolean) => void;
}) => (
    <>
        <Section title="Credentials">
            <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                    <Text as="p" size="sm" variant="muted">
                        Client ID
                    </Text>
                    <CopyInput
                        readOnly
                        className="font-mono text-sm"
                        copyLabel="Copy"
                        value={clientId}
                    />
                </div>
                {token ? (
                    <div className="flex flex-col gap-1">
                        <Text as="p" size="sm" variant="muted">
                            Bot Token - copy now, it won&apos;t be shown again
                        </Text>
                        <CopyInput
                            readOnly
                            className="font-mono text-sm"
                            copyLabel="Copy"
                            style={{
                                backgroundColor: colors.cautionMuted,
                                color: colors.cautionMutedText,
                            }}
                            value={token}
                        />
                        <div className="flex items-center gap-2 rounded-md bg-success/10 px-3 py-2 text-sm text-success">
                            <CheckCircle size={14} />
                            Previous token invalidated. Any active sessions have
                            been revoked.
                        </div>
                    </div>
                ) : null}
                <div className="flex flex-wrap gap-2">
                    <Button
                        icon={RefreshCw}
                        loading={isResetting}
                        variant="normal"
                        onClick={onResetToken}
                    >
                        Reset Bot Token
                    </Button>
                </div>
            </div>
        </Section>

        <Section title="OAuth2">
            <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                    <Text as="p" size="sm" variant="muted">
                        Invite Link
                    </Text>
                    <CopyInput
                        readOnly
                        className="font-mono text-sm"
                        value={`${globalThis.location.origin}/authorize?client_id=${clientId}${permissions ? `&permissions=${permissionsToBitmask(permissions)}` : ''}`}
                        onClick={(e): void => {
                            (e.target as HTMLInputElement).select();
                        }}
                    />
                </div>
            </div>
        </Section>

        <Section title="Permissions">
            <div className="flex flex-col gap-5">
                {BOT_PERMISSION_GROUPS.map((group) => (
                    <div className="flex flex-col gap-2" key={group.title}>
                        <Text
                            as="p"
                            size="xs"
                            tracking="wider"
                            transform="uppercase"
                            variant="muted"
                            weight="semibold"
                        >
                            {group.title}
                        </Text>
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                            {group.keys.map((key: BotPermissionKey) => (
                                <PermissionRow
                                    key={key}
                                    label={BOT_PERMISSION_LABELS[key]}
                                    value={permissions[key] ?? false}
                                    onChange={(v): void => {
                                        onPermissionsChange(key, v);
                                    }}
                                />
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </Section>
    </>
);

const BotVerificationSection = ({
    verified,
    verificationRequested,
    isRequesting,
    onRequest,
}: {
    verified: boolean;
    verificationRequested: boolean;
    isRequesting: boolean;
    onRequest: () => void;
}): React.ReactNode => (
    <Section title="Verification">
        <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
                <Text as="p" weight="bold">
                    Verified Bot Badge
                </Text>
                <Text as="p" size="xs" variant="muted">
                    Verified bots get a badge to tell everyone this bot is
                    trustworthy and reviewed by staff.
                </Text>
            </div>
            {verified ? (
                <Text
                    className="flex items-center gap-1.5 px-4 font-semibold text-primary"
                    size="sm"
                >
                    <BadgeCheck size={16} /> Verified
                </Text>
            ) : verificationRequested ? (
                <Text className="px-4 font-semibold" size="sm" variant="muted">
                    Pending Review
                </Text>
            ) : (
                <Button
                    icon={BadgeCheck}
                    loading={isRequesting}
                    variant="primary"
                    onClick={onRequest}
                >
                    Apply for verified bot badge
                </Button>
            )}
        </div>
    </Section>
);

export const DevBotDetail = ({
    clientId,
    onBack,
}: DevBotDetailProps): React.ReactNode => {
    const { data: bot, isLoading } = useBot(clientId);
    const { data: servers } = useBotServers(clientId);

    const updateBot = useUpdateBot();
    const uploadPicture = useUploadBotPicture();
    const uploadBanner = useUploadBotBanner();
    const resetToken = useResetBotToken();
    const deleteBot = useDeleteBot();
    const requestVerification = useRequestBotVerification();

    const user = bot
        ? typeof bot.userId === 'object'
            ? bot.userId
            : bot.user
        : undefined;
    const profilePreviewUser = useMemo(
        (): Partial<User> | undefined =>
            user
                ? ({
                      ...user,
                      createdAt: user.createdAt
                          ? new Date(user.createdAt)
                          : undefined,
                  } as Partial<User>)
                : undefined,
        [user],
    );

    const avatarInputRef = useRef<HTMLInputElement>(null);
    const bannerInputRef = useRef<HTMLInputElement>(null);

    interface BotForm {
        name: string;
        description: string;
        permissions: BotPermissions | null;
        bannerColor: string;
        cropFile: File | null;
        cropType: 'avatar' | 'banner';
    }
    const [form, patchForm] = useReducer(mergeReducer<BotForm>, {
        name: '',
        description: '',
        permissions: null,
        bannerColor: '',
        cropFile: null,
        cropType: 'avatar',
    });
    const { name, description, permissions, bannerColor, cropFile, cropType } =
        form;
    const setName = (v: string): void => {
        patchForm({ name: v });
    };
    const setDescription = (v: string): void => {
        patchForm({ description: v });
    };
    const setPermissions = (
        v:
            | BotPermissions
            | null
            | ((prev: BotPermissions | null) => BotPermissions | null),
    ): void => {
        patchForm(
            typeof v === 'function'
                ? (s): Partial<BotForm> => ({ permissions: v(s.permissions) })
                : { permissions: v },
        );
    };
    const setBannerColor = (v: string): void => {
        patchForm({ bannerColor: v });
    };
    const setCropFile = (v: File | null): void => {
        patchForm({ cropFile: v });
    };
    const setCropType = (v: 'avatar' | 'banner'): void => {
        patchForm({ cropType: v });
    };

    const [token, setToken] = useState<string | null>(null);
    const [showDelete, setShowDelete] = useState(false);

    const botUserKey = bot && user ? `${bot.id}:${user.id}` : null;
    const [syncedBotUserKey, setSyncedBotUserKey] = useState(botUserKey);
    if (botUserKey !== syncedBotUserKey && bot && user) {
        setSyncedBotUserKey(botUserKey);
        setName(user.displayName ?? user.username ?? '');
        setDescription(user.bio ?? '');
        setPermissions(bot.botPermissions);
        setBannerColor(user.bannerColor ?? '');
    }

    const currentName = user?.displayName ?? user?.username ?? '';
    const hasNameChanged = name.trim() !== currentName.trim();
    const hasDescriptionChanged =
        description.trim() !== (user?.bio ?? '').trim();
    const hasBannerColorChanged =
        bannerColor.trim() !== (user?.bannerColor ?? '').trim();
    const hasPermissionsChanged =
        bot &&
        permissions &&
        JSON.stringify(permissions) !== JSON.stringify(bot.botPermissions);
    const hasChanges =
        hasNameChanged ||
        hasDescriptionChanged ||
        hasPermissionsChanged ||
        hasBannerColorChanged;

    const updatePermissions = useUpdateBotPermissions();

    const handleSaveProfile = (): void => {
        if (hasNameChanged || hasDescriptionChanged || hasBannerColorChanged) {
            updateBot.mutate({
                clientId,
                patch: {
                    ...(hasNameChanged ? { name: name.trim() } : {}),
                    ...(hasDescriptionChanged ? { description } : {}),
                    ...(hasBannerColorChanged ? { bannerColor } : {}),
                },
            });
        }
        if (hasPermissionsChanged && permissions) {
            updatePermissions.mutate({ clientId, permissions });
        }
    };

    const handleResetToken = (): void => {
        resetToken.mutate(
            { clientId },
            {
                onSuccess: (data): void => {
                    setToken(data.token);
                },
            },
        );
    };

    const handleDelete = (): void => {
        deleteBot.mutate(
            { clientId },
            {
                onSuccess: (): void => {
                    onBack();
                },
            },
        );
    };

    const handleCropConfirm = (file: File): void => {
        if (cropType === 'avatar') {
            uploadPicture.mutate({ clientId, file });
        } else {
            uploadBanner.mutate({ clientId, file });
        }
        setCropFile(null);
    };

    if (isLoading || !bot || !user || !permissions) {
        return (
            <div className="flex flex-col gap-4">
                {[1, 2, 3].map((id) => (
                    <div
                        className="h-36 animate-pulse rounded-xl bg-bg-secondary"
                        key={`skeleton-${id}`}
                    />
                ))}
            </div>
        );
    }

    return (
        <div className="flex items-start gap-12 pb-12">
            <div className="flex max-w-2xl flex-1 flex-col gap-5">
                <Pressable
                    className="flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                    onClick={onBack}
                >
                    <ArrowLeft size={14} />
                    Back to bots
                </Pressable>

                <BotAboutSection
                    bannerColor={bannerColor}
                    description={description}
                    hasChanges={!!hasChanges}
                    isSaving={
                        updateBot.isPending || updatePermissions.isPending
                    }
                    name={name}
                    serversCount={servers?.count}
                    onBannerColorChange={setBannerColor}
                    onDescriptionChange={setDescription}
                    onNameChange={setName}
                    onSave={handleSaveProfile}
                />

                <BotConfigSections
                    clientId={clientId}
                    isResetting={resetToken.isPending}
                    permissions={permissions}
                    token={token}
                    onPermissionsChange={(key, v): void => {
                        setPermissions((prev) => prev && { ...prev, [key]: v });
                    }}
                    onResetToken={handleResetToken}
                />

                <BotVerificationSection
                    isRequesting={requestVerification.isPending}
                    verificationRequested={bot.verificationRequested}
                    verified={bot.verified}
                    onRequest={(): void => {
                        requestVerification.mutate({ clientId });
                    }}
                />

                <Section title="Danger Zone">
                    <Button
                        icon={Trash2}
                        variant="danger"
                        onClick={(): void => {
                            setShowDelete(true);
                        }}
                    >
                        Delete Bot
                    </Button>
                </Section>
            </div>

            <div className="sticky top-6 hidden shrink-0 lg:block">
                <Text
                    as="p"
                    className="mb-4 text-xs font-semibold tracking-widest text-muted-foreground uppercase"
                >
                    Profile Preview
                </Text>
                <UserProfileCard
                    user={
                        {
                            ...profilePreviewUser,
                            bio: description,
                            bannerColor: bannerColor || undefined,
                        } as Partial<User>
                    }
                    onAvatarClick={(): void | undefined =>
                        avatarInputRef.current?.click()
                    }
                    onBannerClick={(): void | undefined =>
                        bannerInputRef.current?.click()
                    }
                />
                <FileInput
                    accept="image/*"
                    aria-label="Upload bot avatar"
                    ref={avatarInputRef}
                    onChange={(e): void => {
                        const file = e.target.files?.[0];
                        if (file) {
                            setCropType('avatar');
                            setCropFile(file);
                        }
                        e.target.value = '';
                    }}
                />
                <FileInput
                    accept="image/*"
                    aria-label="Upload bot banner"
                    ref={bannerInputRef}
                    onChange={(e): void => {
                        const file = e.target.files?.[0];
                        if (file) {
                            setCropType('banner');
                            setCropFile(file);
                        }
                        e.target.value = '';
                    }}
                />
            </div>

            <ImageCropModal
                imageFile={cropFile}
                isOpen={!!cropFile}
                type={cropType}
                onClose={(): void => {
                    setCropFile(null);
                }}
                onConfirm={handleCropConfirm}
            />

            {showDelete ? (
                <Modal
                    isOpen={showDelete}
                    title="Delete Bot"
                    onClose={(): void => {
                        setShowDelete(false);
                    }}
                >
                    <div className="flex flex-col gap-4 p-4">
                        <Text as="p" variant="muted">
                            Are you sure? This cannot be undone. The bot will be
                            removed from all servers.
                        </Text>
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="ghost"
                                onClick={(): void => {
                                    setShowDelete(false);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                loading={deleteBot.isPending}
                                variant="danger"
                                onClick={handleDelete}
                            >
                                Delete
                            </Button>
                        </div>
                    </div>
                </Modal>
            ) : null}
        </div>
    );
};
