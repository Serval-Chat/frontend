import { useMemo } from 'react';

import {
    Clock1,
    Clock2,
    Clock3,
    Clock4,
    Clock5,
    Clock6,
    Clock7,
    Clock8,
    Clock9,
    Clock10,
    Clock11,
    Clock12,
} from 'lucide-react';

import { useMinuteClock } from '@/features/users/hooks/useMinuteClock';
import { Box } from '@/ui/primitives/Box';
import { Text } from '@/ui/primitives/Text';
import { Tooltip } from '@/ui/primitives/Tooltip';
import {
    describeTimeDifference,
    detectTimezone,
    formatLocalTime,
    formatTimezoneName,
    formatTimezoneOffset,
    getClockFaceHour,
    isValidTimezone,
} from '@/utils/timezone';

const CLOCK_FACES = [
    Clock12,
    Clock1,
    Clock2,
    Clock3,
    Clock4,
    Clock5,
    Clock6,
    Clock7,
    Clock8,
    Clock9,
    Clock10,
    Clock11,
];

export const ProfileLocalTime = ({
    timeZone,
    use24HourTime,
}: {
    timeZone: string;
    use24HourTime?: boolean;
}): React.ReactNode => {
    const now = useMinuteClock();

    const details = useMemo(() => {
        if (!isValidTimezone(timeZone)) return null;
        return {
            time: formatLocalTime(timeZone, now, use24HourTime),
            offset: formatTimezoneOffset(timeZone, now),
            ClockFace:
                CLOCK_FACES[getClockFaceHour(timeZone, now) % 12] ?? Clock12,
            tooltip: `${formatTimezoneName(timeZone)} · ${describeTimeDifference(timeZone, detectTimezone(), now)}`,
        };
    }, [timeZone, now, use24HourTime]);

    if (!details) return null;

    return (
        <Tooltip
            multiline
            content={details.tooltip}
            position="top"
            triggerClassName="flex min-w-0"
        >
            <Box className="flex min-w-0 items-center gap-2 text-sm text-foreground/80">
                <details.ClockFace className="shrink-0" size={14} />
                <Text as="span" className="shrink-0">
                    {details.time}
                </Text>
                <Text as="span" className="truncate text-muted-foreground">
                    {details.offset}
                </Text>
            </Box>
        </Tooltip>
    );
};
