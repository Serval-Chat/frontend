import { useState } from 'react';

import { KeyRound, Pencil, Trash2 } from 'lucide-react';

import type { PasskeyCredentialSummary } from '@/api/passkey/passkey.types';
import { usePasskeys } from '@/features/settings/hooks/usePasskeys';
import { Button } from '@/ui/primitives/Button';
import { Input } from '@/ui/primitives/Input';
import { Modal } from '@/ui/primitives/Modal';
import { Text } from '@/ui/primitives/Text';
import { Timestamp } from '@/ui/primitives/Timestamp';
import { canUsePasskeys } from '@/utils/webauthn';

import { SettingsRow } from './SettingsRow';

const toSeconds = (isoDate: string): number =>
    new Date(isoDate).getTime() / 1000;

const PLACEHOLDER_PASSKEY: PasskeyCredentialSummary = {
    id: 'placeholder',
    name: 'Placeholder Passkey',
    deviceType: 'singleDevice',
    createdAt: new Date(0).toISOString(),
    lastUsedAt: null,
};

interface PasskeyRename {
    value: string;
    onChange: (value: string) => void;
    onConfirm: () => void;
    onCancel: () => void;
}

interface PasskeyRowProps {
    passkey: PasskeyCredentialSummary;
    skeleton?: boolean;
    isMutating?: boolean;
    rename?: PasskeyRename;
    onStartRename?: () => void;
    onRemove?: () => void;
}

const PasskeyRow = ({
    passkey,
    skeleton,
    isMutating,
    rename,
    onStartRename,
    onRemove,
}: PasskeyRowProps): React.ReactNode => (
    <div className="glass flex items-center justify-between gap-3 rounded-md border border-border-subtle bg-background p-3">
        <div className="min-w-0">
            {rename ? (
                <div className="flex items-center gap-2">
                    <Input
                        size="sm"
                        value={rename.value}
                        onChange={(e): void => {
                            rename.onChange(e.target.value);
                        }}
                        onKeyDown={(e): void => {
                            if (e.key === 'Enter') rename.onConfirm();
                            if (e.key === 'Escape') rename.onCancel();
                        }}
                    />
                    <Button
                        disabled={!rename.value.trim()}
                        loading={isMutating}
                        size="sm"
                        variant="normal"
                        onClick={rename.onConfirm}
                    >
                        Save
                    </Button>
                </div>
            ) : (
                <>
                    <Text
                        className="truncate"
                        size="sm"
                        skeleton={skeleton}
                        weight="bold"
                    >
                        {passkey.name}
                    </Text>
                    <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                        <Text skeleton={skeleton}>
                            Added{' '}
                            <Timestamp
                                flag="R"
                                timestamp={toSeconds(passkey.createdAt)}
                            />
                        </Text>
                        <Text skeleton={skeleton}>
                            · last used{' '}
                            {passkey.lastUsedAt ? (
                                <Timestamp
                                    flag="R"
                                    timestamp={toSeconds(passkey.lastUsedAt)}
                                />
                            ) : (
                                'never'
                            )}
                        </Text>
                    </div>
                </>
            )}
        </div>
        {rename ? null : (
            <div className="flex items-center gap-1">
                <Button
                    icon={Pencil}
                    size="sm"
                    skeleton={skeleton}
                    variant="ghost"
                    onClick={onStartRename}
                >
                    Rename
                </Button>
                <Button
                    icon={Trash2}
                    loading={isMutating}
                    size="sm"
                    skeleton={skeleton}
                    variant="ghost"
                    onClick={onRemove}
                >
                    Remove
                </Button>
            </div>
        )}
    </div>
);

export const PasskeySettings = (): React.ReactNode => {
    const {
        passkeys,
        isLoading,
        isRegistering,
        mutatingId,
        registerPasskey,
        renamePasskey,
        removePasskey,
    } = usePasskeys();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newName, setNewName] = useState('');
    const [renamingId, setRenamingId] = useState<string | null>(null);
    const [renameValue, setRenameValue] = useState('');

    if (!canUsePasskeys()) return null;

    const closeAddModal = (): void => {
        setIsAddModalOpen(false);
        setNewName('');
    };

    const handleAdd = (): void => {
        void registerPasskey(newName.trim() || undefined).then(closeAddModal);
    };

    const startRename = (id: string, currentName: string): void => {
        setRenamingId(id);
        setRenameValue(currentName);
    };

    const confirmRename = (id: string): void => {
        void renamePasskey(id, renameValue.trim()).then((): void => {
            setRenamingId(null);
        });
    };

    return (
        <>
            <SettingsRow
                action={
                    <Button
                        size="sm"
                        variant="normal"
                        onClick={(): void => {
                            setIsAddModalOpen(true);
                        }}
                    >
                        Add Passkey
                    </Button>
                }
                description="Sign in with a fingerprint, face, or security key instead of a password."
                icon={KeyRound}
                skeleton={isLoading}
                status={{
                    active: passkeys.length > 0,
                    label:
                        passkeys.length === 0
                            ? 'None added'
                            : `${passkeys.length} ${passkeys.length === 1 ? 'passkey' : 'passkeys'}`,
                }}
                title="Passkeys"
            >
                {isLoading ? (
                    <div className="space-y-2">
                        <PasskeyRow skeleton passkey={PLACEHOLDER_PASSKEY} />
                    </div>
                ) : passkeys.length > 0 ? (
                    <div className="space-y-2">
                        {passkeys.map((passkey) => (
                            <PasskeyRow
                                isMutating={mutatingId === passkey.id}
                                key={passkey.id}
                                passkey={passkey}
                                rename={
                                    renamingId === passkey.id
                                        ? {
                                              value: renameValue,
                                              onChange: setRenameValue,
                                              onConfirm: (): void => {
                                                  confirmRename(passkey.id);
                                              },
                                              onCancel: (): void => {
                                                  setRenamingId(null);
                                              },
                                          }
                                        : undefined
                                }
                                onRemove={(): void => {
                                    void removePasskey(passkey.id);
                                }}
                                onStartRename={(): void => {
                                    startRename(passkey.id, passkey.name);
                                }}
                            />
                        ))}
                    </div>
                ) : null}
            </SettingsRow>
            <Modal
                isOpen={isAddModalOpen}
                title="Add a Passkey"
                onClose={closeAddModal}
            >
                <div className="space-y-4">
                    <Text size="sm" variant="muted">
                        Give it a nickname so you can recognize it later, then
                        follow your browser's prompt.
                    </Text>
                    <Input
                        placeholder="e.g. MacBook Touch ID"
                        value={newName}
                        onChange={(e): void => {
                            setNewName(e.target.value);
                        }}
                    />
                    <div className="flex justify-end">
                        <Button
                            loading={isRegistering}
                            variant="normal"
                            onClick={handleAdd}
                        >
                            Continue
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
};
