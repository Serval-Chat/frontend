const toHost = (entry: string): string | null => {
    try {
        return new URL(entry.includes('://') ? entry : `https://${entry}`).host;
    } catch {
        return null;
    }
};

const parseAlternativeUrls = (): string[] => {
    try {
        const parsed: unknown = JSON.parse(
            import.meta.env.VITE_ALTERNATIVE_URLS || '[]',
        );
        return Array.isArray(parsed)
            ? parsed.filter((u): u is string => typeof u === 'string')
            : [];
    } catch (error) {
        console.warn('Failed to parse VITE_ALTERNATIVE_URLS:', error);
        return [];
    }
};

export const getSerchatHosts = (): string[] => {
    const entries = [
        import.meta.env.VITE_API_BASE_URL ?? '',
        ...parseAlternativeUrls(),
    ];
    if (globalThis.window !== undefined && globalThis.location.host) {
        entries.push(globalThis.location.host);
    }
    const hosts = entries.map(toHost).filter((h): h is string => Boolean(h));
    return [...new Set(hosts)];
};

export const isSerchatUrl = (url: URL): boolean =>
    getSerchatHosts().some(
        (host): boolean => url.host === host || url.hostname === host,
    );

export const serchatOriginPattern = (): string => {
    const alternatives = getSerchatHosts().map((host): string => {
        const escaped = host.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
        return host.includes(':') ? escaped : `${escaped}(?::\\d+)?`;
    });
    return `https?://(?:${alternatives.join('|')})`;
};
