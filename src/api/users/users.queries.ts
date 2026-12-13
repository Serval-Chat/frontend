import {
    type UseMutationResult,
    type UseQueryResult,
    useMutation,
    useQuery,
    useQueryClient,
} from '@tanstack/react-query';

import { useToast } from '@/ui/primitives/Toast';
import { hasAuthToken } from '@/utils/authToken';
import { extractApiError } from '@/utils/extractApiError';

import { usersApi } from './users.api';
import type {
    CreateWebsiteConnectionResponse,
    PrivacySettings,
    User,
    UserSettings,
} from './users.types';

export const useMe = (): UseQueryResult<User> =>
    useQuery({
        queryKey: ['me'],
        queryFn: usersApi.getMe,
        enabled: hasAuthToken(),
    });

const isValidUserId = (id: string): boolean => /^\d{19}$/.test(id);

export const useUserById = (
    id: string,
    options: { enabled?: boolean } = {},
): UseQueryResult<User> =>
    useQuery({
        queryKey: ['user', id],
        queryFn: (): Promise<User> => usersApi.getById(id),
        enabled: (options.enabled ?? true) && isValidUserId(id),
    });

export const useUpdateBio = (): UseMutationResult<
    { bio: string },
    Error,
    string
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.updateBio,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old ? { ...old, bio: data.bio } : old,
            );
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};

export const useUpdatePronouns = (): UseMutationResult<
    { pronouns: string },
    Error,
    string
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.updatePronouns,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old ? { ...old, pronouns: data.pronouns } : old,
            );
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};

export const useUpdateTimezone = (): UseMutationResult<
    { timezone: string | null },
    Error,
    string | null
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.updateTimezone,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old ? { ...old, timezone: data.timezone } : old,
            );
        },
    });
};

export const useUpdateLocation = (): UseMutationResult<
    { country: string | null; city: string | null },
    Error,
    { country: string | null; city: string | null }
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.updateLocation,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old ? { ...old, country: data.country, city: data.city } : old,
            );
        },
    });
};

export const useUpdateDisplayName = (): UseMutationResult<
    { displayName: string | null },
    Error,
    string
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.updateDisplayName,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old ? { ...old, displayName: data.displayName } : old,
            );
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};

export const useUpdateUsername = (): UseMutationResult<
    { username: string },
    Error,
    string
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.updateUsername,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old ? { ...old, username: data.username } : old,
            );
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};

export const useUpdateStyle = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.updateStyle,
        onSuccess: (data, variables): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old
                    ? {
                          ...old,
                          usernameFont:
                              data.usernameFont ??
                              variables.usernameFont ??
                              old.usernameFont,
                          usernameGradient:
                              data.usernameGradient ??
                              variables.usernameGradient ??
                              old.usernameGradient,
                          usernameGlow:
                              data.usernameGlow ??
                              variables.usernameGlow ??
                              old.usernameGlow,
                      }
                    : old,
            );
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};

export const useUpdateSettings = (): UseMutationResult<
    { message: string; settings: UserSettings },
    Error,
    Partial<UserSettings>
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.updateSettings,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old
                    ? {
                          ...old,
                          settings: {
                              ...old.settings,
                              ...data.settings,
                          },
                      }
                    : old,
            );
        },
    });
};

export const useUpdateLanguage = (): UseMutationResult<
    { language: string },
    Error,
    string
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.updateLanguage,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old ? { ...old, language: data.language } : old,
            );
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};

export const useUpdateStatus = (): UseMutationResult<
    { customStatus: User['customStatus'] },
    Error,
    {
        text?: string;
        emoji?: string;
        expiresAt?: string | null;
        expiresInMinutes?: number;
        clear?: boolean;
    }
> => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: usersApi.updateStatus,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) => {
                if (!old) return old;
                return { ...old, customStatus: data.customStatus };
            });
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};

export const useUpdateProfilePicture = (): UseMutationResult<
    { message: string; profilePicture: string },
    Error,
    File
> => {
    const queryClient = useQueryClient();
    const { showToast } = useToast();
    return useMutation({
        mutationFn: usersApi.updateProfilePicture,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old ? { ...old, profilePicture: data.profilePicture } : old,
            );
            void queryClient.invalidateQueries({ queryKey: ['me'] });
            showToast('Profile picture updated', 'success');
        },
        onError: (error): void => {
            showToast(
                extractApiError(error, 'Failed to update profile picture'),
                'error',
            );
        },
    });
};

export const useUpdateAppearance = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.updateAppearance,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old
                    ? {
                          ...old,
                          ...(data.profilePrimaryColor !== undefined && {
                              profilePrimaryColor:
                                  data.profilePrimaryColor ?? undefined,
                          }),
                          ...(data.profileAccentColor !== undefined && {
                              profileAccentColor:
                                  data.profileAccentColor ?? undefined,
                          }),
                      }
                    : old,
            );
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};

export const useUpdateBanner = (): UseMutationResult<
    { message: string; banner: string },
    Error,
    File
> => {
    const queryClient = useQueryClient();
    const { showToast } = useToast();
    return useMutation({
        mutationFn: usersApi.updateBanner,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old ? { ...old, banner: data.banner } : old,
            );
            void queryClient.invalidateQueries({ queryKey: ['me'] });
            showToast('Profile banner updated', 'success');
        },
        onError: (error): void => {
            showToast(
                extractApiError(error, 'Failed to update profile banner'),
                'error',
            );
        },
    });
};

export const useCreateWebsiteConnection = (): UseMutationResult<
    CreateWebsiteConnectionResponse,
    Error,
    string
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.createWebsiteConnection,
        onSuccess: (): void => {
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};

export const useVerifyConnection = (): UseMutationResult<
    {
        message: string;
        connection: { id: string; type: 'Website'; value: string };
    },
    Error,
    string
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.verifyConnection,
        onSuccess: (): void => {
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};

export const useRemoveConnection = (): UseMutationResult<
    { message: string },
    Error,
    string
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.removeConnection,
        onSuccess: (): void => {
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};

export const useUpdatePrivacySettings = (): UseMutationResult<
    { message: string; privacySettings: PrivacySettings },
    Error,
    Partial<PrivacySettings>
> => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: usersApi.updatePrivacySettings,
        onSuccess: (data): void => {
            queryClient.setQueryData<User>(['me'], (old) =>
                old ? { ...old, privacySettings: data.privacySettings } : old,
            );
            void queryClient.invalidateQueries({ queryKey: ['me'] });
        },
    });
};
