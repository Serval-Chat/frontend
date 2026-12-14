import type { CSSProperties } from 'react';

import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';

const PASTELS = ['pink', 'peach', 'butter', 'mint', 'sky', 'lavender'] as const;
const STAGGER_MS = 45;

interface SystemMessageWaveTextProps {
    text: string;
    // Phrase-wide index, so colors and stagger carry on past the name.
    offset: number;
    lastPosition: number;
    animate: boolean;
    onWaveEnd: () => void;
}

export const SystemMessageWaveText = ({
    text,
    offset,
    lastPosition,
    animate,
    onWaveEnd,
}: SystemMessageWaveTextProps) => (
    <>
        <Text className="sr-only">{text}</Text>
        {Array.from(text).map((char, index) => {
            const position = offset + index;
            return (
                <Text
                    aria-hidden="true"
                    className={cn(
                        'inline-block whitespace-pre',
                        animate && 'animate-system-wave',
                    )}
                    data-wave-char=""
                    key={position}
                    style={
                        {
                            '--wave-color': `var(--pastel-${PASTELS[position % PASTELS.length]})`,
                            color: '#fff',
                            animationDelay: `${position * STAGGER_MS}ms`,
                        } as CSSProperties
                    }
                    onAnimationEnd={
                        position === lastPosition ? onWaveEnd : undefined
                    }
                >
                    {char}
                </Text>
            );
        })}
    </>
);
