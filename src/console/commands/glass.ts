import type { ConCommandReactor } from '@/console/ConCommandRegistry';
import { setSlopGlassTheme } from '@/slopGlassTheme';

const PHRASES: Record<string, boolean> = {
    'let me be clear...': true,
    'let me be ambiguous...': false,
};

const phraseOf = (argv: string[]): string => argv.join(' ').toLowerCase();

export const glassCommand: ConCommandReactor = {
    match: (_argc, argv): boolean => phraseOf(argv) in PHRASES,
    execute: (_argc, argv): { output: string[] } => {
        const enabled = PHRASES[phraseOf(argv)] === true;
        if (enabled === __SLOP_GLASS_THEME) {
            return {
                output: [
                    enabled
                        ? 'Already crystal clear.'
                        : 'Already as ambiguous as it gets.',
                ],
            };
        }
        setSlopGlassTheme(enabled);
        return {
            output: [
                enabled
                    ? 'Glass theme on. Reloading...'
                    : 'Glass theme off. Reloading...',
            ],
        };
    },
};
