import React from 'react';

import { Check } from 'lucide-react';

import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';

interface BotTagProps {
    className?: string;
    label?: string;
    verified?: boolean;
}

/**
 * @description A consistent BOT tag for identifying bot users in the UI.
 */
export const BotTag = React.memo(
    ({ className, label = 'BOT', verified = false }: BotTagProps) => {
        const isWebhook = label === 'WEBHOOK';

        return (
            <Text
                className={cn(
                    'ml-1 inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[11px] leading-none font-bold uppercase select-none',
                    className,
                )}
                style={{
                    backgroundColor: isWebhook
                        ? 'var(--webhook-tag-bg, var(--primary))'
                        : 'var(--bot-tag-bg, var(--primary))',
                    color: isWebhook
                        ? 'var(--webhook-tag-text, #ffffff)'
                        : 'var(--bot-tag-text, var(--foreground-inverse, #18181b))',
                }}
            >
                {verified && !isWebhook ? (
                    <Check
                        aria-label="Verified bot"
                        size={10}
                        strokeWidth={3}
                    />
                ) : null}
                {label}
            </Text>
        );
    },
);

BotTag.displayName = 'BotTag';
