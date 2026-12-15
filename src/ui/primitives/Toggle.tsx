import React from 'react';

import { Skeleton } from '@/ui/primitives/Skeleton';
import { colors, fontSize, radius } from '@/ui/theme';

export interface ToggleProps extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'type' | 'style'
> {
    ref?: React.Ref<HTMLInputElement>;
    label?: string;
    onCheckedChange?: (checked: boolean) => void;
    style?: React.CSSProperties;
    /** Renders this toggle as a skeleton placeholder of the same size. */
    skeleton?: boolean;
}

const labelBaseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
};

const trackBaseStyle: React.CSSProperties = {
    position: 'relative',
    display: 'inline-flex',
    height: '1.5rem',
    width: '2.75rem',
    alignItems: 'center',
    borderRadius: radius.full,
    transition: 'background-color 0.2s',
    flexShrink: 0,
    ...(__SLOP_GLASS_THEME
        ? {
              transition: 'background-color 0.2s, box-shadow 0.2s',
              backdropFilter: 'blur(10px) saturate(1.6)',
          }
        : {}),
};

const inputStyle: React.CSSProperties = {
    position: 'absolute',
    width: '1px',
    height: '1px',
    padding: 0,
    margin: '-1px',
    overflow: 'hidden',
    clip: 'rect(0,0,0,0)',
    whiteSpace: 'nowrap',
    border: 0,
};

const thumbBaseStyle: React.CSSProperties = {
    display: 'inline-block',
    height: '1.25rem',
    width: '1.25rem',
    borderRadius: radius.full,
    ...(__SLOP_GLASS_THEME
        ? {
              background:
                  'radial-gradient(circle at 35% 30%, #fff 0%, rgb(255 255 255 / 0.85) 35%, rgb(255 255 255 / 0.55) 100%)',
              boxShadow:
                  'inset 0 -2px 3px rgb(0 0 0 / 0.12), inset 0 1px 1px #fff, 0 2px 6px rgb(0 0 0 / 0.35)',
          }
        : {
              backgroundColor: colors.white,
              boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.3)',
          }),
    transition: 'transform 0.2s',
    flexShrink: 0,
};

export const Toggle = ({
    disabled,
    checked,
    label,
    onCheckedChange,
    onChange,
    style,
    ref,
    skeleton,
    ...props
}: ToggleProps) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
        onChange?.(e);
        onCheckedChange?.(e.target.checked);
    };

    if (skeleton) {
        return (
            <span aria-hidden style={{ ...labelBaseStyle, ...style }}>
                <Skeleton className="rounded-full" style={trackBaseStyle} />
                {label ? (
                    <Skeleton
                        className="h-[1em] w-16"
                        style={{ fontSize: fontSize.sm }}
                        variant="text"
                    />
                ) : null}
            </span>
        );
    }

    return (
        <label
            style={{
                ...labelBaseStyle,
                cursor: disabled ? 'not-allowed' : 'pointer',
                ...style,
            }}
        >
            <span
                style={{
                    ...trackBaseStyle,
                    ...(__SLOP_GLASS_THEME
                        ? {
                              backgroundColor: checked
                                  ? `color-mix(in srgb, ${colors.primary} 60%, transparent)`
                                  : 'hsl(0 0% 100% / 0.06)',
                              boxShadow: checked
                                  ? `inset 0 1px 0 hsl(0 0% 100% / 0.3), inset 0 0 0 1px hsl(0 0% 100% / 0.15), 0 0 14px color-mix(in srgb, ${colors.primary} 45%, transparent)`
                                  : 'inset 0 1px 3px rgb(0 0 0 / 0.35), inset 0 0 0 1px hsl(0 0% 100% / 0.1)',
                          }
                        : {
                              backgroundColor: checked
                                  ? colors.primary
                                  : colors.bgSecondary,
                          }),
                    opacity: disabled ? 0.5 : 1,
                    cursor: disabled ? 'not-allowed' : 'pointer',
                }}
            >
                <input
                    checked={checked}
                    disabled={disabled}
                    ref={ref}
                    style={inputStyle}
                    type="checkbox"
                    onChange={handleChange}
                    {...props}
                />
                <span
                    style={{
                        ...thumbBaseStyle,
                        transform: `translateX(${checked ? '1.375rem' : '0.125rem'})`,
                    }}
                />
            </span>
            {label ? (
                <span
                    style={{
                        fontSize: fontSize.sm,
                        color: colors.foreground,
                        opacity: disabled ? 0.5 : 1,
                    }}
                >
                    {label}
                </span>
            ) : null}
        </label>
    );
};

Toggle.displayName = 'Toggle';
