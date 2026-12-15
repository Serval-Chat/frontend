import { useMemo, useState } from 'react';

import type { MessagePoll } from '@/api/chat/chat.types';
import {
    useMembers,
    useRoles,
    useServerDetails,
} from '@/api/servers/servers.queries';
import { ParsedEmoji } from '@/features/messages/ParsedEmoji';
import { ParsedUnicodeEmoji } from '@/features/messages/ParsedUnicodeEmoji';
import { UserItem } from '@/features/users/UserItem';
import { useUsernameStyleFlags } from '@/features/users/hooks/useUsernameStyleFlags';
import { useUsers } from '@/hooks/useUsers';
import { Box } from '@/ui/primitives/Box';
import { LoadingSpinner } from '@/ui/primitives/LoadingSpinner';
import { Modal } from '@/ui/primitives/Modal';
import { Pressable } from '@/ui/primitives/Pressable';
import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';

interface PollVotersModalProps {
    isOpen: boolean;
    onClose: () => void;
    poll: MessagePoll;
    serverId?: string;
}

export const PollVotersModal = ({
    isOpen,
    onClose,
    poll,
    serverId,
}: PollVotersModalProps) => {
    const [selectedOptionId, setSelectedOptionId] = useState<string | null>(
        poll.options?.[0]?.id || null,
    );

    const allVoterIds = useMemo((): string[] => {
        const ids = new Set<string>();
        if (poll.options)
            for (const opt of poll.options)
                if (opt.votes) for (const id of opt.votes) ids.add(id);
        return [...ids];
    }, [poll.options]);

    const { data: users, isLoading } = useUsers(isOpen ? allVoterIds : []);
    const { data: members } = useMembers(serverId || null, {
        enabled: isOpen && !!serverId,
    });
    const { data: roles } = useRoles(serverId || null, {
        enabled: isOpen && !!serverId,
    });
    const { data: serverDetails } = useServerDetails(serverId || null, {
        enabled: isOpen && !!serverId,
    });
    const usernameFlags = useUsernameStyleFlags(serverDetails);

    const selectedOption = poll.options?.find(
        (opt): boolean => opt.id === selectedOptionId,
    );

    const votersForSelected = useMemo(() => {
        if (!users) return [];
        const selectedOption = poll.options?.find(
            (opt): boolean => opt.id === selectedOptionId,
        );
        const voterIds = selectedOption?.votes || [];
        return users.filter((u): boolean => voterIds.includes(u.id));
    }, [users, poll.options, selectedOptionId]);

    return (
        <Modal
            noPadding
            className="max-w-3xl"
            isOpen={isOpen}
            title="Poll Voters"
            onClose={onClose}
        >
            <Box className="flex h-[500px]">
                <Box className="flex w-1/3 flex-col overflow-y-auto border-r border-border-subtle bg-bg-subtle">
                    {poll.options?.map((option) => (
                        <Pressable
                            className={cn(
                                'flex items-center justify-between px-4 py-3 text-left transition-colors',
                                selectedOptionId === option.id
                                    ? 'border-r-2 border-r-primary bg-primary/10 text-primary'
                                    : 'hover:bg-white/5',
                            )}
                            key={option.id}
                            onClick={(): void => {
                                setSelectedOptionId(option.id);
                            }}
                        >
                            <Box className="flex min-w-0 items-center gap-2">
                                {option.emoji ? (
                                    <Box className="flex shrink-0 items-center justify-center">
                                        {option.emojiType === 'custom' &&
                                        option.emojiId ? (
                                            <ParsedEmoji
                                                className="h-4 w-4"
                                                emojiId={option.emojiId}
                                            />
                                        ) : (
                                            <ParsedUnicodeEmoji
                                                className="text-base"
                                                content={option.emoji}
                                            />
                                        )}
                                    </Box>
                                ) : null}
                                <Text
                                    className={cn(
                                        'truncate text-sm font-medium',
                                        selectedOptionId === option.id
                                            ? 'text-primary'
                                            : 'text-foreground',
                                    )}
                                >
                                    {option.text || 'Untitled Option'}
                                </Text>
                            </Box>
                            <Text className="ml-2 rounded bg-muted-foreground/10 px-1.5 py-0.5 text-[10px] font-bold opacity-60">
                                {option.votes?.length || 0}
                            </Text>
                        </Pressable>
                    ))}
                </Box>

                <Box className="flex flex-1 flex-col gap-1 overflow-y-auto p-4">
                    {isLoading ? (
                        <Box className="flex h-full items-center justify-center">
                            <LoadingSpinner size="lg" />
                        </Box>
                    ) : votersForSelected.length > 0 ? (
                        <>
                            <Text className="mb-2 px-1 text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
                                Users who voted for "{selectedOption?.text}"
                            </Text>
                            {votersForSelected.map((user) => {
                                const member = members?.find(
                                    (m): boolean => m.userId === user.id,
                                );
                                const userRoles =
                                    roles?.filter((r): boolean | undefined =>
                                        member?.roles.includes(r.id),
                                    ) || [];
                                const sortedRoles = [...userRoles];
                                sortedRoles.sort(
                                    (a, b): number => b.position - a.position,
                                );
                                const role = sortedRoles[0];
                                const iconRole = sortedRoles.find(
                                    (r): string | undefined => r.icon,
                                );

                                return (
                                    <UserItem
                                        noFetch
                                        allRoles={userRoles}
                                        disableColors={
                                            usernameFlags.disableColors
                                        }
                                        disableCustomFonts={
                                            usernameFlags.disableCustomFonts
                                        }
                                        disableGlow={usernameFlags.disableGlow}
                                        iconRole={iconRole}
                                        key={user.id}
                                        role={role}
                                        serverId={serverId}
                                        serverRoles={roles}
                                        user={user}
                                        userId={user.id}
                                    />
                                );
                            })}
                        </>
                    ) : (
                        <Box className="flex h-full flex-col items-center justify-center text-muted-foreground italic opacity-50">
                            <Text className="text-sm">
                                No votes for this option yet.
                            </Text>
                        </Box>
                    )}
                </Box>
            </Box>
        </Modal>
    );
};
