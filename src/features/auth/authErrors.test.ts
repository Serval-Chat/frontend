import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';

import { authErrorMessage, banFromError } from './authErrors';

const httpError = (status: number, data: unknown): AxiosError =>
    new AxiosError('request failed', String(status), undefined, undefined, {
        status,
        data,
        statusText: '',
        headers: {},
        config: { headers: new AxiosHeaders() },
    });

describe('banFromError', () => {
    it('returns the ban from a 403 that carries one', () => {
        expect(
            banFromError(httpError(403, { ban: { reason: 'spam' } })),
        ).toEqual({ reason: 'spam' });
    });

    it('ignores a ban field on any other status', () => {
        expect(
            banFromError(httpError(401, { ban: { reason: 'x' } })),
        ).toBeNull();
    });

    it('ignores a 403 without a ban and non-HTTP errors', () => {
        expect(banFromError(httpError(403, { error: 'Forbidden' }))).toBeNull();
        expect(banFromError(new Error('boom'))).toBeNull();
    });
});

describe('authErrorMessage', () => {
    it('prefers the server error text', () => {
        expect(
            authErrorMessage(
                httpError(401, { error: 'Invalid credentials' }),
                'x',
            ),
        ).toBe('Invalid credentials');
    });

    it('falls back when the server sent none or the error is not HTTP', () => {
        expect(authErrorMessage(httpError(500, {}), 'fallback')).toBe(
            'fallback',
        );
        expect(authErrorMessage(new Error('boom'), 'fallback')).toBe(
            'fallback',
        );
    });
});
