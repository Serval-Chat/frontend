import { useMemo } from 'react';

import type { Server } from '@/api/servers/servers.types';
import { useMe } from '@/api/users/users.queries';
import type { UserSettings } from '@/api/users/users.types';

export interface UsernameStyleFlags {
    disableColors: boolean;
    disableGlow: boolean;
    disableCustomFonts: boolean;
}

type ServerUsernameRules = Pick<
    Server,
    'disableCustomFonts' | 'disableUsernameGlowAndCustomColor'
>;

export const resolveUsernameStyleFlags = (
    settings: UserSettings | undefined,
    server: ServerUsernameRules | null | undefined,
    overrides: Partial<UsernameStyleFlags> = {},
): UsernameStyleFlags => ({
    disableColors: Boolean(
        overrides.disableColors ||
        settings?.disableCustomUsernameColors ||
        server?.disableUsernameGlowAndCustomColor,
    ),
    disableGlow: Boolean(
        overrides.disableGlow ||
        settings?.disableCustomUsernameGlow ||
        server?.disableUsernameGlowAndCustomColor,
    ),
    disableCustomFonts: Boolean(
        overrides.disableCustomFonts ||
        settings?.disableCustomUsernameFonts ||
        server?.disableCustomFonts,
    ),
});

export const useUsernameStyleFlags = (
    server?: ServerUsernameRules | null,
    overrides: Partial<UsernameStyleFlags> = {},
): UsernameStyleFlags => {
    const { data: me } = useMe();
    const { disableColors, disableGlow, disableCustomFonts } =
        resolveUsernameStyleFlags(me?.settings, server, overrides);
    return useMemo(
        () => ({ disableColors, disableGlow, disableCustomFonts }),
        [disableColors, disableGlow, disableCustomFonts],
    );
};
