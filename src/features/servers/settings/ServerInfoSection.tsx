import { useMemo, useState } from 'react';

import { Plus, X } from 'lucide-react';

import { useServerDiscoveryStatus } from '@/api/servers/servers.queries';
import { CalloutBox } from '@/ui/primitives/CalloutBox';
import { Input } from '@/ui/primitives/Input';
import { Label } from '@/ui/primitives/Label';
import { Pressable } from '@/ui/primitives/Pressable';
import { Text } from '@/ui/primitives/Text';
import { TextArea } from '@/ui/primitives/TextArea';
import { Toggle } from '@/ui/primitives/Toggle';

const DESCRIPTION_BLOCKER = 'Server must have a description.';
const TAGS_BLOCKER = 'Server must have at least one tag.';
const OPT_IN_BLOCKER = 'Server must opt in to discovery.';
const MAX_TAGS = 8;
const focusOnMount = (el: HTMLInputElement | null): void => {
    el?.focus();
};

const PRESET_TAGS = [
    'hangout',
    'gaming',
    'art',
    'music',
    'anime',
    'memes',
    'tech',
    'programming',
    'study',
    'roleplay',
    'writing',
    'chill',
    'friends',
    'sports',
    'language',
    'community',
];

interface ServerInfoSectionProps {
    name: string;
    description: string;
    tags: string[];
    tagInput: string;
    discoveryEnabled: boolean;
    serverId: string;
    onChangeName: (value: string) => void;
    onChangeDescription: (value: string) => void;
    onChangeTagInput: (value: string) => void;
    onAddTag: (tag: string) => void;
    onRemoveTag: (tag: string) => void;
    onToggleDiscovery: (value: boolean) => void;
}

