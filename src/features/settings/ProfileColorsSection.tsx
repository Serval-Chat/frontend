import { X } from 'lucide-react';

import { Button } from '@/ui/primitives/Button';
import { Heading } from '@/ui/primitives/Heading';
import { Pressable } from '@/ui/primitives/Pressable';
import { Text } from '@/ui/primitives/Text';

import { ColorPickerPopover } from './ColorPickerPopover';

type ActivePicker = {
    type: 'glow' | 'gradient' | 'profilePrimary' | 'profileAccent';
    index?: number;
} | null;

interface ProfileColorsSectionProps {
    primaryColor: string | null;
    accentColor: string | null;
    accentWithoutPrimary: boolean;
    activeColorPicker: ActivePicker;
    hexDraft: string;
    pickerRef: React.RefObject<HTMLDivElement | null>;
    triggerRef: React.MutableRefObject<HTMLButtonElement | null>;
    pickerCoords: { x: number; y: number };
    setPrimaryColor: (value: string | null) => void;
    setAccentColor: (value: string | null) => void;
    setActiveColorPicker: (value: ActivePicker) => void;
    setHexDraft: (value: string) => void;
    headingClassName?: string;
}

export const ProfileColorsSection = ({
    primaryColor,
    accentColor,
    accentWithoutPrimary,
    activeColorPicker,
    hexDraft,
    pickerRef,
    triggerRef,
    pickerCoords,
    setPrimaryColor,
    setAccentColor,
    setActiveColorPicker,
    setHexDraft,
    headingClassName,
}: ProfileColorsSectionProps): React.ReactNode => {
    const isProfilePicker =
        activeColorPicker?.type === 'profilePrimary' ||
        activeColorPicker?.type === 'profileAccent';

    const entries = [
        {
            key: 'profilePrimary' as const,
            label: 'Primary',
            value: primaryColor,
        },
        { key: 'profileAccent' as const, label: 'Accent', value: accentColor },
    ];

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <Heading className={headingClassName} level={4}>
                    Profile Colors
                </Heading>
            </div>
            <div className="glass rounded-lg border border-border-subtle bg-bg-subtle p-4">
                <div className="flex flex-wrap gap-6">
                    {entries.map(({ key, label, value }) => (
                        <div className="flex items-center gap-3" key={key}>
                            <Text
                                className="w-14 shrink-0"
                                size="sm"
                                variant="default"
                                weight="medium"
                            >
                                {label}:
                            </Text>
                            <div className="flex items-center gap-2">
                                <Pressable
                                    aria-label={`${label} color: ${value ?? 'default'}`}
                                    className="h-8 w-12 rounded border border-border-subtle transition-transform hover:scale-105"
                                    style={{
                                        backgroundColor: value ?? '#313338',
                                    }}
                                    onClick={(e): void => {
                                        triggerRef.current = e.currentTarget;
                                        setHexDraft(value ?? '#313338');
                                        setActiveColorPicker({ type: key });
                                    }}
                                />
                                {value ? (
                                    <Button
                                        aria-label={`Clear ${label.toLowerCase()} color`}
                                        size="sm"
                                        variant="ghost"
                                        onClick={(): void => {
                                            if (key === 'profilePrimary') {
                                                setPrimaryColor(null);
                                                setAccentColor(null);
                                            } else {
                                                setAccentColor(null);
                                            }
                                        }}
                                    >
                                        <X size={12} />
                                    </Button>
                                ) : null}
                            </div>
                        </div>
                    ))}
                </div>
                {activeColorPicker && isProfilePicker ? (
                    <ColorPickerPopover
                        color={
                            activeColorPicker.type === 'profilePrimary'
                                ? (primaryColor ?? '#313338')
                                : (accentColor ?? '#313338')
                        }
                        coords={pickerCoords}
                        hexDraft={hexDraft}
                        pickerRef={pickerRef}
                        onChange={(c): void => {
                            if (activeColorPicker.type === 'profilePrimary') {
                                setPrimaryColor(c);
                            } else {
                                setAccentColor(c);
                            }
                        }}
                        onClose={(): void => {
                            setActiveColorPicker(null);
                        }}
                        onHexDraftChange={setHexDraft}
                    />
                ) : null}
                {accentWithoutPrimary ? (
                    <Text as="p" className="mt-2" size="xs" variant="danger">
                        Accent color requires a primary color.
                    </Text>
                ) : null}
            </div>
        </div>
    );
};
