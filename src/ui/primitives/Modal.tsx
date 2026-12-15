import React from 'react';

import { AnimatePresence, m } from 'framer-motion';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';

import { GlassLens } from '@/ui/effects/GlassLens';
import { cn } from '@/utils/cn';

import { Button } from './Button';
import { useEscapeToClose } from './useEscapeToClose';

let openModalCount = 0;

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: React.ReactNode;
    className?: string;
    showCloseButton?: boolean;
    noPadding?: boolean;
    fullScreen?: boolean;
    mobileFullScreen?: boolean;
    wrapperClassName?: string;
    zIndex?: React.CSSProperties['zIndex'];
    frost?: number;
}

/**
 * @description A modal component
 */
export const Modal = ({
    isOpen,
    onClose,
    title,
    children,
    className,
    showCloseButton = true,
    noPadding = false,
    fullScreen = false,
    mobileFullScreen = false,
    wrapperClassName,
    zIndex,
    frost = 18,
}: ModalProps): React.ReactPortal | null => {
    useEscapeToClose(isOpen, onClose);

    React.useEffect((): (() => void) | undefined => {
        if (!isOpen) return undefined;

        openModalCount += 1;
        document.body.style.overflow = 'hidden';

        return (): void => {
            openModalCount -= 1;
            if (openModalCount === 0) {
                document.body.style.overflow = '';
            }
        };
    }, [isOpen]);

    if (typeof document === 'undefined') return null;

    return createPortal(
        <AnimatePresence>
            {isOpen ? (
                <div
                    className={cn(
                        'fixed inset-0 z-modal flex items-center justify-center',
                        !fullScreen && 'p-4',
                        mobileFullScreen && 'p-0 md:p-4',
                        wrapperClassName,
                    )}
                    data-modal-root=""
                    style={{ zIndex }}
                >
                    <m.div
                        animate={{ opacity: 1 }}
                        className={
                            __SLOP_GLASS_THEME
                                ? 'absolute inset-0 bg-black/30'
                                : 'absolute inset-0 bg-black/60 backdrop-blur-sm'
                        }
                        exit={{ opacity: 0 }}
                        initial={{ opacity: 0 }}
                        onClick={onClose}
                    />
                    <m.div
                        animate={
                            fullScreen
                                ? { opacity: 1 }
                                : { opacity: 1, scale: 1, y: 0 }
                        }
                        className={cn(
                            'glass glass-lens-host relative flex w-full flex-col overflow-hidden rounded-xl border border-border-subtle bg-background shadow-2xl',
                            fullScreen
                                ? 'max-h-none w-screen max-w-none rounded-none border-none'
                                : 'max-h-[90vh] max-w-2xl',
                            mobileFullScreen &&
                                'mt-[env(safe-area-inset-top)] mb-[env(safe-area-inset-bottom)] h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] max-h-none w-screen max-w-none rounded-none border-none md:mt-0 md:mb-0 md:h-auto md:max-h-[90vh] md:rounded-xl md:border',
                            className,
                        )}
                        exit={
                            fullScreen
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.95, y: 20 }
                        }
                        initial={
                            fullScreen
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.95, y: 20 }
                        }
                        style={
                            fullScreen
                                ? {
                                      height: 'calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))',
                                      marginTop: 'env(safe-area-inset-top)',
                                      marginBottom:
                                          'env(safe-area-inset-bottom)',
                                  }
                                : undefined
                        }
                        transition={{
                            type: 'spring',
                            damping: 25,
                            stiffness: 300,
                        }}
                    >
                        {__SLOP_GLASS_THEME ? (
                            <GlassLens frost={frost} radius={12} />
                        ) : null}
                        {title || showCloseButton ? (
                            <div className="flex shrink-0 items-center justify-between border-b border-border-subtle bg-bg-subtle px-6 py-4">
                                {title ? (
                                    <h2 className="text-lg font-bold text-foreground">
                                        {title}
                                    </h2>
                                ) : null}
                                {showCloseButton ? (
                                    <Button
                                        aria-label="Close dialog"
                                        className="h-8 w-8 min-w-0 rounded-md border-none p-1 text-muted-foreground shadow-none transition-colors hover:bg-white/10 hover:text-foreground"
                                        size="sm"
                                        variant="ghost"
                                        onClick={onClose}
                                    >
                                        <X size={20} />
                                    </Button>
                                ) : null}
                            </div>
                        ) : null}
                        <div
                            className={cn(
                                'custom-scrollbar flex-1 overflow-y-auto',
                                !noPadding && 'p-6',
                            )}
                        >
                            {children}
                        </div>
                    </m.div>
                </div>
            ) : null}
        </AnimatePresence>,
        document.body,
    );
};
