import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import { useVirtualizer } from '@tanstack/react-virtual';
import { Reorder } from 'framer-motion';

import type { Category, Channel } from '@/api/servers/servers.types';
import { CategoryBackgrounds } from '@/features/servers/CategoryBackgrounds';
import { ChannelListRow } from '@/features/servers/ChannelListRow';
import {
    type ListItem,
    buildListItems,
    getCategoryBackgrounds,
} from '@/features/servers/channelListModel';
import { Button } from '@/ui/primitives/Button';
import { FileInput } from '@/ui/primitives/FileInput';
import { Input } from '@/ui/primitives/Input';
import { Label } from '@/ui/primitives/Label';
import { Text } from '@/ui/primitives/Text';

import { DemoSection } from './DemoSection';
import { loadBundledServal } from './bundledServal';
import { SHOWOFF_SECTIONS } from './config';

const SERVER_ID = 'showoff';
const MAX_CHANNELS = 200;
const NO_MENU_ITEMS: never[] = [];
const noMenuItems = (): never[] => NO_MENU_ITEMS;
const noop = (): void => {};
const EMPTY_RECORD = {};
const EMPTY_SET = new Set<string>();

const makeChannels = (count: number, categoryId: string): Channel[] =>
    Array.from({ length: count }, (_, i) => ({
        id: `${categoryId}-chan-${i}`,
        name: `test-channel-${i + 1}`,
        serverId: SERVER_ID,
        type: 'text',
        position: i,
        categoryId,
    }));

