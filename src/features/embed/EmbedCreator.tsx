import React, { type ReactNode, useEffect, useState } from 'react';

import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';

import type {
    Embed,
    EmbedField,
    MessagePayload,
    PollAnswer,
} from '@/types/embed';
import { Button } from '@/ui/primitives/Button';
import { CopyTextArea } from '@/ui/primitives/CopyInput';
import { Input } from '@/ui/primitives/Input';
import { Pressable } from '@/ui/primitives/Pressable';
import { Text } from '@/ui/primitives/Text';
import { TextArea } from '@/ui/primitives/TextArea';
import { Toggle } from '@/ui/primitives/Toggle';
import { cn } from '@/utils/cn';
import { cssTokenToHex } from '@/utils/cssColor';

const hexToDecimal = (hex: string): number =>
    Number.parseInt(hex.replace('#', ''), 16);

const decimalToHex = (n: number): string =>
    `#${n.toString(16).padStart(6, '0')}`;

// Resolves --color-primary, the same token the embed bar renders with, so
// swatch and bar can't disagree.
const resolveInProbe = (token: string): string => {
    const probe = document.createElement('span');
    probe.style.color = token;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
};

const themePrimaryHex = (): string =>
    cssTokenToHex(
        getComputedStyle(document.documentElement).getPropertyValue(
            '--color-primary',
        ),
        resolveInProbe,
    );

const cloneEmbeds = (embeds: Embed[]): Embed[] => structuredClone(embeds);

interface SectionProps {
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
    badge?: string | number;
}

const Section = ({
    title,
    children,
    defaultOpen = true,
    badge,
}: SectionProps): ReactNode => {
    const [open, setOpen] = useState(defaultOpen);

    return (
        <div className="rounded-lg border border-border-subtle">
            <Pressable
                className="flex w-full items-center justify-between px-4 py-3 text-left"
                onClick={(): void => {
                    setOpen((o): boolean => !o);
                }}
            >
                <Text
                    className="flex items-center gap-2"
                    size="sm"
                    variant="default"
                    weight="semibold"
                >
                    {title}
                    {badge === undefined ? null : (
                        <Text
                            className="rounded-full bg-bg-secondary px-2 py-0.5"
                            size="xs"
                            variant="muted"
                        >
                            {badge}
                        </Text>
                    )}
                </Text>
                {open ? (
                    <ChevronUp className="text-muted-foreground" size={16} />
                ) : (
                    <ChevronDown className="text-muted-foreground" size={16} />
                )}
            </Pressable>

            {open ? (
                <div className="border-t border-border-subtle px-4 pt-3 pb-4">
                    {children}
                </div>
            ) : null}
        </div>
    );
};

interface FieldProps {
    label: string;
    hint?: string;
    children: React.ReactNode;
    className?: string;
}

const Field = ({ label, hint, children, className }: FieldProps): ReactNode => (
    <div className={cn('flex flex-col gap-1', className)}>
        <Text as="label" className="flex flex-col gap-1">
            <Text
                size="xs"
                tracking="wide"
                transform="uppercase"
                variant="muted"
                weight="semibold"
            >
                {label}
            </Text>
            {children}
        </Text>
        {hint ? (
            <Text as="p" size="xs" variant="muted">
                {hint}
            </Text>
        ) : null}
    </div>
);

interface FieldsEditorProps {
    fields: EmbedField[];
    onChange: (fields: EmbedField[]) => void;
}

