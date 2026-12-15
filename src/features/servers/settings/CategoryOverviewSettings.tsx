import { useRef, useState } from 'react';

import { ImagePlus, Trash2 } from 'lucide-react';

import {
    useCategories,
    useDeleteCategory,
    useSetCategoryBackground,
    useUpdateCategory,
} from '@/api/servers/servers.queries';
import type { Category } from '@/api/servers/servers.types';
import { Button } from '@/ui/primitives/Button';
import { FileInput } from '@/ui/primitives/FileInput';
import { Heading } from '@/ui/primitives/Heading';
import { Input } from '@/ui/primitives/Input';
import { Label } from '@/ui/primitives/Label';
import { Modal } from '@/ui/primitives/Modal';
import { ModalFooter } from '@/ui/primitives/ModalFooter';
import { SettingsFloatingBar } from '@/ui/primitives/SettingsFloatingBar';
import { Text } from '@/ui/primitives/Text';
import { resolveApiUrl } from '@/utils/apiUrl';

interface CategoryOverviewSettingsProps {
    category: Category;
    onDeleted?: () => void;
}

export const CategoryOverviewSettings = ({
    category,
    onDeleted,
}: CategoryOverviewSettingsProps) => {
    // Reset on every category.id change by the render-time guard further down.
    // react-doctor-disable-next-line react-doctor/no-derived-useState
    const [name, setName] = useState(category.name);
    // react-doctor-disable-next-line react-doctor/no-derived-useState
    const [originalName, setOriginalName] = useState(category.name);

    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

    const { mutate: updateCategory, isPending: isUpdating } = useUpdateCategory(
        category.serverId,
        category.id,
    );
    const { mutate: deleteCategory, isPending: isDeleting } = useDeleteCategory(
        category.serverId,
    );
    const { mutate: setBackground, isPending: isSavingBackground } =
        useSetCategoryBackground(category.serverId, category.id);
    const backgroundInputRef = useRef<HTMLInputElement>(null);
    const { data: categories } = useCategories(category.serverId);
    const liveCategory =
        categories?.find((c): boolean => c.id === category.id) ?? category;
    const backgroundUrl = resolveApiUrl(
        liveCategory.backgroundImage ?? undefined,
    );

    const [syncedCategoryId, setSyncedCategoryId] = useState(category.id);
    if (category.id !== syncedCategoryId) {
        setSyncedCategoryId(category.id);
        setName(category.name);
        setOriginalName(category.name);
    }

    const hasChanges = name !== originalName;

    const handleSave = (): void => {
        updateCategory(
            {
                name,
            },
            {
                onSuccess: (): void => {
                    setOriginalName(name);
                },
            },
        );
    };

    const handleReset = (): void => {
        setName(originalName);
    };

    const handleDelete = (): void => {
        deleteCategory(category.id, {
            onSuccess: (): void => {
                onDeleted?.();
            },
        });
    };

    return (
        <div className="max-w-3xl space-y-10 pb-20">
            <div>
                <Heading className="mb-1" level={2} variant="section">
                    Category Overview
                </Heading>
                <Text variant="muted">
                    Update your category's name and appearance.
                </Text>
            </div>

            <div className="space-y-8">
                <div className="space-y-2">
                    <Label htmlFor="category-name">Category Name</Label>
                    <Input
                        id="category-name"
                        placeholder="new-category"
                        value={name}
                        onChange={(e): void => {
                            setName(e.target.value);
                        }}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="category-background-upload">
                        Background Image
                    </Label>
                    <Text as="p" size="xs" variant="muted">
                        Shown behind this category and its channels in the
                        channel list.
                    </Text>
                    <FileInput
                        accept="image/*"
                        id="category-background-upload"
                        ref={backgroundInputRef}
                        onChange={(e): void => {
                            const file = e.target.files?.[0];
                            if (file) setBackground(file);
                            e.target.value = '';
                        }}
                    />
                    <div className="flex items-center gap-4">
                        <div
                            className="glass flex h-24 w-40 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border-subtle bg-bg-subtle bg-cover bg-center"
                            data-testid="category-background-preview"
                            style={
                                backgroundUrl
                                    ? {
                                          backgroundImage: `url("${backgroundUrl}")`,
                                      }
                                    : undefined
                            }
                        >
                            {backgroundUrl ? null : (
                                <Text size="xs" variant="muted">
                                    No image
                                </Text>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                loading={isSavingBackground}
                                variant="normal"
                                onClick={(): void => {
                                    backgroundInputRef.current?.click();
                                }}
                            >
                                <ImagePlus className="mr-2 h-4 w-4" />
                                {backgroundUrl ? 'Change' : 'Upload'}
                            </Button>
                            {backgroundUrl ? (
                                <Button
                                    disabled={isSavingBackground}
                                    variant="ghost"
                                    onClick={(): void => {
                                        setBackground(null);
                                    }}
                                >
                                    Remove
                                </Button>
                            ) : null}
                        </div>
                    </div>
                </div>
            </div>

            {/* Danger Zone */}
            <div className="space-y-6 pt-10">
                <div className="border-b border-border-subtle pb-4">
                    <Heading
                        className="text-danger"
                        level={2}
                        variant="section"
                    >
                        Danger Zone
                    </Heading>
                </div>

                <div className="divide-y divide-border-subtle rounded-lg border border-bg-secondary">
                    <div className="flex items-center justify-between gap-4 p-4">
                        <div className="space-y-1">
                            <Text as="p" variant="danger" weight="bold">
                                Delete Category
                            </Text>
                            <Text as="p" size="xs" variant="muted">
                                Permanently delete this category. Channels
                                inside will become uncategorized. This action is
                                IRREVERSIBLE.
                            </Text>
                        </div>
                        <Button
                            className="min-w-[120px]"
                            variant="danger"
                            onClick={(): void => {
                                setIsDeleteConfirmOpen(true);
                            }}
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Category
                        </Button>
                    </div>
                </div>
            </div>

            <SettingsFloatingBar
                isPending={isUpdating}
                isVisible={hasChanges}
                onReset={handleReset}
                onSave={handleSave}
            />

            {/* Delete Confirmation Modal */}
            <Modal
                className="max-w-md"
                isOpen={isDeleteConfirmOpen}
                title="Delete Category"
                onClose={(): void => {
                    setIsDeleteConfirmOpen(false);
                }}
            >
                <div className="space-y-6">
                    <div className="rounded-md border border-danger bg-danger-muted p-4 text-sm text-danger">
                        Are you sure you want to delete{' '}
                        <Text weight="bold">{category.name}</Text>? Channels
                        within this category will not be deleted, but will
                        become uncategorized. This action cannot be undone.
                    </div>
                    <ModalFooter tone="secondary">
                        <Button
                            variant="ghost"
                            onClick={(): void => {
                                setIsDeleteConfirmOpen(false);
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            loading={isDeleting}
                            variant="danger"
                            onClick={handleDelete}
                        >
                            Delete Category
                        </Button>
                    </ModalFooter>
                </div>
            </Modal>
        </div>
    );
};
