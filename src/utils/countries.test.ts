import { describe, expect, it } from 'vitest';

import {
    COUNTRY_CODES,
    formatLocation,
    getCountryFlag,
    getCountryName,
    getCountryOptions,
} from './countries';
import { emojiMap } from './emoji';

describe('countries', () => {
    it('has every ISO 3166-1 alpha-2 code plus Kosovo, once each', () => {
        expect(COUNTRY_CODES).toHaveLength(250);
        expect(new Set(COUNTRY_CODES).size).toBe(250);
        expect(COUNTRY_CODES).toContain('XK');
        expect(COUNTRY_CODES).not.toContain('EU');
    });

    it('names countries', () => {
        expect(getCountryName('PL')).toBe('Poland');
        expect(getCountryName('XK')).toBe('Kosovo');
    });

    it('sorts options by name', () => {
        const labels = getCountryOptions().map((option) => option.label);
        expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b)));
    });

    it('formats a location with and without a city', () => {
        expect(formatLocation('PL')).toBe('Poland');
        expect(formatLocation('PL', 'Kraków')).toBe('Kraków, Poland');
        expect(formatLocation('PL', null)).toBe('Poland');
    });

    it('builds flag emoji from country codes', () => {
        expect(getCountryFlag('PL')).toBe('🇵🇱');
        expect(getCountryFlag('xk')).toBe('🇽🇰');
    });

    it('has a sprite-sheet flag for every country, so none falls back to letters', () => {
        const missing = COUNTRY_CODES.filter(
            (code) => !emojiMap.has(getCountryFlag(code)),
        );
        expect(missing).toEqual([]);
    });
});
