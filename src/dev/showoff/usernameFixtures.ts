import type { Role } from '@/api/servers/servers.types';
import type { User, UsernameFont } from '@/api/users/users.types';

export interface UsernameFixture {
    id: string;
    label: string;
    user?: User;
    role?: Role;
}

export interface UsernameContext {
    id: string;
    label: string;
    className?: string;
    width?: number;
}

export const SAMPLE_NAMES: Array<{ id: string; label: string; text: string }> =
    [
        { id: 'plain', label: 'Plain', text: 'Serval' },
        { id: 'spaces', label: 'With spaces', text: 'Average british person' },
        {
            id: 'long',
            label: 'Long (32 chars)',
            text: 'Leptailurus serval constantinus',
        },
        { id: 'single', label: 'Single char', text: 'x' },
        { id: 'emoji', label: 'Emoji', text: 'Neko 🐱✨' },
        { id: 'zwj', label: 'ZWJ emoji', text: 'fam 👩‍👩‍👧 ok' },
        { id: 'flag', label: 'Flag emoji', text: 'Ślązak 🇵🇱' },
        { id: 'combining', label: 'Combining accent', text: 'Zoé Café' },
        { id: 'cjk', label: 'CJK', text: '猫のサーバル' },
        { id: 'rtl', label: 'RTL', text: 'مرحبا بالعالم' },
        { id: 'double-space', label: 'Double space', text: 'a  b' },
        { id: 'wide', label: 'Wide glyphs', text: 'WWWWiiii' },
    ];

const user = (id: string, extra: Partial<User> = {}): User =>
    ({
        id,
        username: `user_${id}`,
        login: `user_${id}`,
        createdAt: new Date(0),
        ...extra,
    }) as User;

const role = (id: string, extra: Partial<Role> = {}): Role => ({
    id,
    serverId: 'showoff',
    name: id,
    color: null,
    position: 1,
    ...extra,
});

const RAINBOW = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6'];

export const USERNAME_FIXTURES: UsernameFixture[] = [
    { id: 'no-user-no-role', label: 'No user, no role (bare text path)' },
    { id: 'plain-user', label: 'User, nothing custom', user: user('plain') },
    {
        id: 'user-solid',
        label: 'User gradient with 1 color (solid)',
        user: user('solid', {
            usernameGradient: { enabled: true, colors: ['#f472b6'], angle: 90 },
        }),
    },
    {
        id: 'user-gradient',
        label: 'User gradient, 4 colors 90°',
        user: user('gradient', {
            usernameGradient: { enabled: true, colors: RAINBOW, angle: 90 },
        }),
    },
    {
        id: 'user-gradient-angle',
        label: 'User gradient, 2 colors 45°',
        user: user('gradient-angle', {
            usernameGradient: {
                enabled: true,
                colors: ['#ff00ff', '#00ffff'],
                angle: 45,
            },
        }),
    },
    {
        id: 'user-gradient-repeating',
        label: 'User gradient, repeating',
        user: user('gradient-repeating', {
            usernameGradient: {
                enabled: true,
                colors: ['#facc15', '#8b5cf6', '#facc15'],
                angle: 90,
                repeating: true,
            },
        }),
    },
    {
        id: 'user-gradient-disabled',
        label: 'User gradient present but disabled',
        user: user('gradient-off', {
            usernameGradient: { enabled: false, colors: RAINBOW, angle: 90 },
        }),
    },
    {
        id: 'user-glow',
        label: 'User glow only (no color)',
        user: user('glow', {
            usernameGlow: { enabled: true, color: '#3b82f6', intensity: 1 },
        }),
    },
    {
        id: 'user-solid-glow',
        label: 'User solid + glow',
        user: user('solid-glow', {
            usernameGradient: { enabled: true, colors: ['#22d3ee'], angle: 90 },
            usernameGlow: { enabled: true, color: '#22d3ee', intensity: 1 },
        }),
    },
    {
        id: 'user-gradient-glow',
        label: 'User gradient + glow',
        user: user('gradient-glow', {
            usernameGradient: { enabled: true, colors: RAINBOW, angle: 90 },
            usernameGlow: { enabled: true, color: '#ffffff', intensity: 1 },
        }),
    },
    {
        id: 'full-lux',
        label: 'Font + gradient + glow (Pacifico)',
        user: user('lux', {
            usernameFont: 'Pacifico',
            usernameGradient: {
                enabled: true,
                colors: ['#ff00ff', '#00ffff'],
                angle: 45,
            },
            usernameGlow: { enabled: true, color: '#ffffff', intensity: 1 },
        }),
    },
    {
        id: 'unknown-font',
        label: 'Unsupported font name (should fall back)',
        user: user('bad-font', {
            usernameFont: 'Comic Sans MS' as UsernameFont,
        }),
    },
    {
        id: 'role-solid',
        label: 'Role solid color',
        user: user('role-solid'),
        role: role('Mod', { color: '#e11d48' }),
    },
    {
        id: 'role-default-color',
        label: 'Role default #99aab5 only',
        user: user('role-default'),
        role: role('Member', { color: '#99aab5' }),
    },
    {
        id: 'role-default-vs-user',
        label: 'Role default + user gradient (user wins)',
        user: user('default-vs-user', {
            usernameGradient: { enabled: true, colors: RAINBOW, angle: 90 },
        }),
        role: role('Member', { color: '#99aab5' }),
    },
    {
        id: 'role-solid-vs-user',
        label: 'Role solid + user gradient & glow (role wins)',
        user: user('solid-vs-user', {
            usernameGradient: { enabled: true, colors: RAINBOW, angle: 90 },
            usernameGlow: { enabled: true, color: '#ffffff', intensity: 1 },
        }),
        role: role('Mod', { color: '#16a34a' }),
    },
    {
        id: 'role-start-end',
        label: 'Role startColor → endColor',
        user: user('start-end'),
        role: role('Legacy', {
            color: '#f97316',
            startColor: '#f97316',
            endColor: '#a855f7',
        }),
    },
    {
        id: 'role-colors',
        label: 'Role colors[] gradient',
        user: user('role-colors'),
        role: role('Rainbow', { color: RAINBOW[0]!, colors: RAINBOW }),
    },
    {
        id: 'role-colors-repeat',
        label: 'Role colors[] gradientRepeat=3',
        user: user('role-repeat'),
        role: role('Stripes', {
            color: '#f43f5e',
            colors: ['#f43f5e', '#fde047'],
            gradientRepeat: 3,
        }),
    },
    {
        id: 'role-glow-off',
        label: 'Role solid, glowEnabled=false',
        user: user('role-glow-off', {
            usernameGlow: { enabled: true, color: '#ffffff', intensity: 1 },
        }),
        role: role('Quiet', { color: '#0ea5e9', glowEnabled: false }),
    },
    {
        id: 'role-no-color',
        label: 'Role with no color fields',
        user: user('role-none'),
        role: role('Blank'),
    },
];

export const USERNAME_CONTEXTS: UsernameContext[] = [
    { id: 'message', label: 'Message header (default)' },
    { id: 'member', label: 'Member list (160px)', width: 160 },
    {
        id: 'reply',
        label: 'Reply preview',
        className: 'shrink-0 text-xs font-bold whitespace-nowrap opacity-90',
    },
    {
        id: 'profile',
        label: 'Profile card (200px)',
        className: 'min-w-0 truncate text-xl leading-tight font-bold',
        width: 200,
    },
    {
        id: 'appearance',
        label: 'Appearance preview',
        className: 'text-3xl font-bold',
    },
];
