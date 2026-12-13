import { describe, expect, it } from 'vitest';

import {
    describeTimeDifference,
    formatLocalTime,
    formatTimezoneOffset,
    getClockFaceHour,
    getTimezoneOffsetMinutes,
    getTimezoneOptions,
    isValidTimezone,
} from './timezone';

const winter = new Date('2026-01-15T12:00:00Z');
const summer = new Date('2026-07-15T12:00:00Z');

describe('timezone utils', () => {
    it('validates IANA timezones', () => {
        expect(isValidTimezone('Europe/Warsaw')).toBe(true);
        expect(isValidTimezone('Mars/Olympus')).toBe(false);
    });

    it('computes offsets including half-hour zones and DST', () => {
        expect(getTimezoneOffsetMinutes('UTC', winter)).toBe(0);
        expect(getTimezoneOffsetMinutes('Asia/Kolkata', winter)).toBe(330);
        expect(getTimezoneOffsetMinutes('America/New_York', winter)).toBe(-300);
        expect(getTimezoneOffsetMinutes('America/New_York', summer)).toBe(-240);
    });

    it('formats the local time in 12h and 24h', () => {
        expect(formatLocalTime('Asia/Tokyo', winter)).toBe('9:00 PM');
        expect(formatLocalTime('Asia/Tokyo', winter, true)).toBe('21:00');
    });

    it('formats a short offset', () => {
        expect(formatTimezoneOffset('Asia/Tokyo', winter)).toBe('GMT+9');
    });

    it('describes the difference from the viewer', () => {
        expect(describeTimeDifference('UTC', 'UTC', winter)).toBe(
            'Same time as you',
        );
        expect(describeTimeDifference('Asia/Kolkata', 'UTC', winter)).toBe(
            '5h 30m ahead of you',
        );
        expect(describeTimeDifference('America/New_York', 'UTC', winter)).toBe(
            '5h behind you',
        );
    });

    it('lists zones alphabetically with readable labels and keeps aliases it is asked to include', () => {
        const options = getTimezoneOptions(winter, ['Europe/Kyiv', null]);
        const values = options.map((option) => option.id);

        expect(values).toContain('UTC');
        expect(values).toContain('Europe/Kyiv');
        expect(values).toEqual([...values].sort((a, b) => a.localeCompare(b)));
        expect(
            options.find((option) => option.id === 'America/New_York')?.label,
        ).toBe('America/New York (GMT-05:00)');
    });

    it('picks the clock face for the local hour, rounding to the nearest hour', () => {
        const at = (iso: string): Date => new Date(iso);
        expect(getClockFaceHour('UTC', at('2026-01-15T03:10:00Z'))).toBe(3);
        expect(getClockFaceHour('UTC', at('2026-01-15T03:30:00Z'))).toBe(4);
        expect(getClockFaceHour('UTC', at('2026-01-15T15:00:00Z'))).toBe(3);
        expect(getClockFaceHour('UTC', at('2026-01-15T00:05:00Z'))).toBe(12);
        expect(getClockFaceHour('UTC', at('2026-01-15T23:45:00Z'))).toBe(12);
        expect(
            getClockFaceHour('Asia/Kolkata', at('2026-01-15T03:10:00Z')),
        ).toBe(9);
    });
});
