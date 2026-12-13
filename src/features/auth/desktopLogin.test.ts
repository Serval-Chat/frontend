import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';

import {
    createPkce,
    desktopCallbackUrl,
    parseDesktopLoginRequest,
    rememberDesktopLoginReturn,
    takeDesktopLoginReturn,
} from './desktopLogin';

const CHALLENGE = 'a'.repeat(43);
const STATE = 's'.repeat(22);
const valid = `?challenge=${CHALLENGE}&state=${STATE}&port=49152`;

describe('createPkce', () => {
    it('derives the challenge as base64url(sha256(verifier)), as the backend checks it', async () => {
        const { verifier, challenge, state } = await createPkce();

        expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
        expect(state).toMatch(/^[A-Za-z0-9_-]{22}$/);
        expect(challenge).toBe(
            createHash('sha256').update(verifier).digest('base64url'),
        );
    });

    it('never repeats a verifier', async () => {
        const [a, b] = await Promise.all([createPkce(), createPkce()]);
        expect(a.verifier).not.toBe(b.verifier);
    });
});

describe('parseDesktopLoginRequest', () => {
    it('accepts a well-formed request', () => {
        expect(parseDesktopLoginRequest(valid)).toEqual({
            challenge: CHALLENGE,
            state: STATE,
            port: 49_152,
        });
    });

    it.each([
        ['a privileged port', valid.replace('49152', '80')],
        ['an out-of-range port', valid.replace('49152', '70000')],
        ['a non-numeric port', valid.replace('49152', '1e4x')],
        ['a short challenge', valid.replace(CHALLENGE, 'abc')],
        ['a state with odd characters', valid.replace(STATE, `${STATE}<>`)],
        ['missing fields', '?port=49152'],
    ])('rejects %s', (_label, search) => {
        expect(parseDesktopLoginRequest(search)).toBeNull();
    });
});

describe('desktopCallbackUrl', () => {
    it('always targets the loopback address with the request state', () => {
        const request = parseDesktopLoginRequest(valid);
        if (request === null) throw new Error('fixture invalid');

        const url = new URL(desktopCallbackUrl(request, { code: 'c0de' }));

        expect(url.origin).toBe('http://127.0.0.1:49152');
        expect(url.pathname).toBe('/callback');
        expect(url.searchParams.get('code')).toBe('c0de');
        expect(url.searchParams.get('state')).toBe(STATE);
    });
});

describe('desktop login return path', () => {
    afterEach(() => {
        sessionStorage.clear();
    });

    it('returns to the authorize page once, then forgets it', () => {
        rememberDesktopLoginReturn(valid);

        expect(takeDesktopLoginReturn()).toBe(`/desktop-login${valid}`);
        expect(takeDesktopLoginReturn()).toBeNull();
    });

    it('ignores a stored value that is not a valid request', () => {
        rememberDesktopLoginReturn('?next=https://evil.example');

        expect(takeDesktopLoginReturn()).toBeNull();
    });
});
