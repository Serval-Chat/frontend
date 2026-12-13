import { useLayoutEffect, useRef, useState } from 'react';

interface Position {
    x: number;
    y: number;
}

interface UseSmartPositionOptions {
    isOpen: boolean;
    elementRef: React.RefObject<HTMLElement | null>;
    position?: Position;
    triggerRef?: React.RefObject<HTMLElement | null>;
    padding?: number;
    offset?: number;
    placement?: 'right' | 'bottom';
}

export const useSmartPosition = ({
    isOpen,
    elementRef,
    position,
    triggerRef,
    padding = 16,
    offset = 10,
    placement = 'right',
}: UseSmartPositionOptions): Position => {
    const [coords, setCoords] = useState<Position>(position || { x: 0, y: 0 });
    // Chosen once per open: a list that shrinks while filtering would
    // otherwise fit below again and jump across the trigger.
    const openAboveRef = useRef<boolean | null>(null);

    const updatePosition = (): void => {
        if (!isOpen || !elementRef.current) return;

        const elementWidth = elementRef.current.offsetWidth;
        const elementHeight = elementRef.current.offsetHeight;
        const { innerWidth, innerHeight } = globalThis;

        let x = 0;
        let y = 0;

        if (position) {
            x = position.x;
            y = position.y;
        } else if (triggerRef?.current && placement === 'bottom') {
            const triggerRect = triggerRef.current.getBoundingClientRect();
            x = triggerRect.left;
            y = triggerRect.bottom + offset;

            const aboveY = triggerRect.top - elementHeight - offset;
            openAboveRef.current ??=
                y + elementHeight > innerHeight - padding && aboveY >= padding;
            if (openAboveRef.current) y = aboveY;
        } else if (triggerRef?.current) {
            const triggerRect = triggerRef.current.getBoundingClientRect();
            x = triggerRect.right + offset;
            y = triggerRect.top;

            // Flip if overflow right
            if (x + elementWidth > innerWidth) {
                x = triggerRect.left - elementWidth - offset;
            }
        } else {
            // Center fallback
            x = innerWidth / 2 - elementWidth / 2;
            y = innerHeight / 2 - elementHeight / 2;
        }

        // Boundary checks
        // Right edge
        if (x + elementWidth > innerWidth - padding) {
            x = innerWidth - elementWidth - padding;
        }
        // Bottom edge
        if (y + elementHeight > innerHeight - padding) {
            y = innerHeight - elementHeight - padding;
        }
        // Left edge
        if (x < padding) x = padding;
        // Top edge
        if (y < padding) y = padding;

        setCoords((prev): Position => {
            if (prev.x === x && prev.y === y) return prev;
            return { x, y };
        });
    };

    const updatePositionRef = useRef(updatePosition);
    useLayoutEffect(() => {
        updatePositionRef.current = updatePosition;
    });

    useLayoutEffect(() => {
        if (!isOpen) openAboveRef.current = null;
    }, [isOpen]);

    useLayoutEffect((): (() => void) | undefined => {
        if (isOpen) {
            updatePositionRef.current();

            const resizeHandler = (): void => {
                updatePositionRef.current();
            };
            const scrollHandler = (): void => {
                updatePositionRef.current();
            };

            window.addEventListener('resize', resizeHandler);
            window.addEventListener('scroll', scrollHandler, true);

            let resizeObserver: ResizeObserver | null = null;
            if (elementRef.current) {
                resizeObserver = new ResizeObserver((): void => {
                    updatePositionRef.current();
                });
                resizeObserver.observe(elementRef.current);
            }

            return (): void => {
                window.removeEventListener('resize', resizeHandler);
                window.removeEventListener('scroll', scrollHandler, true);
                if (resizeObserver) {
                    resizeObserver.disconnect();
                }
            };
        }
        return undefined;
    }, [isOpen, elementRef]);

    return coords;
};