const generateTestImage = (): Promise<string | null> => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return Promise.resolve(null);
    const hue = Math.floor(Math.random() * 360);
    const gradient = ctx.createLinearGradient(0, 0, 480, 800);
    gradient.addColorStop(0, `hsl(${hue} 80% 55%)`);
    gradient.addColorStop(1, `hsl(${(hue + 120) % 360} 80% 35%)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 480, 800);
    ctx.strokeStyle = 'rgb(255 255 255 / 0.35)';
    for (let y = 0; y <= 800; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(480, y);
        ctx.stroke();
    }
    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            resolve(blob ? URL.createObjectURL(blob) : null);
        });
    });
};

export const CategoryBackgroundDemo = (): React.ReactNode => {
    const [background, setBackground] = useState<{
        url: string;
        owned: boolean;
    } | null>(null);
    const [channelCount, setChannelCount] = useState(8);
    const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
    const [selectedChannelId, setSelectedChannelId] = useState<string | null>(
        null,
    );
    const scrollRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const categories = useMemo(
        (): Category[] => [
            {
                id: 'with-image',
                name: 'With background',
                serverId: SERVER_ID,
                position: 0,
                backgroundImage: background?.url ?? null,
            },
            {
                id: 'without-image',
                name: 'Without background',
                serverId: SERVER_ID,
                position: 1,
            },
        ],
        [background],
    );
    const channels = useMemo(
        (): Channel[] => [
            ...makeChannels(channelCount, 'with-image'),
            ...makeChannels(2, 'without-image'),
        ],
        [channelCount],
    );
    const existingCategoryIds = useMemo(
        (): Set<string> => new Set(categories.map((c): string => c.id)),
        [categories],
    );
    const items = useMemo(
        (): ListItem[] =>
            buildListItems({
                categories,
                channels,
                existingCategoryIds,
                hiddenCategories: EMPTY_SET,
                hiddenChannels: EMPTY_SET,
            }).filter(
                (item): boolean =>
                    item.type === 'category' ||
                    !collapsed[item.data.categoryId ?? ''],
            ),
        [categories, channels, existingCategoryIds, collapsed],
    );

    // eslint-disable-next-line react-hooks/incompatible-library
    const rowVirtualizer = useVirtualizer({
        count: items.length,
        getScrollElement: (): HTMLDivElement | null => scrollRef.current,
        estimateSize: (): number => 32,
        measureElement: (el): number => el.getBoundingClientRect().height,
        overscan: 10,
    });
    const virtualRows = rowVirtualizer.getVirtualItems();
    const backgrounds = getCategoryBackgrounds(
        items,
        rowVirtualizer.measurementsCache,
    );

    useEffect(
        (): (() => void) => (): void => {
            if (background?.owned) URL.revokeObjectURL(background.url);
        },
        [background],
    );

    const showImage =
        (owned: boolean) =>
        (url: string | null): void => {
            setBackground(url === null ? null : { url, owned });
        };

    const toggleCategory = useCallback((categoryId: string): void => {
        setCollapsed((prev) => ({ ...prev, [categoryId]: !prev[categoryId] }));
    }, []);
    const selectChannel = useCallback((channel: Channel): void => {
        setSelectedChannelId(channel.id);
    }, []);

    return (
        <DemoSection
            id={SHOWOFF_SECTIONS.categoryBackground}
            title="Category Background (local preview)"
        >
            <Text as="p" className="mb-4" size="sm" variant="muted">
                Real channel list rows and background layer, fed with local test
                data. Nothing is uploaded.
            </Text>
            <div className="flex flex-wrap items-start gap-6">
                <div
                    className="h-[480px] w-60 shrink-0 overflow-y-auto rounded-lg border border-border-subtle bg-bg-primary py-2"
                    ref={scrollRef}
                >
                    <div className="relative px-2">
                        <CategoryBackgrounds backgrounds={backgrounds} />
                        <Reorder.Group
                            axis="y"
                            className="relative"
                            style={{
                                height: `${rowVirtualizer.getTotalSize()}px`,
                            }}
                            values={items}
                            onReorder={noop}
                        >
                            {virtualRows.map((virtualRow): React.ReactNode => {
                                const item = items[virtualRow.index];
                                if (!item) return null;
                                return (
                                    <ChannelListRow
                                        canConnect
                                        canViewChannels
                                        canManageChannels={false}
                                        channelPings={EMPTY_RECORD}
                                        collapsedCategories={collapsed}
                                        draggingCategoryId={null}
                                        existingCategoryIds={
                                            existingCategoryIds
                                        }
                                        getCategoryMenuItems={noMenuItems}
                                        getChannelMenuItems={noMenuItems}
                                        isMobile={false}
                                        isPermissionLoading={false}
                                        isReordering={false}
                                        item={item}
                                        key={item.id}
                                        measureElement={
                                            rowVirtualizer.measureElement
                                        }
                                        selectedChannelId={selectedChannelId}
                                        selectedServerId={null}
                                        virtualRow={virtualRow}
                                        voiceParticipants={EMPTY_RECORD}
                                        onChannelClick={selectChannel}
                                        onCreateChannelInCategory={noop}
                                        onDragEnd={noop}
                                        onDragStart={noop}
                                        onEditCategory={noop}
                                        onEditChannel={noop}
                                        onToggleCategory={toggleCategory}
                                    />
                                );
                            })}
                        </Reorder.Group>
                    </div>
                </div>

                <div className="flex max-w-sm flex-col gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="showoff-category-channel-count">
                            Test channels in the category
                        </Label>
                        <Input
                            id="showoff-category-channel-count"
                            max={MAX_CHANNELS}
                            min={0}
                            type="number"
                            value={channelCount}
                            onChange={(e): void => {
                                const next = Number(e.target.value);
                                setChannelCount(
                                    Number.isFinite(next)
                                        ? Math.min(
                                              MAX_CHANNELS,
                                              Math.max(0, Math.floor(next)),
                                          )
                                        : 0,
                                );
                            }}
                        />
                        <div className="flex flex-wrap gap-2">
                            {[0, 3, 25, 100].map(
                                (count): React.ReactNode => (
                                    <Button
                                        key={count}
                                        size="sm"
                                        onClick={(): void => {
                                            setChannelCount(count);
                                        }}
                                    >
                                        {count}
                                    </Button>
                                ),
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="showoff-category-background">
                            Test background
                        </Label>
                        <FileInput
                            accept="image/*"
                            id="showoff-category-background"
                            ref={fileInputRef}
                            onChange={(e): void => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    showImage(true)(URL.createObjectURL(file));
                                }
                                e.target.value = '';
                            }}
                        />
                        <div className="flex flex-wrap gap-2">
                            <Button
                                size="sm"
                                variant="primary"
                                onClick={(): void => {
                                    fileInputRef.current?.click();
                                }}
                            >
                                Pick local image
                            </Button>
                            <Button
                                size="sm"
                                onClick={(): void => {
                                    void generateTestImage().then(
                                        showImage(true),
                                    );
                                }}
                            >
                                Generate test image
                            </Button>
                            <Button
                                size="sm"
                                onClick={(): void => {
                                    void loadBundledServal().then(
                                        showImage(false),
                                    );
                                }}
                            >
                                Serval
                            </Button>
                            <Button
                                disabled={background === null}
                                size="sm"
                                variant="ghost"
                                onClick={(): void => {
                                    setBackground(null);
                                }}
                            >
                                Clear
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </DemoSection>
    );
};
