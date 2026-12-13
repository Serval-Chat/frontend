import { useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { invoke } from '@tauri-apps/api/core';
import { useNavigate } from 'react-router-dom';

import { authApi } from '@/api/auth/auth.api';
import {
    type BanInfo,
    authErrorMessage,
    banFromError,
} from '@/features/auth/authErrors';
import { createPkce, desktopAuthorizeUrl } from '@/features/auth/desktopLogin';
import { completeLogin } from '@/features/auth/hooks/completeLogin';

interface BrowserLoginResult {
    isWaiting: boolean;
    error: string | null;
    banInfo: BanInfo | null;
    resetBan: () => void;
    loginWithBrowser: () => Promise<void>;
    cancel: () => void;
}

const FAILED = 'Sign-in failed. Please try again.';

export const useBrowserLogin = (): BrowserLoginResult => {
    const [isWaiting, setIsWaiting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [banInfo, setBanInfo] = useState<BanInfo | null>(null);
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    // The loopback listener can't be aborted from JS; a cancelled or
    // superseded attempt just has its eventual result ignored.
    const attemptRef = useRef(0);

    const loginWithBrowser = async (): Promise<void> => {
        const attempt = ++attemptRef.current;
        const isCurrent = (): boolean => attempt === attemptRef.current;
        setError(null);
        setIsWaiting(true);
        try {
            const { verifier, challenge, state } = await createPkce();
            const url = desktopAuthorizeUrl(challenge, state);
            const callback = new URLSearchParams(
                await invoke<string>('browser_login', { url }),
            );
            if (!isCurrent()) return;

            if (callback.get('state') !== state) {
                setError(FAILED);
                return;
            }
            if (callback.get('error') === 'access_denied') {
                setError('Sign-in was cancelled in the browser.');
                return;
            }
            const code = callback.get('code');
            if (!code) {
                setError(FAILED);
                return;
            }

            const { token } = await authApi.desktopToken({ code, verifier });
            await completeLogin(token, true, navigate, queryClient);
        } catch (err: unknown) {
            if (!isCurrent()) return;
            const ban = banFromError(err);
            if (ban) {
                setBanInfo(ban);
                return;
            }
            setError(
                typeof err === 'string' ? err : authErrorMessage(err, FAILED),
            );
        } finally {
            if (isCurrent()) setIsWaiting(false);
        }
    };

    return {
        isWaiting,
        error,
        banInfo,
        resetBan: (): void => {
            setBanInfo(null);
        },
        loginWithBrowser,
        cancel: (): void => {
            attemptRef.current++;
            setIsWaiting(false);
        },
    };
};
