import { isAxiosError } from 'axios';

export interface BanInfo {
    reason?: string;
    expirationTimestamp?: string;
}

interface AuthErrorBody {
    error?: string;
    ban?: BanInfo;
}

export const banFromError = (err: unknown): BanInfo | null => {
    if (!isAxiosError<AuthErrorBody>(err)) return null;
    const ban = err.response?.data?.ban;
    return err.response?.status === 403 && ban ? ban : null;
};

export const authErrorMessage = (err: unknown, fallback: string): string =>
    (isAxiosError<AuthErrorBody>(err)
        ? err.response?.data?.error
        : undefined) ?? fallback;
