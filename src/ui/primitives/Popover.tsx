import React, { useEffect, useLayoutEffect, useRef } from 'react';

import { AnimatePresence, m } from 'framer-motion';
import { createPortal } from 'react-dom';

import { useSmartPosition } from '@/hooks/useSmartPosition';
import { GlassLens } from '@/ui/effects/GlassLens';
import { cn } from '@/utils/cn';

import { useEscapeToClose } from './useEscapeToClose';

interface PopoverProps {
    isOpen: boolean;
    onClose: () => void;
    triggerRef: React.RefObject<HTMLElement | null>;
    children: React.ReactNode;
    className?: string;
    offset?: number;
    padding?: number;
    disableClickOutside?: boolean;
    placement?: 'right' | 'bottom';
}

export const Popover = ({
    isOpen,
    onClose,
    triggerRef,
    children,
    className,
    offset = 12,
    padding = 16,
    disableClickOutside = false,
    placement,
}: PopoverProps): React.ReactPortal => {
    const popoverRef = useRef<HTMLDivElement>(null);
    const onCloseRef = useRef(onClose);
    useLayoutEffect(() => {
        onCloseRef.current = onClose;
    });

    useEscapeToClose(isOpen, onClose);

    const coords = useSmartPosition({
        isOpen,
        elementRef: popoverRef,
        triggerRef,
        offset,
        padding,
        placement,
    });

    useEffect((): (() => void) => {
        const handleClickOutside = (event: MouseEvent): void => {
            if (disableClickOutside) return;
            if (
                isOpen &&
                popoverRef.current &&
                !popoverRef.current.contains(event.target as Node) &&
                triggerRef.current &&
                !triggerRef.current.contains(event.target as Node)
            ) {
                onCloseRef.current();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return (): void => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, triggerRef, disableClickOutside]);

    return createPortal(
        <AnimatePresence>
            {isOpen ? (
                <m.div
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    className={cn(
                        'glass glass-lens-host fixed z-[var(--z-index-popover)] overflow-hidden rounded-xl border border-border-subtle bg-background shadow-2xl backdrop-blur-md',
                        className,
                    )}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    ref={popoverRef}
                    style={{
                        top: coords.y,
                        left: coords.x,
                    }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    onClick={(e): void => {
                        e.stopPropagation();
                    }}
                    onMouseDown={(e): void => {
                        e.stopPropagation();
                    }}
                >
                    {__SLOP_GLASS_THEME ? <GlassLens radius={12} /> : null}
                    {children}
                </m.div>
            ) : null}
        </AnimatePresence>,
        document.body,
    );
};
