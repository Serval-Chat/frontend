import React, { useEffect } from 'react';

import type { Role } from '@/api/servers/servers.types';
import { USERNAME_FONTS, type User } from '@/api/users/users.types';
import { Text } from '@/ui/primitives/Text';
import { resolveApiUrl } from '@/utils/apiUrl';
import { cn } from '@/utils/cn';
import { resolveUsernameColor } from '@/utils/usernameColorResolver';

interface StyledUserNameProps {
    user?: User;
    role?: Role;
    children: React.ReactNode;
    className?: string;
    disableCustomFonts?: boolean;
    glowIntensity?: number;
    disableGlowAndColors?: boolean; // legacy
    disableColors?: boolean;
    disableGlow?: boolean;
    showIcon?: boolean;
    iconRole?: Role;
}

const glowIntensity = 0.7;

const GLOW_LAYERS = [
    { blur: 1, brightness: 1, opacity: 0.8, maxOpacity: 1, z: 'sm' },
    {
        blur: 2.5,
        brightness: 0.8,
        opacity: 0.6,
        maxOpacity: 0.9,
        z: 'md',
    },
    {
        blur: 4,
        brightness: 0.5,
        opacity: 0.4,
        maxOpacity: 0.8,
        z: 'lg',
    },
];

const loadedUsernameFonts = new Set<string>();

const loadUsernameFont = (font: string): void => {
    const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font).replaceAll('%20', '+')}&display=swap`;

    if (loadedUsernameFonts.has(href)) return;

    loadedUsernameFonts.add(href);

    if (typeof document === 'undefined') return;
    if (document.querySelector(`link[data-username-font][href="${href}"]`)) {
        return;
    }

    const link = document.createElement('link');
    link.dataset.usernameFont = 'true';
    link.rel = 'stylesheet';
    link.href = href;
    document.head.append(link);
};

export const StyledUserName = React.memo(
    ({
        user,
        role,
        children,
        className,
        disableCustomFonts,
        disableGlowAndColors,
        disableColors,
        disableGlow,
        showIcon = false,
        iconRole,
    }: StyledUserNameProps) => {
        let usernameFont = disableCustomFonts ? undefined : user?.usernameFont;

        if (usernameFont && !USERNAME_FONTS.includes(usernameFont)) {
            usernameFont = undefined;
        }

        useEffect((): void => {
            if (usernameFont && usernameFont !== 'default') {
                loadUsernameFont(usernameFont);
            }
        }, [usernameFont]);

        if (!user && !role) {
            return (
                <Text className={cn('truncate text-sm font-medium', className)}>
                    {children}
                </Text>
            );
        }

        const {
            gradientFunction,
            gradientArgs,
            hasGradient,
            solidColor,
            hasGlow,
            glowColor,
        } = resolveUsernameColor({
            user,
            role,
            disableGlowAndColors,
            disableColors,
            disableGlow,
        });

        const containerStyle: React.CSSProperties = {
            fontFamily:
                usernameFont && usernameFont !== 'default'
                    ? usernameFont
                    : undefined,
            color: !hasGradient && solidColor ? solidColor : undefined,
            ...(hasGradient && {
                backgroundImage: `${gradientFunction}(${gradientArgs})`,
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                color: 'transparent',
                WebkitTextFillColor: 'transparent',
            }),
            ...(hasGlow && {
                textShadow: hasGradient
                    ? undefined
                    : `0 0 ${1.5 * glowIntensity}px ${solidColor || 'currentColor'}`,
            }),
        };

        const textFillStyle: React.CSSProperties = hasGradient
            ? {
                  backgroundImage: `${gradientFunction}(${gradientArgs})`,
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  color: 'transparent',
                  WebkitTextFillColor: 'transparent',
              }
            : { color: solidColor || undefined };

        const glowFillStyle: React.CSSProperties = hasGradient
            ? textFillStyle
            : { color: glowColor || undefined };

        const renderStyledText = (text: string): React.ReactNode => (
            <Text
                className="relative isolate min-w-0 truncate"
                // Keeps repeated spaces visible in names.
                style={{ ...textFillStyle, whiteSpace: 'pre' }}
            >
                {hasGlow
                    ? GLOW_LAYERS.map((layer) => (
                          <Text
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 truncate select-none"
                              key={layer.z}
                              style={{
                                  ...glowFillStyle,
                                  whiteSpace: 'pre',
                                  filter: `blur(${layer.blur * glowIntensity}px) brightness(${1 + glowIntensity * layer.brightness})`,
                                  opacity: Math.min(
                                      layer.maxOpacity,
                                      layer.opacity + glowIntensity * 0.2,
                                  ),
                                  zIndex: `var(--z-index-effect-${layer.z})`,
                              }}
                          >
                              {text}
                          </Text>
                      ))
                    : null}
                {text}
            </Text>
        );

        const content =
            typeof children === 'string' ? (
                renderStyledText(children)
            ) : Array.isArray(children) &&
              children.length === 1 &&
              typeof children[0] === 'string' ? (
                renderStyledText(children[0])
            ) : (
                <Text className="min-w-0 truncate">{children}</Text>
            );

        return (
            <Text
                className={cn(
                    'inline-flex w-fit items-center truncate text-sm font-medium',
                    className,
                )}
                style={containerStyle}
            >
                {content}
                {showIcon && (iconRole?.icon || role?.icon) ? (
                    <img
                        alt=""
                        className="ml-1.5 h-4 w-4 shrink-0 object-contain"
                        src={
                            resolveApiUrl(
                                `/api/v1/servers/${(iconRole || role!).serverId}/roles/icon/${iconRole?.icon || role?.icon}`,
                            ) || ''
                        }
                    />
                ) : null}
            </Text>
        );
    },
);

StyledUserName.displayName = 'StyledUserName';
