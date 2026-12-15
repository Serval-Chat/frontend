import { useMemo, useState } from 'react';

import type { Role } from '@/api/servers/servers.types';
import {
    USERNAME_FONTS,
    type User,
    type UsernameFont,
} from '@/api/users/users.types';
import { StyledUserName } from '@/features/users/StyledUserName';
import { Button } from '@/ui/primitives/Button';
import { Checkbox } from '@/ui/primitives/Checkbox';
import { Heading } from '@/ui/primitives/Heading';
import { Input } from '@/ui/primitives/Input';
import { Label } from '@/ui/primitives/Label';
import { Link } from '@/ui/primitives/Link';
import { Panel } from '@/ui/primitives/Panel';
import { Select } from '@/ui/primitives/Select';
import { Text } from '@/ui/primitives/Text';
import { TextArea } from '@/ui/primitives/TextArea';
import { cn } from '@/utils/cn';
import {
    type UsernameColorResolution,
    buildUsernameColorResolverReport,
    resolveUsernameColor,
} from '@/utils/usernameColorResolver';

import {
    SAMPLE_NAMES,
    USERNAME_CONTEXTS,
    USERNAME_FIXTURES,
    type UsernameContext,
    type UsernameFixture,
} from './usernameFixtures';

interface Flags {
    disableColors: boolean;
    disableGlow: boolean;
    disableCustomFonts: boolean;
    disableGlowAndColors: boolean;
}

const NO_FLAGS: Flags = {
    disableColors: false,
    disableGlow: false,
    disableCustomFonts: false,
    disableGlowAndColors: false,
};

const FLAG_LABELS: Record<keyof Flags, string> = {
    disableColors: 'disableColors',
    disableGlow: 'disableGlow',
    disableCustomFonts: 'disableCustomFonts',
    disableGlowAndColors: 'disableGlowAndColors (legacy)',
};

const SNAPSHOT_FLAG_SETS: Array<{ id: string; flags: Partial<Flags> }> = [
    { id: 'default', flags: {} },
    { id: 'colorsOff', flags: { disableColors: true } },
    { id: 'glowOff', flags: { disableGlow: true } },
    { id: 'legacyBothOff', flags: { disableGlowAndColors: true } },
];

const SURFACES = [
    { id: 'primary', label: 'Primary', className: 'bg-bg-primary' },
    { id: 'secondary', label: 'Secondary', className: 'bg-bg-secondary' },
    { id: 'subtle', label: 'Subtle', className: 'bg-bg-subtle' },
] as const;

type SurfaceId = (typeof SURFACES)[number]['id'];

const CUSTOM_NAME = 'custom';

const summarize = (resolution: UsernameColorResolution): string => {
    const color = resolution.hasGradient
        ? `${resolution.gradientFunction}(${resolution.gradientArgs})`
        : resolution.solidColor || 'inherit';
    const glow = resolution.hasGlow
        ? `glow ${resolution.glowColor ?? 'on'}`
        : 'no glow';
    return `${resolution.colorSource} · ${color} · ${glow}`;
};

const buildSnapshot = (): string => {
    const snapshot = USERNAME_FIXTURES.map(({ id, user, role }) => ({
        id,
        results: Object.fromEntries(
            SNAPSHOT_FLAG_SETS.map(({ id: flagId, flags }) => [
                flagId,
                {
                    ...resolveUsernameColor({ user, role, ...flags }),
                    steps: undefined,
                },
            ]),
        ),
    }));
    return JSON.stringify(snapshot, null, 2);
};

const NameCell = ({
    user,
    role,
    context,
    text,
    flags,
}: {
    user?: User;
    role?: Role;
    context: UsernameContext;
    text: string;
    flags: Flags;
}) => (
    <div
        className="flex min-h-10 min-w-0 items-center overflow-hidden"
        style={{ width: context.width }}
    >
        <StyledUserName
            className={context.className}
            disableColors={flags.disableColors}
            disableCustomFonts={flags.disableCustomFonts}
            disableGlow={flags.disableGlow}
            disableGlowAndColors={flags.disableGlowAndColors}
            role={role}
            user={user}
        >
            {text}
        </StyledUserName>
    </div>
);

