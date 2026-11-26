import type React from 'react';

import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';

interface CustomStatusTextProps {
    children: React.ReactNode;
    className?: string;
    as?: 'span' | 'p' | 'div';
}

export const CustomStatusText = ({
    children,
    className,
    as,
}: CustomStatusTextProps) => (
    <Text as={as} className={cn('text-status-text', className)} size="xs">
        {children}
    </Text>
);
