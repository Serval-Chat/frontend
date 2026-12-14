import { useCallback } from 'react';

import { useUpdateServerSettings } from '@/api/servers/servers.queries';
import { useMe } from '@/api/users/users.queries';
import type { ServerOrderItem } from '@/features/servers/serverOrder';

export const useUpdateServerOrder = (): ((
    change: (order: ServerOrderItem[]) => ServerOrderItem[],
) => void) => {
    const { data: me } = useMe();
    const { mutate: updateSettings } = useUpdateServerSettings();

    return useCallback(
        (change): void => {
            if (!me) return;
            updateSettings({ order: change(me.serverSettings?.order || []) });
        },
        [me, updateSettings],
    );
};
