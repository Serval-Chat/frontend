import { CountryFlag } from '@/features/users/CountryFlag';
import { Box } from '@/ui/primitives/Box';
import { Text } from '@/ui/primitives/Text';
import { Tooltip } from '@/ui/primitives/Tooltip';
import { formatLocation, getCountryName } from '@/utils/countries';

export const ProfileLocation = ({
    country,
    city,
}: {
    country: string;
    city?: string | null;
}): React.ReactNode => {
    const row = (
        <Box className="flex min-w-0 items-start gap-2 text-sm text-foreground/80">
            <Box className="flex h-5 shrink-0 items-center">
                <CountryFlag code={country} />
            </Box>
            <Box className="flex min-w-0 flex-wrap gap-x-1">
                {city ? (
                    <Text as="span" className="max-w-full truncate">
                        {city},{' '}
                    </Text>
                ) : null}
                <Text as="span" className="min-w-0 break-words">
                    {getCountryName(country)}
                </Text>
            </Box>
        </Box>
    );

    if (!city) return row;

    return (
        <Tooltip
            multiline
            content={formatLocation(country, city)}
            position="top"
            triggerClassName="flex min-w-0"
        >
            {row}
        </Tooltip>
    );
};