const RenderGrid = ({
    rows,
    text,
    flags,
    surface,
}: {
    rows: Array<{
        key: string;
        label: string;
        fixture: UsernameFixture;
        text?: string;
    }>;
    text: string;
    flags: Flags;
    surface: string;
}) => (
    <div className="overflow-x-auto">
        <div
            className="grid min-w-max gap-x-6 gap-y-1"
            style={{
                gridTemplateColumns: `minmax(220px, auto) repeat(${USERNAME_CONTEXTS.length}, auto)`,
            }}
        >
            <Text size="xs" variant="muted">
                Case
            </Text>
            {USERNAME_CONTEXTS.map((context) => (
                <Text key={context.id} size="xs" variant="muted">
                    {context.label}
                </Text>
            ))}
            {rows.map(({ key, label, fixture, text: rowText }) => {
                const resolution = resolveUsernameColor({
                    user: fixture.user,
                    role: fixture.role,
                    ...flags,
                });
                return (
                    <div className="contents" key={key}>
                        <div className="flex max-w-72 flex-col justify-center border-t border-border-subtle py-1">
                            <Text size="sm">{label}</Text>
                            <Text
                                className="font-mono break-all"
                                size="xs"
                                variant="muted"
                            >
                                {summarize(resolution)}
                            </Text>
                        </div>
                        {USERNAME_CONTEXTS.map((context) => (
                            <div
                                className={cn(
                                    'flex items-center rounded-sm border-t border-border-subtle px-2',
                                    surface,
                                )}
                                key={context.id}
                            >
                                <NameCell
                                    context={context}
                                    flags={flags}
                                    role={fixture.role}
                                    text={rowText ?? text}
                                    user={fixture.user}
                                />
                            </div>
                        ))}
                    </div>
                );
            })}
        </div>
    </div>
);

const parseColors = (value: string): string[] =>
    value
        .split(',')
        .map((color) => color.trim())
        .filter(Boolean);

