import { useEffect, useMemo, useReducer, useState } from 'react';

import { BadgeCheck, Search, Users, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import {
    useDiscoveryServers,
    useJoinServer,
    useServers,
} from '@/api/servers/servers.queries';
import type { DiscoveryServer } from '@/api/servers/servers.types';
import { ServerBannerMedia } from '@/features/servers/ServerBannerMedia';
import { useDebounce } from '@/hooks/useDebounce';
import { Box } from '@/ui/primitives/Box';
import { Button } from '@/ui/primitives/Button';
import { Input } from '@/ui/primitives/Input';
import { Modal } from '@/ui/primitives/Modal';
import { Pressable } from '@/ui/primitives/Pressable';
import { Skeleton } from '@/ui/primitives/Skeleton';
import { Text } from '@/ui/primitives/Text';
import { resolveApiUrl } from '@/utils/apiUrl';
import { cn } from '@/utils/cn';

interface ServerDiscoveryModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const DISCOVERY_LIMIT = 20;

const mergeServers = (
    current: DiscoveryServer[],
    incoming: DiscoveryServer[],
): DiscoveryServer[] => {
    const seen = new Set(current.map((server): string => server.id));
    return [
        ...current,
        ...incoming.filter((server): boolean => {
            if (seen.has(server.id)) return false;
            seen.add(server.id);
            return true;
        }),
    ];
};

interface DiscoveryPaginationState {
    resetKey: string;
    cursor?: string;
    items: DiscoveryServer[];
    stale?: boolean;
}

type DiscoveryPaginationAction =
    | { type: 'reset'; resetKey: string }
    | {
          type: 'receive';
          resetKey: string;
          cursor?: string;
          data: DiscoveryServer[];
      }
    | { type: 'loadMore'; cursor: string };

const discoveryPaginationReducer = (
    state: DiscoveryPaginationState,
    action: DiscoveryPaginationAction,
): DiscoveryPaginationState => {
    switch (action.type) {
        case 'reset': {
            if (state.resetKey === action.resetKey) return state;
            return {
                resetKey: action.resetKey,
                items: state.items,
                stale: true,
            };
        }
        case 'receive': {
            if (state.resetKey !== action.resetKey) return state;
            return {
                ...state,
                stale: false,
                items:
                    action.cursor === undefined
                        ? action.data
                        : mergeServers(state.items, action.data),
            };
        }
        case 'loadMore': {
            return { ...state, cursor: action.cursor };
        }
        default: {
            return state;
        }
    }
};

export const ServerDiscoveryModal = ({
    isOpen,
    onClose,
}: ServerDiscoveryModalProps) => {
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const debouncedSearch = useDebounce(search, 350);
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const [joiningServerId, setJoiningServerId] = useState<string | null>(null);

    const normalizedTags = useMemo(
        (): string[] =>
            selectedTags.toSorted((a, b): number => a.localeCompare(b)),
        [selectedTags],
    );
    const { data: joinedServers = [] } = useServers();
    const joinedServerIds = useMemo(
        (): Set<string> =>
            new Set(joinedServers.map((server): string => server.id)),
        [joinedServers],
    );
    const { mutate: joinServer, isPending: isJoining } = useJoinServer();

    const resetKey = useMemo(
        (): string =>
            JSON.stringify({
                q: debouncedSearch.trim().toLowerCase(),
                tags: normalizedTags.map((tag): string => tag.toLowerCase()),
            }),
        [debouncedSearch, normalizedTags],
    );
    const [pagination, dispatchPagination] = useReducer(
        discoveryPaginationReducer,
        { resetKey, items: [] },
    );
    const activeCursor =
        pagination.resetKey === resetKey ? pagination.cursor : undefined;
    const items = pagination.items;
    const showingStaleResults =
        pagination.resetKey !== resetKey || pagination.stale === true;

    const { data, isFetching } = useDiscoveryServers({
        q: debouncedSearch,
        tags: normalizedTags,
        limit: DISCOVERY_LIMIT,
        cursor: activeCursor,
    });

    useEffect((): void => {
        dispatchPagination({ type: 'reset', resetKey });
    }, [resetKey]);

    useEffect((): void => {
        if (data === undefined) return;
        dispatchPagination({
            type: 'receive',
            resetKey,
            cursor: activeCursor,
            data: data.items,
        });
    }, [activeCursor, data, resetKey]);

    const visibleTags = useMemo((): string[] => {
        const fromFacets =
            data?.tagFacets.map((facet): string => facet.tag) ?? [];
        const fromItems = items.flatMap((server): string[] => server.tags);
        return [...new Set([...selectedTags, ...fromFacets, ...fromItems])]
            .filter(Boolean)
            .slice(0, 24);
    }, [data?.tagFacets, items, selectedTags]);

    const hasFilters = search !== '' || selectedTags.length > 0;
    const clearFilters = (): void => {
        setSearch('');
        setSelectedTags([]);
    };

    const toggleTag = (tag: string): void => {
        setSelectedTags((current): string[] =>
            current.includes(tag)
                ? current.filter((item): boolean => item !== tag)
                : [...current, tag],
        );
    };

    const handleJoin = (server: DiscoveryServer): void => {
        if (joinedServerIds.has(server.id)) {
            onClose();
            void navigate(`/chat/@server/${server.id}`);
            return;
        }

        setJoiningServerId(server.id);
        joinServer(server.inviteCode, {
            onSuccess: (): void => {
                onClose();
                void navigate(`/chat/@server/${server.id}`);
            },
            onSettled: (): void => {
                setJoiningServerId(null);
            },
        });
    };

    return (
        <Modal
            fullScreen
            noPadding
            isOpen={isOpen}
            title="Server Discovery"
            onClose={onClose}
        >
            <div className="flex h-full flex-col bg-background">
                <div className="border-b border-border-subtle bg-bg-subtle/60 px-4 py-4 md:px-8">
                    <div className="mx-auto flex max-w-6xl flex-col gap-4">
                        <div className="relative">
                            <Input
                                icon={<Search size={16} />}
                                placeholder="Search by server name, description, or tag"
                                size="lg"
                                style={{ paddingRight: '2.75rem' }}
                                value={search}
                                onChange={(event): void => {
                                    setSearch(event.target.value);
                                }}
                            />
                            {search === '' ? null : (
                                <Pressable
                                    aria-label="Clear search"
                                    className="absolute top-1/2 right-3 rounded p-1 text-muted-foreground hover:bg-bg-secondary hover:text-foreground"
                                    onClick={(): void => {
                                        setSearch('');
                                    }}
                                >
                                    <X size={16} />
                                </Pressable>
                            )}
                        </div>

                        {visibleTags.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {visibleTags.map((tag) => {
                                    const selected = selectedTags.includes(tag);
                                    return (
                                        <Pressable
                                            aria-pressed={selected}
                                            className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-sm transition-colors ${
                                                selected
                                                    ? 'border-transparent bg-primary/15 pr-1.5 font-semibold text-primary hover:bg-primary/25'
                                                    : 'border-border-subtle bg-bg-subtle text-muted-foreground hover:border-primary/40 hover:text-foreground'
                                            }`}
                                            key={tag}
                                            onClick={(): void => {
                                                toggleTag(tag);
                                            }}
                                        >
                                            {tag}
                                            {selected ? <X size={14} /> : null}
                                        </Pressable>
                                    );
                                })}
                                {selectedTags.length > 0 ? (
                                    <Pressable
                                        className="inline-flex h-8 items-center px-2 text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                                        onClick={(): void => {
                                            setSelectedTags([]);
                                        }}
                                    >
                                        Clear tags
                                    </Pressable>
                                ) : null}
                            </div>
                        ) : null}
                    </div>
                </div>

                <div className="custom-scrollbar flex-1 overflow-y-auto px-4 py-6 md:px-8">
                    <div className="mx-auto max-w-6xl">
                        {items.length === 0 && isFetching ? (
                            <div
                                aria-busy="true"
                                className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
                            >
                                {SKELETON_CARD_KEYS.map((key) => (
                                    <DiscoveryServerCardSkeleton key={key} />
                                ))}
                            </div>
                        ) : items.length === 0 ? (
                            <div className="flex h-[40vh] flex-col items-center justify-center text-center">
                                <Text size="lg" weight="bold">
                                    No servers found
                                </Text>
                                <Text className="mt-1" variant="muted">
                                    Try a different search or clear selected
                                    tags.
                                </Text>
                                {hasFilters ? (
                                    <Button
                                        className="mt-4"
                                        variant="normal"
                                        onClick={clearFilters}
                                    >
                                        Clear search and tags
                                    </Button>
                                ) : null}
                            </div>
                        ) : (
                            <div
                                aria-busy={showingStaleResults && isFetching}
                                className={cn(
                                    'grid grid-cols-1 gap-4 transition-opacity md:grid-cols-2 xl:grid-cols-3',
                                    showingStaleResults &&
                                        isFetching &&
                                        'pointer-events-none opacity-50',
                                )}
                            >
                                {items.map((server) => (
                                    <DiscoveryServerCard
                                        isJoined={joinedServerIds.has(
                                            server.id,
                                        )}
                                        isJoining={
                                            isJoining
                                                ? joiningServerId === server.id
                                                : false
                                        }
                                        key={server.id}
                                        selectedTags={selectedTags}
                                        server={server}
                                        onJoin={handleJoin}
                                        onTagClick={toggleTag}
                                    />
                                ))}
                            </div>
                        )}

                        {data?.nextCursor ? (
                            <div className="flex justify-center pt-6">
                                <Button
                                    loading={isFetching}
                                    variant="normal"
                                    onClick={(): void => {
                                        if (data.nextCursor !== undefined) {
                                            dispatchPagination({
                                                type: 'loadMore',
                                                cursor: data.nextCursor,
                                            });
                                        }
                                    }}
                                >
                                    Load More
                                </Button>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </Modal>
    );
};

interface DiscoveryServerCardProps {
    server: DiscoveryServer;
    selectedTags: string[];
    isJoined: boolean;
    isJoining: boolean;
    onJoin: (server: DiscoveryServer) => void;
    onTagClick: (tag: string) => void;
}

const DiscoveryServerCard = ({
    server,
    selectedTags,
    isJoined,
    isJoining,
    onJoin,
    onTagClick,
}: DiscoveryServerCardProps) => {
    const iconUrl = resolveApiUrl(server.icon);
    const initials = server.name
        .split(' ')
        .map((word): string => word[0] ?? '')
        .join('')
        .slice(0, 3)
        .toUpperCase();

    return (
        <Box className="glass flex min-h-[320px] flex-col overflow-hidden rounded-lg border border-border-subtle bg-bg-subtle">
            <div className="relative h-28 bg-bg-secondary">
                <ServerBannerMedia alt="" banner={server.banner} />
                <div className="absolute -bottom-8 left-4 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-4 border-bg-subtle bg-background text-lg font-black">
                    {iconUrl ? (
                        <img
                            alt={server.name}
                            className="h-full w-full object-cover"
                            src={iconUrl}
                        />
                    ) : (
                        initials
                    )}
                </div>
            </div>

            <div className="flex flex-1 flex-col gap-4 p-4 pt-10">
                <div>
                    <div className="flex min-w-0 items-center gap-2">
                        {server.verified ? (
                            <BadgeCheck
                                className="shrink-0 text-primary"
                                size={18}
                            />
                        ) : null}
                        <Text className="truncate" size="lg" weight="bold">
                            {server.name}
                        </Text>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Users size={13} />
                        {server.memberCount.toLocaleString()} members
                    </div>
                </div>

                <Text className="line-clamp-3 min-h-[3.75rem]" size="sm">
                    {server.description || 'No description yet.'}
                </Text>

                <div className="flex flex-wrap gap-1.5">
                    {server.tags.map((tag) => (
                        <Pressable
                            aria-pressed={selectedTags.includes(tag)}
                            className={cn(
                                'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold transition-colors',
                                selectedTags.includes(tag)
                                    ? 'bg-primary text-foreground-inverse hover:bg-primary/85'
                                    : 'bg-primary/10 text-primary hover:bg-primary/20',
                            )}
                            key={tag}
                            onClick={(): void => {
                                onTagClick(tag);
                            }}
                        >
                            {tag}
                        </Pressable>
                    ))}
                </div>

                <div className="mt-auto">
                    <Button
                        className="w-full"
                        loading={isJoined ? undefined : isJoining}
                        variant={isJoined ? 'normal' : 'primary'}
                        onClick={(): void => {
                            onJoin(server);
                        }}
                    >
                        {isJoined ? 'Open Server' : 'Join Server'}
                    </Button>
                </div>
            </div>
        </Box>
    );
};

const SKELETON_CARD_KEYS = ['a', 'b', 'c', 'd', 'e', 'f'];

const DiscoveryServerCardSkeleton = () => (
    <Box className="glass flex min-h-[320px] flex-col overflow-hidden rounded-lg border border-border-subtle bg-bg-subtle">
        <Skeleton className="h-28 rounded-none" />
        <div className="flex flex-1 flex-col gap-4 p-4">
            <div className="space-y-2">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-3 w-1/4" />
            </div>
            <div className="space-y-2">
                <Skeleton variant="text" />
                <Skeleton variant="text" />
                <Skeleton className="w-2/3" variant="text" />
            </div>
            <div className="flex gap-1.5">
                <Skeleton className="h-5 w-14" />
                <Skeleton className="h-5 w-12" />
                <Skeleton className="h-5 w-16" />
            </div>
            <Skeleton className="mt-auto h-10" />
        </div>
    </Box>
);
