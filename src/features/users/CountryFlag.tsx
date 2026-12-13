import { ParsedUnicodeEmoji } from '@/features/messages/ParsedUnicodeEmoji';
import { cn } from '@/utils/cn';
import { getCountryFlag } from '@/utils/countries';

export const CountryFlag = ({
    code,
    className,
}: {
    code: string;
    className?: string;
}) => (
    <ParsedUnicodeEmoji
        decorative
        className={cn('h-[1.25em] w-[1.25em]', className)}
        content={getCountryFlag(code)}
    />
);
