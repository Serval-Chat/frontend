import type { InfiniteData } from '@tanstack/react-query';

import { CHAT_QUERY_KEYS } from '@/api/chat/chat.queries';
import {
    type ChatMessage,
    SYSTEM_MESSAGE_TYPES,
    type SystemMessageType,
} from '@/api/chat/chat.types';
import type { User } from '@/api/users/users.types';
import type { ConCommandReactor } from '@/console/ConCommandRegistry';
import { systemMessagePhraseCount } from '@/features/chat/systemMessagePhrases';
import { addMessageToInfiniteCache } from '@/ws/handlers';

const USAGE = [
    'Shows a system message in the open channel or DM, on this client only.',
    '',
    'SYSMSG type [/as:userId] [/ref:messageId] [/variant:n] [/special]',
    'SYSMSG /all [/as:userId] [/ref:messageId] [/variant:n] [/special]',
    'SYSMSG /list',
    '',
    '  type           The system message type to show (see /list).',
    '  /all           Shows one of every type.',
    '  /as:userId     The user the message is about. Defaults to you.',
    '  /ref:messageId The message it points at (message_pinned).',
    '                 Defaults to the newest regular message here.',
    '  /variant:n     Which phrase to use, from 0. Defaults to a random one.',
    '  /special       Marks join messages as from a special user (wave).',
    '  /list          Lists the available types.',
    '',
    'Nothing is sent to the server. The message disappears when the',
    'channel reloads.',
];

const flagValue = (argv: string[], flag: string): string | undefined =>
    argv
        .find((arg): boolean => arg.toLowerCase().startsWith(flag))
        ?.slice(flag.length) || undefined;

const isSystemMessageType = (value: string): value is SystemMessageType =>
    (SYSTEM_MESSAGE_TYPES as readonly string[]).includes(value);

export const sysmsgCommand: ConCommandReactor = {
    match: (_argc, argv): boolean => argv[0]?.toLowerCase() === 'sysmsg',
    execute: (argc, argv, context): { output: string[] } => {
        if (argc === 1 || argv.includes('/?')) return { output: USAGE };

        if (argv[1]?.toLowerCase() === '/list') {
            return { output: [...SYSTEM_MESSAGE_TYPES] };
        }

        const requested = argv[1]?.toLowerCase() ?? '';
        const showAll = requested === '/all';
        if (!showAll && !isSystemMessageType(requested)) {
            return {
                output: [
                    `sysmsg: unknown type '${argv[1]}'`,
                    `Available: ${SYSTEM_MESSAGE_TYPES.join(', ')}`,
                ],
            };
        }

        const { queryClient } = context;
        const nav = context.getState?.().nav;
        if (!queryClient || !nav) {
            return { output: ['sysmsg: open a channel or DM first'] };
        }

        const inChannel = !!nav.selectedServerId && !!nav.selectedChannelId;
        if (!inChannel && !nav.selectedFriendId) {
            return { output: ['sysmsg: open a channel or DM first'] };
        }
        const queryKey = inChannel
            ? CHAT_QUERY_KEYS.channelMessages(
                  nav.selectedServerId,
                  nav.selectedChannelId,
                  null,
              )
            : CHAT_QUERY_KEYS.userMessages(nav.selectedFriendId);

        const me = queryClient.getQueryData<User>(['me']);
        const actorId = flagValue(argv, '/as:') ?? me?.id;
        if (!actorId) return { output: ['sysmsg: cannot tell who you are'] };

        const newestRegular = queryClient
            .getQueryData<InfiniteData<ChatMessage[]>>(queryKey)
            ?.pages[0]?.findLast((m): boolean => !m.type && !m._pending);
        const types: readonly SystemMessageType[] = showAll
            ? SYSTEM_MESSAGE_TYPES
            : [requested as SystemMessageType];
        const now = Date.now();
        const variantFlag = flagValue(argv, '/variant:');
        const requestedVariant =
            variantFlag === undefined ? undefined : Number(variantFlag);

        const messages = types.map(
            (type, index): ChatMessage => ({
                id: `sysmsg-debug-${now}-${index}`,
                type,
                referencedMessageId:
                    type === 'message_pinned'
                        ? (flagValue(argv, '/ref:') ?? newestRegular?.id)
                        : undefined,
                variant:
                    requestedVariant ??
                    Math.floor(Math.random() * systemMessagePhraseCount(type)),
                specialUser:
                    type === 'member_join' && argv.includes('/special')
                        ? true
                        : undefined,
                text: '',
                createdAt: new Date().toISOString(),
                senderId: actorId,
                ...(inChannel
                    ? {
                          serverId: nav.selectedServerId!,
                          channelId: nav.selectedChannelId!,
                      }
                    : {
                          receiverId:
                              actorId === me?.id
                                  ? nav.selectedFriendId!
                                  : me?.id,
                      }),
                stickerId: null,
                isEdited: false,
                isPinned: false,
                isSticky: false,
                isWebhook: false,
                embeds: [],
                attachments: [],
                reactions: [],
                interaction: null,
                poll: null,
                senderIsBot: false,
            }),
        );
        for (const message of messages) {
            addMessageToInfiniteCache(queryClient, queryKey, message);
        }

        return { output: [`sysmsg: showed ${types.join(', ')} as ${actorId}`] };
    },
};
