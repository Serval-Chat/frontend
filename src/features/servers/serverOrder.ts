import type { ServerFolder } from '@/api/users/users.types';

export type ServerOrderItem = string | ServerFolder;

/**
 * Servers missing from the saved order (joined since it was last saved) go
 * first, so a newly joined server shows up at the top of the list.
 */
export const buildServerOrder = (
    savedOrder: ServerOrderItem[],
    serverIds: string[],
): ServerOrderItem[] => {
    const memberOf = new Set(serverIds);
    const filteredOrder = savedOrder.filter(
        (item): boolean => typeof item !== 'string' || memberOf.has(item),
    );

    const placed = new Set<string>();
    for (const item of filteredOrder) {
        if (typeof item === 'string') {
            placed.add(item);
        } else {
            for (const id of item.serverIds) placed.add(id);
        }
    }

    const unplaced = serverIds.filter((id): boolean => !placed.has(id));

    return [...unplaced, ...filteredOrder];
};

export const updateFolder = (
    order: ServerOrderItem[],
    folderId: string,
    change: (folder: ServerFolder) => ServerFolder,
): ServerOrderItem[] =>
    order.map(
        (item): ServerOrderItem =>
            typeof item !== 'string' && item.id === folderId
                ? change(item)
                : item,
    );

/** Removes a server from the top level and from every folder. */
export const removeServer = (
    order: ServerOrderItem[],
    serverId: string,
): ServerOrderItem[] =>
    order.flatMap((item): ServerOrderItem[] => {
        if (typeof item === 'string') return item === serverId ? [] : [item];
        return [
            {
                ...item,
                serverIds: item.serverIds.filter(
                    (id): boolean => id !== serverId,
                ),
            },
        ];
    });

export const insertServerIntoFolder = (
    order: ServerOrderItem[],
    folderId: string,
    serverId: string,
    index: number,
): ServerOrderItem[] =>
    updateFolder(
        removeServer(order, serverId),
        folderId,
        (folder): ServerFolder => {
            const serverIds = [...folder.serverIds];
            serverIds.splice(index, 0, serverId);
            return { ...folder, serverIds };
        },
    );

export const addServerToFolder = (
    order: ServerOrderItem[],
    folderId: string,
    serverId: string,
): ServerOrderItem[] => {
    const target = order.find(
        (item): item is ServerFolder =>
            typeof item !== 'string' && item.id === folderId,
    );
    if (!target || target.serverIds.includes(serverId)) return order;
    return insertServerIntoFolder(
        order,
        folderId,
        serverId,
        target.serverIds.length,
    );
};