const FieldsEditor = ({ fields, onChange }: FieldsEditorProps): ReactNode => {
    const update = (idx: number, patch: Partial<EmbedField>): void => {
        const next = fields.map(
            (f, i): EmbedField => (i === idx ? { ...f, ...patch } : f),
        );
        onChange(next);
    };

    const remove = (idx: number): void => {
        onChange(fields.filter((_, i): boolean => i !== idx));
    };

    const add = (): void => {
        if (fields.length >= 25) return;
        onChange([
            ...fields,
            { name: 'Field name', value: 'Field value', inline: false },
        ]);
    };

    return (
        <div className="flex flex-col gap-3">
            {fields.map((field, idx) => (
                <div
                    className="glass rounded-md border border-border-subtle bg-bg-subtle p-3"
                    // eslint-disable-next-line react/no-array-index-key
                    key={`field-${idx}-${field.name?.slice(0, 10)}`}
                >
                    <div className="mb-2 flex items-center justify-between">
                        <Text size="xs" variant="muted" weight="semibold">
                            Field {idx + 1}
                        </Text>
                        <Pressable
                            aria-label={`Remove field ${idx + 1}`}
                            className="text-muted-foreground transition-colors hover:text-danger"
                            onClick={(): void => {
                                remove(idx);
                            }}
                        >
                            <Trash2 size={14} />
                        </Pressable>
                    </div>
                    <div className="flex flex-col gap-2">
                        <Field label="Name">
                            <Input
                                placeholder="Field name"
                                value={field.name}
                                onChange={(e): void => {
                                    update(idx, { name: e.target.value });
                                }}
                            />
                        </Field>
                        <Field label="Value">
                            <TextArea
                                placeholder="Field value"
                                value={field.value}
                                onChange={(e): void => {
                                    update(idx, { value: e.target.value });
                                }}
                            />
                        </Field>
                        <Toggle
                            checked={field.inline ?? false}
                            label="Inline"
                            onCheckedChange={(checked): void => {
                                update(idx, { inline: checked });
                            }}
                        />
                    </div>
                </div>
            ))}

            <Button
                className="w-full"
                disabled={fields.length >= 25}
                size="sm"
                variant="normal"
                onClick={add}
            >
                <Plus size={14} />
                Add field {fields.length}/25
            </Button>
        </div>
    );
};

interface EmbedEditorProps {
    embed: Embed;
    index: number;
    primaryHex: string;
    total: number;
    onChange: (embed: Embed) => void;
    onRemove: () => void;
}