const Playground = ({
    text,
    flags,
    surface,
}: {
    text: string;
    flags: Flags;
    surface: string;
}) => {
    const [colors, setColors] = useState('#ff00ff, #00ffff');
    const [angle, setAngle] = useState(90);
    const [gradientOn, setGradientOn] = useState(true);
    const [repeating, setRepeating] = useState(false);
    const [glowOn, setGlowOn] = useState(true);
    const [glowColor, setGlowColor] = useState('#ffffff');
    const [font, setFont] = useState<UsernameFont>('default');
    const [roleColors, setRoleColors] = useState('');
    const [roleRepeat, setRoleRepeat] = useState(1);
    const [roleGlow, setRoleGlow] = useState(true);

    const fixture = useMemo((): UsernameFixture => {
        const parsedRoleColors = parseColors(roleColors);
        return {
            id: 'playground',
            label: 'Playground',
            user: {
                id: 'playground',
                username: 'playground',
                login: 'playground',
                createdAt: new Date(0),
                usernameFont: font,
                usernameGradient: {
                    enabled: gradientOn,
                    colors: parseColors(colors),
                    angle,
                    repeating,
                },
                usernameGlow: {
                    enabled: glowOn,
                    color: glowColor,
                    intensity: 1,
                },
            } as User,
            role:
                parsedRoleColors.length > 0
                    ? {
                          id: 'playground-role',
                          serverId: 'showoff',
                          name: 'Playground role',
                          color: parsedRoleColors[0] ?? null,
                          colors: parsedRoleColors,
                          gradientRepeat: roleRepeat,
                          glowEnabled: roleGlow,
                          position: 1,
                      }
                    : undefined,
        };
    }, [
        angle,
        colors,
        font,
        glowColor,
        glowOn,
        gradientOn,
        repeating,
        roleColors,
        roleGlow,
        roleRepeat,
    ]);

    const report = buildUsernameColorResolverReport({
        label: 'Showoff playground',
        renderedName: text,
        user: fixture.user,
        role: fixture.role,
        ...flags,
    });

    return (
        <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="flex flex-col gap-1">
                    <Label htmlFor="lab-colors">User colors (comma list)</Label>
                    <Input
                        id="lab-colors"
                        value={colors}
                        onChange={(e): void => setColors(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <Label htmlFor="lab-angle">Angle</Label>
                    <Input
                        id="lab-angle"
                        type="number"
                        value={angle}
                        onChange={(e): void => setAngle(Number(e.target.value))}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <Label htmlFor="lab-font">Font</Label>
                    <Select
                        id="lab-font"
                        value={font}
                        onChange={(e): void =>
                            setFont(e.target.value as UsernameFont)
                        }
                    >
                        {USERNAME_FONTS.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </Select>
                </div>
                <div className="flex flex-col gap-1">
                    <Label htmlFor="lab-glow-color">Glow color</Label>
                    <Input
                        id="lab-glow-color"
                        value={glowColor}
                        onChange={(e): void => setGlowColor(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <Label htmlFor="lab-role-colors">
                        Role colors (empty = no role)
                    </Label>
                    <Input
                        id="lab-role-colors"
                        placeholder="#99aab5"
                        value={roleColors}
                        onChange={(e): void => setRoleColors(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <Label htmlFor="lab-role-repeat">Role gradientRepeat</Label>
                    <Input
                        id="lab-role-repeat"
                        min={1}
                        type="number"
                        value={roleRepeat}
                        onChange={(e): void =>
                            setRoleRepeat(Number(e.target.value))
                        }
                    />
                </div>
            </div>
            <div className="flex flex-wrap gap-4">
                <Checkbox
                    checked={gradientOn}
                    label="User gradient enabled"
                    onCheckedChange={setGradientOn}
                />
                <Checkbox
                    checked={repeating}
                    label="Repeating"
                    onCheckedChange={setRepeating}
                />
                <Checkbox
                    checked={glowOn}
                    label="User glow enabled"
                    onCheckedChange={setGlowOn}
                />
                <Checkbox
                    checked={roleGlow}
                    label="Role glowEnabled"
                    onCheckedChange={setRoleGlow}
                />
            </div>
            <RenderGrid
                flags={flags}
                rows={[{ key: 'playground', label: 'Playground', fixture }]}
                surface={surface}
                text={text}
            />
            <TextArea
                readOnly
                aria-label="Resolver report"
                autoResize={false}
                textareaClassName="max-h-[320px] min-h-[200px] font-mono text-xs"
                value={report}
            />
        </div>
    );
};

export const UsernameRenderLab = () => {
    const [nameId, setNameId] = useState(SAMPLE_NAMES[0]!.id);
    const [customName, setCustomName] = useState('Type anything 🐾');
    const [flags, setFlags] = useState<Flags>(NO_FLAGS);
    const [surfaceId, setSurfaceId] = useState<SurfaceId>('primary');
    const [edgeFixtureId, setEdgeFixtureId] = useState('full-lux');
    const [snapshot, setSnapshot] = useState('');
    const [copied, setCopied] = useState(false);

    const text =
        nameId === CUSTOM_NAME
            ? customName
            : (SAMPLE_NAMES.find(({ id }) => id === nameId)?.text ?? '');
    const surface =
        SURFACES.find(({ id }) => id === surfaceId)?.className ??
        SURFACES[0].className;
    const edgeFixture =
        USERNAME_FIXTURES.find(({ id }) => id === edgeFixtureId) ??
        USERNAME_FIXTURES[0]!;

    const handleSnapshot = (): void => {
        const value = buildSnapshot();
        setSnapshot(value);
        void navigator.clipboard
            ?.writeText(value)
            .then((): void => setCopied(true))
            .catch((): void => setCopied(false));
    };

    return (
        <div className="flex flex-col gap-8 p-md font-sans">
            <div className="flex flex-col gap-1">
                <Link to="/showoff">← Back to showoff</Link>
                <Heading level={1} variant="section">
                    Username render lab
                </Heading>
                <Text size="sm" variant="muted">
                    Every username style case in every real call-site context.
                    Take screenshots and a resolver snapshot before touching
                    StyledUserName or the color resolver, then compare.
                </Text>
            </div>

            <div className="sticky top-0 z-dropdown rounded-lg bg-bg-primary">
                <Panel className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-end gap-4">
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="lab-name">Name text</Label>
                            <Select
                                id="lab-name"
                                value={nameId}
                                wrapperClassName="w-56"
                                onChange={(e): void =>
                                    setNameId(e.target.value)
                                }
                            >
                                {SAMPLE_NAMES.map(
                                    ({ id, label, text: sample }) => (
                                        <option key={id} value={id}>
                                            {label}: {sample}
                                        </option>
                                    ),
                                )}
                                <option value={CUSTOM_NAME}>Custom…</option>
                            </Select>
                        </div>
                        {nameId === CUSTOM_NAME ? (
                            <div className="flex flex-col gap-1">
                                <Label htmlFor="lab-custom-name">
                                    Custom name
                                </Label>
                                <Input
                                    id="lab-custom-name"
                                    maxLength={32}
                                    value={customName}
                                    onChange={(e): void =>
                                        setCustomName(e.target.value)
                                    }
                                />
                            </div>
                        ) : null}
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="lab-surface">Surface</Label>
                            <Select
                                id="lab-surface"
                                value={surfaceId}
                                wrapperClassName="w-40"
                                onChange={(e): void =>
                                    setSurfaceId(e.target.value as SurfaceId)
                                }
                            >
                                {SURFACES.map(({ id, label }) => (
                                    <option key={id} value={id}>
                                        {label}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-4">
                        {(Object.keys(FLAG_LABELS) as Array<keyof Flags>).map(
                            (flag) => (
                                <Checkbox
                                    checked={flags[flag]}
                                    key={flag}
                                    label={FLAG_LABELS[flag]}
                                    onCheckedChange={(checked): void =>
                                        setFlags((prev) => ({
                                            ...prev,
                                            [flag]: checked,
                                        }))
                                    }
                                />
                            ),
                        )}
                    </div>
                </Panel>
            </div>

            <section className="flex flex-col gap-3">
                <Heading level={2} variant="sub">
                    Style cases × contexts
                </Heading>
                <RenderGrid
                    flags={flags}
                    rows={USERNAME_FIXTURES.map((fixture) => ({
                        key: fixture.id,
                        label: fixture.label,
                        fixture,
                    }))}
                    surface={surface}
                    text={text}
                />
            </section>

            <section className="flex flex-col gap-3">
                <Heading level={2} variant="sub">
                    Edge-case names
                </Heading>
                <div className="flex flex-col gap-1">
                    <Label htmlFor="lab-edge-fixture">Style case</Label>
                    <Select
                        id="lab-edge-fixture"
                        value={edgeFixtureId}
                        wrapperClassName="w-80"
                        onChange={(e): void => setEdgeFixtureId(e.target.value)}
                    >
                        {USERNAME_FIXTURES.map(({ id, label }) => (
                            <option key={id} value={id}>
                                {label}
                            </option>
                        ))}
                    </Select>
                </div>
                <RenderGrid
                    flags={flags}
                    rows={SAMPLE_NAMES.map(({ id, label, text: sample }) => ({
                        key: id,
                        label: `${label}: ${sample}`,
                        fixture: edgeFixture,
                        text: sample,
                    }))}
                    surface={surface}
                    text={text}
                />
            </section>

            <section className="flex flex-col gap-3">
                <Heading level={2} variant="sub">
                    Fonts
                </Heading>
                <RenderGrid
                    flags={flags}
                    rows={USERNAME_FONTS.flatMap((font) => [
                        {
                            key: `${font}-plain`,
                            label: font,
                            fixture: {
                                id: `font-${font}`,
                                label: font,
                                user: {
                                    id: `font-${font}`,
                                    username: font,
                                    login: font,
                                    createdAt: new Date(0),
                                    usernameFont: font,
                                } as User,
                            },
                        },
                        {
                            key: `${font}-lux`,
                            label: `${font} + gradient + glow`,
                            fixture: {
                                id: `font-${font}-lux`,
                                label: font,
                                user: {
                                    id: `font-${font}-lux`,
                                    username: font,
                                    login: font,
                                    createdAt: new Date(0),
                                    usernameFont: font,
                                    usernameGradient: {
                                        enabled: true,
                                        colors: ['#ff00ff', '#00ffff'],
                                        angle: 45,
                                    },
                                    usernameGlow: {
                                        enabled: true,
                                        color: '#ffffff',
                                        intensity: 1,
                                    },
                                } as User,
                            },
                        },
                    ])}
                    surface={surface}
                    text={text}
                />
            </section>

            <section className="flex flex-col gap-3">
                <Heading level={2} variant="sub">
                    Playground
                </Heading>
                <Playground flags={flags} surface={surface} text={text} />
            </section>

            <section className="flex flex-col gap-3">
                <Heading level={2} variant="sub">
                    Resolver snapshot
                </Heading>
                <Text size="sm" variant="muted">
                    Resolver output for every style case under four flag sets.
                    Copy it before a change and diff it against the copy after.
                </Text>
                <div>
                    <Button onClick={handleSnapshot}>
                        {copied ? 'Copied — regenerate' : 'Generate & copy'}
                    </Button>
                </div>
                {snapshot ? (
                    <TextArea
                        readOnly
                        aria-label="Resolver snapshot"
                        autoResize={false}
                        textareaClassName="max-h-[400px] min-h-[240px] font-mono text-xs"
                        value={snapshot}
                    />
                ) : null}
            </section>
        </div>
    );
};
