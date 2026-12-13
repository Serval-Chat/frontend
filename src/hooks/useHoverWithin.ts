import { type RefObject, useCallback, useSyncExternalStore } from 'react';

const HOVER_EVENTS = ['mouseenter', 'mouseleave'] as const;
const FOCUS_EVENTS = ['focusin', 'focusout'] as const;

export const useHoverWithin = (
    targetRef: RefObject<HTMLElement | null>,
    { includeFocus = false }: { includeFocus?: boolean } = {},
): boolean | null => {
    const subscribe = useCallback(
        (onChange: () => void): (() => void) => {
            const target = targetRef.current;
            if (!target) return (): void => undefined;
            const events = includeFocus
                ? [...HOVER_EVENTS, ...FOCUS_EVENTS]
                : HOVER_EVENTS;
            for (const event of events)
                target.addEventListener(event, onChange);
            return (): void => {
                for (const event of events) {
                    target.removeEventListener(event, onChange);
                }
            };
        },
        [targetRef, includeFocus],
    );
    return useSyncExternalStore(subscribe, (): boolean | null => {
        const target = targetRef.current;
        if (!target) return null;
        return (
            target.matches(':hover') ||
            (includeFocus && target.matches(':focus-within'))
        );
    });
};