const EmbedEditor = ({
    embed,
    index,
    primaryHex,
    total,
    onChange,
    onRemove,
}: EmbedEditorProps): ReactNode => {
    const set = <K extends keyof Embed>(key: K, value: Embed[K]): void => {
        onChange({ ...embed, [key]: value });
    };

    const setAuthor = (
        key: keyof NonNullable<Embed['author']>,
        val: string,
    ): void => {
        onChange({
            ...embed,
            author: { name: '', ...embed.author, [key]: val },
        });
    };

    const setFooter = (
        key: keyof NonNullable<Embed['footer']>,
        val: string,
    ): void => {
        onChange({
            ...embed,
            footer: { text: '', ...embed.footer, [key]: val },
        });
    };

    return (
        <Section
            badge={total > 1 ? `${index + 1}/${total}` : undefined}
            defaultOpen={index === 0}
            title={`Embed ${index + 1}${embed.title ? ` - ${embed.title}` : ''}`}
        >
            <div className="flex flex-col gap-4">
                {/* Basic */}
                <div className="flex flex-col gap-3">
                    <div className="flex gap-3">
                        <Field className="flex-1" label="Title">
                            <Input
                                maxLength={256}
                                placeholder="Embed title"
                                value={embed.title ?? ''}
                                onChange={(e): void => {
                                    set('title', e.target.value || undefined);
                                }}
                            />
                        </Field>
                        <Field label="Color">
                            <div className="flex h-10 items-center gap-2">
                                {/* eslint-disable-next-line no-ui/no-raw-controls-outside-primitives -- native color swatch; Input's wrapper and inline styles would restyle it */}
                                <input
                                    aria-label="Embed color"
                                    className="h-8 w-10 cursor-pointer rounded border border-border-subtle bg-transparent"
                                    type="color"
                                    value={
                                        embed.color === undefined
                                            ? primaryHex
                                            : decimalToHex(embed.color)
                                    }
                                    onChange={(e): void => {
                                        set(
                                            'color',
                                            hexToDecimal(e.target.value),
                                        );
                                    }}
                                />
                                <Pressable
                                    className="text-xs text-muted-foreground hover:text-foreground"
                                    title="Remove color"
                                    onClick={(): void => {
                                        set('color', undefined);
                                    }}
                                >
                                    ✕
                                </Pressable>
                            </div>
                        </Field>
                    </div>

                    <Field hint="Makes the title a clickable link" label="URL">
                        <Input
                            placeholder="https://example.com"
                            type="url"
                            value={embed.url ?? ''}
                            onChange={(e): void => {
                                set('url', e.target.value || undefined);
                            }}
                        />
                    </Field>

                    <Field label="Description">
                        <TextArea
                            maxLength={4096}
                            placeholder="Embed description (markdown supported)"
                            value={embed.description ?? ''}
                            onChange={(e): void => {
                                set('description', e.target.value || undefined);
                            }}
                        />
                    </Field>
                </div>

                {/* Author */}
                <Section defaultOpen={false} title="Author">
                    <div className="flex flex-col gap-3">
                        <Field label="Name">
                            <Input
                                maxLength={256}
                                placeholder="Author name"
                                value={embed.author?.name ?? ''}
                                onChange={(e): void => {
                                    setAuthor('name', e.target.value);
                                }}
                            />
                        </Field>
                        <Field label="URL">
                            <Input
                                placeholder="https://example.com"
                                type="url"
                                value={embed.author?.url ?? ''}
                                onChange={(e): void => {
                                    setAuthor('url', e.target.value);
                                }}
                            />
                        </Field>
                        <Field label="Icon URL">
                            <Input
                                placeholder="https://example.com/icon.png"
                                type="url"
                                value={embed.author?.icon_url ?? ''}
                                onChange={(e): void => {
                                    setAuthor('icon_url', e.target.value);
                                }}
                            />
                        </Field>
                    </div>
                </Section>

                {/* Footer */}
                <Section defaultOpen={false} title="Footer">
                    <div className="flex flex-col gap-3">
                        <Field label="Text">
                            <Input
                                maxLength={2048}
                                placeholder="Footer text"
                                value={embed.footer?.text ?? ''}
                                onChange={(e): void => {
                                    setFooter('text', e.target.value);
                                }}
                            />
                        </Field>
                        <Field label="Icon URL">
                            <Input
                                placeholder="https://example.com/icon.png"
                                type="url"
                                value={embed.footer?.icon_url ?? ''}
                                onChange={(e): void => {
                                    setFooter('icon_url', e.target.value);
                                }}
                            />
                        </Field>
                        <Field label="Timestamp">
                            <Input
                                type="datetime-local"
                                value={
                                    embed.timestamp
                                        ? embed.timestamp.slice(0, 16)
                                        : ''
                                }
                                onChange={(e): void => {
                                    set(
                                        'timestamp',
                                        e.target.value
                                            ? new Date(
                                                  e.target.value,
                                              ).toISOString()
                                            : undefined,
                                    );
                                }}
                            />
                        </Field>
                    </div>
                </Section>

                {/* Media */}
                <Section defaultOpen={false} title="Media">
                    <div className="flex flex-col gap-3">
                        <Field
                            hint="Small image in the top-right corner"
                            label="Thumbnail URL"
                        >
                            <Input
                                placeholder="https://example.com/thumbnail.png"
                                type="url"
                                value={embed.thumbnail?.url ?? ''}
                                onChange={(e): void => {
                                    set(
                                        'thumbnail',
                                        e.target.value
                                            ? { url: e.target.value }
                                            : undefined,
                                    );
                                }}
                            />
                        </Field>
                        <Field
                            hint="Large image below the description"
                            label="Image URL"
                        >
                            <Input
                                placeholder="https://example.com/image.png"
                                type="url"
                                value={embed.image?.url ?? ''}
                                onChange={(e): void => {
                                    set(
                                        'image',
                                        e.target.value
                                            ? { url: e.target.value }
                                            : undefined,
                                    );
                                }}
                            />
                        </Field>
                    </div>
                </Section>

                {/* Fields */}
                <Section
                    badge={embed.fields?.length ?? 0}
                    defaultOpen={false}
                    title="Fields"
                >
                    <FieldsEditor
                        fields={embed.fields ?? []}
                        onChange={(fields): void => {
                            set(
                                'fields',
                                fields.length > 0 ? fields : undefined,
                            );
                        }}
                    />
                </Section>

                {total > 1 ? (
                    <Button
                        className="mt-1 w-full"
                        size="sm"
                        variant="danger"
                        onClick={onRemove}
                    >
                        <Trash2 size={14} />
                        Remove embed {index + 1}
                    </Button>
                ) : null}
            </div>
        </Section>
    );
};

