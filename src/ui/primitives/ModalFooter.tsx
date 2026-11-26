import React from 'react';

import { cn } from '@/utils/cn';

interface ModalFooterProps {
    children: React.ReactNode;
    tone?: 'subtle' | 'secondary';
}

export const ModalFooter = ({
    children,
    tone = 'subtle',
}: ModalFooterProps) => (
    <div
        className={cn(
            '-mx-6 -mb-6 flex justify-end gap-3 p-6 pt-4',
            tone === 'subtle'
                ? 'border-t border-border-subtle bg-bg-subtle'
                : 'bg-bg-secondary',
        )}
    >
        {children}
    </div>
);