export const ServerInfoSection = ({
    name,
    description,
    tags,
    tagInput,
    discoveryEnabled,
    serverId,
    onChangeName,
    onChangeDescription,
    onChangeTagInput,
    onAddTag,
    onRemoveTag,
    onToggleDiscovery,
}: ServerInfoSectionProps): React.ReactNode => {
    const { data: discoveryStatus } = useServerDiscoveryStatus(serverId);
    const [isAddingCustom, setIsAddingCustom] = useState(false);
    const tagLimitReached = tags.length >= MAX_TAGS;
    const suggestedTags = useMemo((): string[] => {
        const selected = new Set(tags.map((t): string => t.toLowerCase()));
        return PRESET_TAGS.filter((t): boolean => !selected.has(t));
    }, [tags]);

    const effectiveDiscoveryBlockers = useMemo((): string[] => {
        if (!discoveryStatus) return [];

        const blockers = discoveryStatus.blockers.filter((blocker): boolean => {
            if (blocker === DESCRIPTION_BLOCKER) {
                return description.trim() === '';
            }
            if (blocker === TAGS_BLOCKER) {
                return tags.length === 0;
            }
            if (blocker === OPT_IN_BLOCKER) {
                return !discoveryEnabled;
            }
            return true;
        });

        if (
            discoveryEnabled &&
            description.trim() === '' &&
            !blockers.includes(DESCRIPTION_BLOCKER)
        ) {
            blockers.push(DESCRIPTION_BLOCKER);
        }

        if (
            discoveryEnabled &&
            tags.length === 0 &&
            !blockers.includes(TAGS_BLOCKER)
        ) {
            blockers.push(TAGS_BLOCKER);
        }

        return blockers;
    }, [description, discoveryEnabled, discoveryStatus, tags]);

    return (
        <div className="flex-1 space-y-8">
            <div className="space-y-2">
                <Label htmlFor="serverName">Server Name</Label>
                <Input
                    id="serverName"
                    placeholder="Enter server name"
                    value={name}
                    onChange={(e): void => {
                        onChangeName(e.target.value);
                    }}
                />
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="serverDescription">
                        Server Description
                    </Label>
                    <Text size="2xs" variant="muted" weight="bold">
                        {description.length}/500
                    </Text>
                </div>
                <TextArea
                    autoResize
                    id="serverDescription"
                    maxLength={500}
                    placeholder="Tell people what your server is about..."
                    value={description}
                    onChange={(e): void => {
                        onChangeDescription(e.target.value.slice(0, 500));
                    }}
                />
            </div>

            <div
                aria-labelledby="serverTagsLabel"
                className="space-y-3"
                role="group"
            >
                <div className="flex items-center justify-between gap-3">
                    <Text
                        id="serverTagsLabel"
                        size="xs"
                        tracking="wider"
                        transform="uppercase"
                        variant="muted"
                        weight="bold"
                    >
                        Server Tags
                    </Text>
                    <Text
                        size="2xs"
                        variant={tagLimitReached ? 'caution' : 'muted'}
                        weight="bold"
                    >
                        {tags.length}/{MAX_TAGS}
                    </Text>
                </div>

                <div className="flex min-h-9 flex-wrap items-center gap-2">
                    {tags.map((tag) => (
                        <div
                            className="flex h-8 items-center gap-1 rounded-md bg-primary/15 pr-1 pl-2.5"
                            key={tag}
                        >
                            <Text size="sm" variant="primary" weight="semibold">
                                {tag}
                            </Text>
                            <Pressable
                                aria-label={`Remove tag ${tag}`}
                                className="rounded p-1 text-primary/70 transition-colors hover:bg-primary/20 hover:text-primary"
                                onClick={(): void => {
                                    onRemoveTag(tag);
                                }}
                            >
                                <X size={14} />
                            </Pressable>
                        </div>
                    ))}
                    {tags.length === 0 ? (
                        <Text size="sm" variant="muted">
                            No tags yet. Pick a few below so people can find
                            your server.
                        </Text>
                    ) : null}
                </div>

                {tagLimitReached ? (
                    <Text as="p" size="xs" variant="muted">
                        Tag limit reached. Remove one to add another.
                    </Text>
                ) : (
                    <div className="space-y-2">
                        <Text
                            as="p"
                            size="2xs"
                            tracking="wider"
                            transform="uppercase"
                            variant="muted"
                            weight="bold"
                        >
                            Suggestions
                        </Text>
                        <div className="flex flex-wrap items-center gap-2">
                            {suggestedTags.map((tag) => (
                                <Pressable
                                    className="glass flex h-8 items-center gap-1 rounded-md border border-border-subtle bg-bg-subtle px-2.5 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                                    key={tag}
                                    onClick={(): void => {
                                        onAddTag(tag);
                                    }}
                                >
                                    <Plus size={14} />
                                    {tag}
                                </Pressable>
                            ))}
                            {isAddingCustom ? (
                                <div className="w-44">
                                    <Input
                                        aria-label="Custom tag"
                                        maxLength={25}
                                        placeholder="Custom tag"
                                        ref={focusOnMount}
                                        size="sm"
                                        style={{ height: '2rem' }}
                                        value={tagInput}
                                        onBlur={(): void => {
                                            if (tagInput.trim()) {
                                                onAddTag(tagInput);
                                            }
                                            setIsAddingCustom(false);
                                        }}
                                        onChange={(e): void => {
                                            onChangeTagInput(e.target.value);
                                        }}
                                        onKeyDown={(e): void => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                onAddTag(tagInput);
                                            }
                                        }}
                                    />
                                </div>
                            ) : (
                                <Pressable
                                    className="flex h-8 items-center gap-1 rounded-md border border-dashed border-border-subtle px-2.5 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                                    onClick={(): void => {
                                        setIsAddingCustom(true);
                                    }}
                                >
                                    <Plus size={14} />
                                    Custom tag
                                </Pressable>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <div className="glass space-y-2 rounded-lg border border-border-subtle bg-bg-subtle p-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                        <Text as="p" weight="bold">
                            Show in Server Discovery
                        </Text>
                        <Text as="p" size="xs" variant="muted">
                            Discovery requires a description, at least one tag,
                            verification, and a vanity link.
                        </Text>
                    </div>
                    <Toggle
                        aria-label="Show in Server Discovery"
                        checked={discoveryEnabled}
                        onCheckedChange={onToggleDiscovery}
                    />
                </div>
                {discoveryEnabled && effectiveDiscoveryBlockers.length > 0 ? (
                    <CalloutBox
                        className="rounded-md p-3"
                        title="Discovery blockers"
                    >
                        <ul className="space-y-1 text-xs text-muted-foreground">
                            {effectiveDiscoveryBlockers.map((blocker) => (
                                <li key={blocker}>{blocker}</li>
                            ))}
                        </ul>
                    </CalloutBox>
                ) : null}
            </div>
        </div>
    );
};