interface PollEditorProps {
    answers: PollAnswer[];
    onChange: (answers: PollAnswer[]) => void;
}

const PollAnswersEditor = ({
    answers,
    onChange,
}: PollEditorProps): ReactNode => {
    const update = (idx: number, text: string): void => {
        onChange(
            answers.map((a, i): PollAnswer => (i === idx ? { ...a, text } : a)),
        );
    };
    const remove = (idx: number): void => {
        onChange(answers.filter((_, i): boolean => i !== idx));
    };
    const add = (): void => {
        if (answers.length >= 10) return;
        onChange([...answers, { text: '' }]);
    };

    return (
        <div className="flex flex-col gap-2">
            {answers.map((answer, idx) => (
                <div
                    className="flex items-center gap-2"
                    // eslint-disable-next-line react/no-array-index-key
                    key={`answer-${idx}-${answer.text?.slice(0, 10)}`}
                >
                    <Input
                        placeholder={`Answer ${idx + 1}`}
                        value={answer.text}
                        onChange={(e): void => {
                            update(idx, e.target.value);
                        }}
                    />
                    <Pressable
                        aria-label={`Remove answer ${idx + 1}`}
                        className="shrink-0 text-muted-foreground transition-colors hover:text-danger"
                        onClick={(): void => {
                            remove(idx);
                        }}
                    >
                        <Trash2 size={14} />
                    </Pressable>
                </div>
            ))}
            <Button
                className="w-full"
                disabled={answers.length >= 10}
                size="sm"
                variant="normal"
                onClick={add}
            >
                <Plus size={14} />
                Add answer {answers.length}/10
            </Button>
        </div>
    );
};

export interface EmbedCreatorProps {
    value: MessagePayload;
    onChange: (payload: MessagePayload) => void;
}

