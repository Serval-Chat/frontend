import { useMemo, useSyncExternalStore } from 'react';

import { useHoverWithin } from '@/hooks/useHoverWithin';
import { useLimitedAnimations } from '@/providers/limitedAnimationsContext';

const subscribeToWindowFocus = (onChange: () => void): (() => void) => {
    window.addEventListener('focus', onChange);
    window.addEventListener('blur', onChange);
    return (): void => {
        window.removeEventListener('focus', onChange);
        window.removeEventListener('blur', onChange);
    };
};

const getWindowFocused = (): boolean => document.hasFocus();

export const useEmojiAnimationPaused = (
    anchor: HTMLElement | null,
): boolean => {
    const limitedAnimations = useLimitedAnimations();
    const windowFocused = useSyncExternalStore(
        subscribeToWindowFocus,
        getWindowFocused,
    );
    const rowRef = useMemo(
        () => ({
            current: anchor?.closest<HTMLElement>('[id^="message-"]') ?? null,
        }),
        [anchor],
    );
    const rowHovered = useHoverWithin(rowRef);
    return limitedAnimations || !windowFocused || rowHovered === false;
};
