import { APP_LOCALE } from './locale';

export interface TimezoneOption {
    id: string;
    label: string;
}

export const isValidTimezone = (timeZone: string): boolean => {
    try {
        new Intl.DateTimeFormat(APP_LOCALE, { timeZone });
        return true;
    } catch {
        return false;
    }
};

export const detectTimezone = (): string =>
    Intl.DateTimeFormat().resolvedOptions().timeZone;

export const formatTimezoneName = (timeZone: string): string =>
    timeZone.replaceAll('_', ' ');

const timeZoneNamePart = (
    timeZone: string,
    date: Date,
    style: 'shortOffset' | 'longOffset',
): string =>
    new Intl.DateTimeFormat(APP_LOCALE, { timeZone, timeZoneName: style })
        .formatToParts(date)
        .find((part) => part.type === 'timeZoneName')?.value ?? '';

export const formatTimezoneOffset = (timeZone: string, date: Date): string =>
    timeZoneNamePart(timeZone, date, 'shortOffset');

export const formatLocalTime = (
    timeZone: string,
    date: Date,
    use24HourTime = false,
): string =>
    new Intl.DateTimeFormat(APP_LOCALE, {
        timeZone,
        hour: 'numeric',
        minute: '2-digit',
        hour12: !use24HourTime,
    }).format(date);

export const getClockFaceHour = (timeZone: string, date: Date): number => {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        hour: 'numeric',
        minute: 'numeric',
    }).formatToParts(date);
    const get = (type: Intl.DateTimeFormatPartTypes): number =>
        Number(parts.find((part) => part.type === type)?.value);
    const nearestHour = get('hour') + (get('minute') >= 30 ? 1 : 0);
    return nearestHour % 12 || 12;
};

export const getTimezoneOffsetMinutes = (
    timeZone: string,
    date: Date,
): number => {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
    }).formatToParts(date);
    const get = (type: Intl.DateTimeFormatPartTypes): number =>
        Number(parts.find((part) => part.type === type)?.value);
    const wallClockAsUtc = Date.UTC(
        get('year'),
        get('month') - 1,
        get('day'),
        get('hour'),
        get('minute'),
    );
    const utcMinute = Math.floor(date.getTime() / 60_000) * 60_000;
    return Math.round((wallClockAsUtc - utcMinute) / 60_000);
};

export const describeTimeDifference = (
    timeZone: string,
    viewerTimeZone: string,
    date: Date,
): string => {
    const diff =
        getTimezoneOffsetMinutes(timeZone, date) -
        getTimezoneOffsetMinutes(viewerTimeZone, date);
    if (diff === 0) return 'Same time as you';

    const hours = Math.floor(Math.abs(diff) / 60);
    const minutes = Math.abs(diff) % 60;
    const amount = [hours ? `${hours}h` : '', minutes ? `${minutes}m` : '']
        .filter(Boolean)
        .join(' ');
    return `${amount} ${diff > 0 ? 'ahead of' : 'behind'} you`;
};

export const getTimezoneOptions = (
    date: Date,
    include: (string | null | undefined)[] = [],
): TimezoneOption[] => {
    const zones = new Set(Intl.supportedValuesOf('timeZone'));
    zones.add('UTC');
    // Browsers can report aliases the canonical list omits (e.g. Europe/Kyiv);
    // without them the picker would show a different zone than the saved one.
    for (const zone of include) {
        if (zone && isValidTimezone(zone)) zones.add(zone);
    }

    return [...zones]
        .sort((a, b) => a.localeCompare(b))
        .map((zone) => ({
            id: zone,
            label: `${formatTimezoneName(zone)} (${timeZoneNamePart(zone, date, 'longOffset')})`,
        }));
};