export const EmbedCreator = ({
    value,
    onChange,
}: EmbedCreatorProps): ReactNode => {
    const [primaryHex, setPrimaryHex] = useState(themePrimaryHex);
    useEffect((): (() => void) => {
        // A theme switch always mutates <html> (theme class, custom-theme
        // scope attr) and may rewrite the custom-theme <style> in head. The
        // callback runs after those mutations, so it resolves the new theme;
        // a render-phase read would still see the old one.
        const observer = new MutationObserver((): void => {
            setPrimaryHex(themePrimaryHex());
        });
        observer.observe(document.documentElement, { attributes: true });
        observer.observe(document.head, { childList: true, subtree: true });
        return (): void => observer.disconnect();
    }, []);

    const set = <K extends keyof MessagePayload>(
        key: K,
        val: MessagePayload[K],
    ): void => {
        onChange({ ...value, [key]: val });
    };

    const addEmbed = (): void => {
        if ((value.embeds?.length ?? 0) >= 10) return;
        set('embeds', [...(value.embeds ?? []), { type: 'rich' as const }]);
    };

    const updateEmbed = (idx: number, embed: Embed): void => {
        const next = cloneEmbeds(value.embeds ?? []);
        next[idx] = embed;
        set('embeds', next);
    };

    const removeEmbed = (idx: number): void => {
        set(
            'embeds',
            (value.embeds ?? []).filter((_, i): boolean => i !== idx),
        );
    };

    const hasPoll = Boolean(value.poll);
    const togglePoll = (enabled: boolean): void => {
        if (enabled) {
            set('poll', {
                question: '',
                answers: [{ text: '' }, { text: '' }],
                duration: 24,
            });
        } else {
            const next = { ...value };
            delete next.poll;
            onChange(next);
        }
    };

    const json = JSON.stringify(value, null, 2);

    return (
        <div className="flex flex-col gap-4">
            <Section title="Message">
                <div className="flex flex-col gap-3">
                    <Field
                        hint="Plain text that appears above embeds"
                        label="Content"
                    >
                        <TextArea
                            maxLength={Number(
                                import.meta.env.VITE_MAX_MESSAGE_LENGTH || 2000,
                            )}
                            placeholder="Message content…"
                            value={value.content ?? ''}
                            onChange={(e): void => {
                                set('content', e.target.value || undefined);
                            }}
                        />
                    </Field>
                    <div className="flex gap-6">
                        <Toggle
                            checked={value.tts ?? false}
                            label="TTS"
                            onCheckedChange={(v): void => {
                                set('tts', v || undefined);
                            }}
                        />
                        <Toggle
                            checked={value.suppress_embeds ?? false}
                            label="Suppress embeds"
                            onCheckedChange={(v): void => {
                                set('suppress_embeds', v || undefined);
                            }}
                        />
                        <Toggle
                            checked={value.ephemeral ?? false}
                            label="Ephemeral"
                            onCheckedChange={(v): void => {
                                set('ephemeral', v || undefined);
                            }}
                        />
                    </div>
                </div>
            </Section>

            <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                    <Text as="p" size="sm" variant="default" weight="semibold">
                        Embeds{' '}
                        <Text variant="muted">
                            ({value.embeds?.length ?? 0}/10)
                        </Text>
                    </Text>
                    <Button
                        disabled={(value.embeds?.length ?? 0) >= 10}
                        size="sm"
                        variant="primary"
                        onClick={addEmbed}
                    >
                        <Plus size={14} />
                        Add embed
                    </Button>
                </div>

                {value.embeds?.map((embed, idx) => (
                    <EmbedEditor
                        embed={embed}
                        index={idx}
                        // eslint-disable-next-line react/no-array-index-key
                        key={`embed-${idx}-${embed.title?.slice(0, 10)}`}
                        primaryHex={primaryHex}
                        total={value.embeds?.length ?? 1}
                        onChange={(e): void => {
                            updateEmbed(idx, e);
                        }}
                        onRemove={(): void => {
                            removeEmbed(idx);
                        }}
                    />
                ))}

                {!value.embeds || value.embeds.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border-subtle py-6 text-center text-sm text-muted-foreground">
                        No embeds yet. Click &ldquo;Add embed&rdquo; to get
                        started.
                    </div>
                ) : null}
            </div>

            <Section defaultOpen={false} title="Poll">
                <div className="flex flex-col gap-3">
                    <Toggle
                        checked={hasPoll}
                        label="Include a poll"
                        onCheckedChange={togglePoll}
                    />

                    {hasPoll && value.poll ? (
                        <>
                            <Field label="Question">
                                <Input
                                    placeholder="What do you think?"
                                    value={value.poll.question}
                                    onChange={(e): void => {
                                        set('poll', {
                                            ...value.poll!,
                                            question: e.target.value,
                                        });
                                    }}
                                />
                            </Field>
                            <Field label="Answers">
                                <PollAnswersEditor
                                    answers={value.poll.answers}
                                    onChange={(answers): void => {
                                        set('poll', {
                                            ...value.poll!,
                                            answers,
                                        });
                                    }}
                                />
                            </Field>
                            <div className="flex gap-4">
                                <Field
                                    className="flex-1"
                                    label="Duration (hours)"
                                >
                                    <Input
                                        min={1}
                                        type="number"
                                        value={value.poll.duration}
                                        onChange={(e): void => {
                                            set('poll', {
                                                ...value.poll!,
                                                duration: Number(
                                                    e.target.value,
                                                ),
                                            });
                                        }}
                                    />
                                </Field>
                                <Field
                                    className="flex items-end pb-1"
                                    label="Multi-select"
                                >
                                    <Toggle
                                        checked={
                                            value.poll.allow_multiselect ??
                                            false
                                        }
                                        label=""
                                        onCheckedChange={(v): void => {
                                            set('poll', {
                                                ...value.poll!,
                                                allow_multiselect:
                                                    v || undefined,
                                            });
                                        }}
                                    />
                                </Field>
                            </div>
                        </>
                    ) : null}
                </div>
            </Section>

            <Section defaultOpen={false} title="JSON output">
                <CopyTextArea
                    readOnly
                    aria-label="JSON output"
                    className="custom-scrollbar glass w-full resize-none rounded-md border border-border-subtle bg-bg-subtle px-3 py-2 font-mono text-xs text-foreground"
                    copyLabel="Copy JSON"
                    rows={14}
                    value={json}
                />
            </Section>
        </div>
    );
};
