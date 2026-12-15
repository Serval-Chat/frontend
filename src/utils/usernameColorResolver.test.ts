import { describe, expect, it } from 'vitest';

import type { Role } from '@/api/servers/servers.types';
import type { User } from '@/api/users/users.types';

import {
    buildUsernameColorResolverReport,
    resolveUsernameColor,
} from './usernameColorResolver';

const user = (extra: Partial<User> = {}): User =>
    ({ id: 'u1', username: 'serval', ...extra }) as User;

const role = (extra: Partial<Role> = {}): Role => ({
    id: 'r1',
    serverId: 's1',
    name: 'Role',
    color: null,
    position: 1,
    ...extra,
});

const userGradient = user({
    usernameGradient: {
        enabled: true,
        colors: ['#111111', '#222222'],
        angle: 45,
    },
});

const userGlow = { enabled: true, color: '#abcdef', intensity: 1 };

describe('resolveUsernameColor', (): void => {
    it('leaves a user with no customisation unstyled', (): void => {
        const result = resolveUsernameColor({ user: user() });
        expect(result).toMatchObject({
            hasGradient: false,
            solidColor: '',
            colorSource: 'none',
            hasGlow: false,
        });
    });

    it('uses a multi-colour user gradient with its angle', (): void => {
        const result = resolveUsernameColor({ user: userGradient });
        expect(result).toMatchObject({
            hasGradient: true,
            gradientFunction: 'linear-gradient',
            gradientArgs: '45deg, #111111, #222222',
            colorSource: 'user',
        });
    });

    it('uses repeating-linear-gradient for a repeating user gradient', (): void => {
        const result = resolveUsernameColor({
            user: user({
                usernameGradient: {
                    enabled: true,
                    colors: ['#111111', '#222222'],
                    angle: 90,
                    repeating: true,
                },
            }),
        });
        expect(result.gradientFunction).toBe('repeating-linear-gradient');
    });

    it('treats a one-colour user gradient as a solid colour', (): void => {
        const result = resolveUsernameColor({
            user: user({
                usernameGradient: {
                    enabled: true,
                    colors: ['#f472b6'],
                    angle: 0,
                },
            }),
        });
        expect(result).toMatchObject({
            hasGradient: false,
            solidColor: '#f472b6',
            colorSource: 'user',
        });
    });

    it('ignores a disabled or empty user gradient', (): void => {
        for (const usernameGradient of [
            { enabled: false, colors: ['#111111', '#222222'], angle: 0 },
            { enabled: true, colors: [], angle: 0 },
        ]) {
            const result = resolveUsernameColor({
                user: user({ usernameGradient }),
            });
            expect(result.colorSource).toBe('none');
        }
    });

    it('lets a non-default role colour beat the user gradient', (): void => {
        const result = resolveUsernameColor({
            user: userGradient,
            role: role({ color: '#e11d48' }),
        });
        expect(result).toMatchObject({
            hasGradient: false,
            solidColor: '#e11d48',
            colorSource: 'role',
        });
    });

    it('lets the user gradient beat the default role colour', (): void => {
        const result = resolveUsernameColor({
            user: userGradient,
            role: role({ color: '#99AAB5' }),
        });
        expect(result).toMatchObject({
            hasGradient: true,
            colorSource: 'user',
            fallbackColor: '#99AAB5',
        });
    });

    it('falls back to the default role colour when the user has none', (): void => {
        const result = resolveUsernameColor({
            user: user(),
            role: role({ color: '#99aab5' }),
        });
        expect(result).toMatchObject({
            solidColor: '#99aab5',
            colorSource: 'fallback',
        });
    });

    it('builds a role gradient from colors[], repeated by gradientRepeat', (): void => {
        expect(
            resolveUsernameColor({
                role: role({ colors: ['#aa0000', '#00aa00'] }),
            }),
        ).toMatchObject({
            hasGradient: true,
            gradientFunction: 'linear-gradient',
            gradientArgs: '90deg, #aa0000, #00aa00',
            colorSource: 'role',
        });
        expect(
            resolveUsernameColor({
                role: role({
                    colors: ['#aa0000', '#00aa00'],
                    gradientRepeat: 3,
                }),
            }),
        ).toMatchObject({
            gradientFunction: 'repeating-linear-gradient',
            gradientArgs: '90deg, #aa0000, #00aa00 33.33%',
        });
    });

    it('treats colors[] with one unique colour as solid, or as fallback when default', (): void => {
        expect(
            resolveUsernameColor({
                role: role({ colors: ['#aa0000', '#aa0000'] }),
            }),
        ).toMatchObject({ hasGradient: false, solidColor: '#aa0000' });
        expect(
            resolveUsernameColor({
                user: userGradient,
                role: role({ colors: ['#99aab5'] }),
            }).colorSource,
        ).toBe('user');
    });

    it('prefers colors[] over startColor/endColor over color', (): void => {
        expect(
            resolveUsernameColor({
                role: role({
                    colors: ['#aa0000', '#00aa00'],
                    startColor: '#000001',
                    endColor: '#000002',
                    color: '#000003',
                }),
            }).gradientArgs,
        ).toBe('90deg, #aa0000, #00aa00');
        expect(
            resolveUsernameColor({
                role: role({
                    startColor: '#000001',
                    endColor: '#000002',
                    color: '#000003',
                }),
            }).gradientArgs,
        ).toBe('90deg, #000001, #000002');
        expect(
            resolveUsernameColor({
                role: role({
                    startColor: '#000001',
                    endColor: '#000001',
                    color: '#000003',
                }),
            }).solidColor,
        ).toBe('#000001');
    });

    it('keeps role colours when custom colours are disabled, but drops user colours', (): void => {
        expect(
            resolveUsernameColor({
                user: userGradient,
                role: role({ color: '#e11d48' }),
                disableColors: true,
            }).solidColor,
        ).toBe('#e11d48');
        expect(
            resolveUsernameColor({ user: userGradient, disableColors: true })
                .colorSource,
        ).toBe('none');
    });

    describe('glow', (): void => {
        it('uses the user glow colour when no role colour won', (): void => {
            const result = resolveUsernameColor({
                user: user({ usernameGlow: userGlow }),
            });
            expect(result).toMatchObject({
                hasGlow: true,
                glowColor: '#abcdef',
            });
        });

        it('drops the user glow when a role colour won, and glows in the role colour', (): void => {
            const result = resolveUsernameColor({
                user: user({ usernameGlow: userGlow }),
                role: role({ color: '#e11d48' }),
            });
            expect(result).toMatchObject({
                hasGlow: true,
                glowColor: '#e11d48',
            });
        });

        it('turns off glow for a winning role with glowEnabled=false', (): void => {
            const result = resolveUsernameColor({
                user: user({ usernameGlow: userGlow }),
                role: role({ color: '#e11d48', glowEnabled: false }),
            });
            expect(result.hasGlow).toBe(false);
        });

        it('keeps the user glow over a default role colour', (): void => {
            const result = resolveUsernameColor({
                user: user({ usernameGlow: userGlow }),
                role: role({ color: '#99aab5' }),
            });
            expect(result).toMatchObject({
                hasGlow: true,
                glowColor: '#abcdef',
            });
        });

        it('turns off every glow when glow is disabled', (): void => {
            const result = resolveUsernameColor({
                user: user({ usernameGlow: userGlow }),
                role: role({ color: '#e11d48' }),
                disableGlow: true,
            });
            expect(result.hasGlow).toBe(false);
            expect(result.glowColor).toBeUndefined();
        });
    });

    it('only builds debug steps when traced', (): void => {
        expect(resolveUsernameColor({ user: userGradient }).steps).toEqual([]);
        expect(
            resolveUsernameColor({ user: userGradient, trace: true }).steps
                .length,
        ).toBeGreaterThan(0);
    });

    it('includes the traced steps in the report', (): void => {
        const report = JSON.parse(
            buildUsernameColorResolverReport({ user: userGradient }),
        ) as { order: unknown[]; final: { colorSource: string } };
        expect(report.order.length).toBeGreaterThan(0);
        expect(report.final.colorSource).toBe('user');
    });
});
