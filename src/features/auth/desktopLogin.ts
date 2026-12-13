import { getConfiguredApiBaseUrl } from '@/utils/apiBaseUrl';

export const DESKTOP_LOGIN_PATH = '/desktop-login';

const RETURN_KEY = 'desktopLoginReturn';
const CHALLENGE_RE = /^[A-Za-z0-9_-]{43}$/;
const STATE_RE = /^[A-Za-z0-9_-]{16,128}$/;
const MIN_PORT = 1024;
const MAX_PORT = 65_535;

export interface DesktopLoginRequest {
    challenge: string;
    state: string;
    port: number;
}

export interface Pkce {
    verifier: string;
    challenge: string;
    state: string;
}

const base64url = (bytes: Uint8Array): string =>
    btoa(String.fromCodePoint(...bytes))
        .replaceAll('+', '-')
        .replaceAll('/', '_')
        .replace(/=+$/, '');

const randomToken = (byteLength: number): string =>
    base64url(crypto.getRandomValues(new Uint8Array(byteLength)));

export const createPkce = async (): Promise<Pkce> => {
    const verifier = randomToken(32);
    const digest = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(verifier),
    );
    return {
        verifier,
        challenge: base64url(new Uint8Array(digest)),
        state: randomToken(16),
    };
};

export const desktopAuthorizeUrl = (
    challenge: string,
    state: string,
): string => {
    const webUrl = (
        import.meta.env.VITE_WEB_URL || getConfiguredApiBaseUrl()
    ).replace(/\/$/, '');
    return `${webUrl}${DESKTOP_LOGIN_PATH}?${new URLSearchParams({
        challenge,
        state,
    }).toString()}`;
};

export const parseDesktopLoginRequest = (
    search: string,
): DesktopLoginRequest | null => {
    const params = new URLSearchParams(search);
    const challenge = params.get('challenge') ?? '';
    const state = params.get('state') ?? '';
    const port = Number(params.get('port'));
    if (
        !CHALLENGE_RE.test(challenge) ||
        !STATE_RE.test(state) ||
        !Number.isInteger(port) ||
        port < MIN_PORT ||
        port > MAX_PORT
    ) {
        return null;
    }
    return { challenge, state, port };
};

// Only ever loopback: the code must not be deliverable to another machine.
export const desktopCallbackUrl = (
    request: DesktopLoginRequest,
    result: { code: string } | { error: 'access_denied' },
): string =>
    `http://127.0.0.1:${request.port}/callback?${new URLSearchParams({
        ...result,
        state: request.state,
    }).toString()}`;

export const rememberDesktopLoginReturn = (search: string): void => {
    try {
        sessionStorage.setItem(RETURN_KEY, search);
    } catch {
        return;
    }
};

export const takeDesktopLoginReturn = (): string | null => {
    let search: string | null = null;
    try {
        search = sessionStorage.getItem(RETURN_KEY);
        sessionStorage.removeItem(RETURN_KEY);
    } catch {
        return null;
    }
    if (search === null || parseDesktopLoginRequest(search) === null) {
        return null;
    }
    return `${DESKTOP_LOGIN_PATH}${search}`;
};
