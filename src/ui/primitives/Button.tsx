import React, { useLayoutEffect, useRef, useState } from 'react';

import { BouncingDots } from '@/ui/animations/BouncingDots';
import GlassSurface from '@/ui/effects/GlassSurface';
import { supportsSvgRefraction } from '@/ui/effects/glassSupport';
import { Skeleton } from '@/ui/primitives/Skeleton';

import {
    type ButtonSize,
    type ButtonVariant,
    buttonBaseStyle,
    buttonIconSizes,
    buttonSizeStyles,
    buttonSquareSizeStyles,
    buttonVariantStyles,
} from './buttonStyles';

export interface ButtonProps extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'style'
> {
    children: React.ReactNode;
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    /** Renders this button as a skeleton placeholder of the same size, disabled. */
    skeleton?: boolean;
    retainSize?: boolean;
    square?: boolean;
    fullWidth?: boolean;
    justify?: 'start' | 'center' | 'end' | 'between';
    icon?: React.ElementType;
    iconSize?: number;
    iconPosition?: 'left' | 'right';
    style?: React.CSSProperties;
}

const justifyMap: Record<string, React.CSSProperties['justifyContent']> = {
    start: 'flex-start',
    center: 'center',
    end: 'flex-end',
    between: 'space-between',
};

const glassTint = (style: React.CSSProperties): React.CSSProperties =>
    style.backgroundColor
        ? {
              ...style,
              border: 'none',
              backgroundColor: `color-mix(in srgb, ${String(style.backgroundColor)} 35%, transparent)`,
          }
        : { ...style, border: 'none' };

const ButtonComponent = ({
    children,
    variant = 'normal',
    size = 'md',
    loading,
    skeleton,
    retainSize,
    square,
    fullWidth,
    justify,
    disabled,
    icon: Icon,
    iconSize: iconSizeProp,
    iconPosition = 'left',
    style,
    onMouseEnter,
    onMouseLeave,
    ...props
}: ButtonProps & { ref?: React.Ref<HTMLButtonElement> }) => {
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [hovered, setHovered] = useState(false);
    const [dimensions, setDimensions] = useState<{
        width: number | string;
        height: number | string;
    }>({ width: 'auto', height: 'auto' });

    useLayoutEffect((): (() => void) | undefined => {
        if (!retainSize && !loading) return;

        const updateDimensions = (): void => {
            if (!buttonRef.current) return;
            const { width, height } = buttonRef.current.getBoundingClientRect();
            setDimensions((prev) => {
                if (retainSize && prev.width !== 'auto') return prev;
                if (loading && prev.width !== 'auto') return prev;
                if (prev.width === width && prev.height === height) return prev;
                return { width, height };
            });
        };

        updateDimensions();
        window.addEventListener('resize', updateDimensions);
        return (): void => {
            window.removeEventListener('resize', updateDimensions);
        };
    }, [loading, retainSize, children]);

    const iconSize = iconSizeProp ?? buttonIconSizes[size];
    const variantStyleSet = buttonVariantStyles[variant];
    const isActive = hovered && !disabled && !loading;

    const computedStyle: React.CSSProperties = {
        ...buttonBaseStyle,
        ...(variant === 'nav' ? {} : buttonSizeStyles[size]),
        ...(skeleton
            ? {}
            : __SLOP_GLASS_THEME
              ? glassTint(variantStyleSet.base)
              : variantStyleSet.base),
        ...(isActive
            ? __SLOP_GLASS_THEME
                ? glassTint(variantStyleSet.hover)
                : variantStyleSet.hover
            : {}),
        ...(__SLOP_GLASS_THEME ? { isolation: 'isolate' } : {}),
        ...(square ? buttonSquareSizeStyles[size] : {}),
        ...(fullWidth ? { width: '100%' } : {}),
        ...(justify ? { justifyContent: justifyMap[justify] } : {}),
        ...(disabled || loading
            ? { opacity: 0.5, pointerEvents: 'none', cursor: 'not-allowed' }
            : {}),
        ...((retainSize || loading) && dimensions.width !== 'auto'
            ? { width: dimensions.width, height: dimensions.height }
            : {}),
        ...(skeleton
            ? {
                  position: 'relative',
                  background: 'transparent',
                  border: 'none',
                  boxShadow: 'none',
                  pointerEvents: 'none',
              }
            : {}),
        ...style,
    };

    if (skeleton) {
        return (
            <span aria-hidden style={computedStyle} {...props}>
                <span style={{ display: 'contents', visibility: 'hidden' }}>
                    {Icon && iconPosition === 'left' ? (
                        <Icon size={iconSize} style={{ flexShrink: 0 }} />
                    ) : null}
                    {children}
                    {Icon && iconPosition === 'right' ? (
                        <Icon size={iconSize} style={{ flexShrink: 0 }} />
                    ) : null}
                </span>
                <Skeleton
                    className="absolute inset-0"
                    style={{ borderRadius: 'inherit' }}
                />
            </span>
        );
    }

    return (
        <button
            aria-busy={loading || undefined}
            disabled={loading || disabled}
            ref={buttonRef}
            style={computedStyle}
            type="button"
            onMouseEnter={(event): void => {
                setHovered(true);
                onMouseEnter?.(event);
            }}
            onMouseLeave={(event): void => {
                setHovered(false);
                onMouseLeave?.(event);
            }}
            {...props}
        >
            {__SLOP_GLASS_THEME ? (
                <GlassSurface
                    blur={4}
                    borderRadius={variant === 'nav' && !isActive ? 12 : 8}
                    borderWidth={0.35}
                    distortionScale={-70}
                    height="100%"
                    refraction={supportsSvgRefraction}
                    style={{
                        position: 'absolute',
                        inset: 0,
                        zIndex: -1,
                        pointerEvents: 'none',
                        opacity: variant === 'ghost' && !isActive ? 0 : 1,
                    }}
                    width="100%"
                />
            ) : null}
            <span style={{ display: 'contents', opacity: loading ? 0 : 1 }}>
                {Icon && iconPosition === 'left' ? (
                    <Icon size={iconSize} style={{ flexShrink: 0 }} />
                ) : null}
                {children}
                {Icon && iconPosition === 'right' ? (
                    <Icon size={iconSize} style={{ flexShrink: 0 }} />
                ) : null}
            </span>
            {loading ? (
                <span
                    style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <BouncingDots color="currentColor" size={4} />
                </span>
            ) : null}
        </button>
    );
};

export const Button = React.memo(ButtonComponent);

Button.displayName = 'Button';
