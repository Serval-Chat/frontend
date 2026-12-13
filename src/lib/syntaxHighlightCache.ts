import type { AstNode } from '@/features/messages/CodeModal';

const CACHE_LIMIT = 500;
const highlightCache = new Map<string, AstNode[][]>();

const cacheKey = (content: string, language: string): string =>
    `${language.toLowerCase()}:${content}`;

export function getCachedHighlight(
    content: string,
    language: string,
): AstNode[][] | undefined {
    const key = cacheKey(content, language);
    const cached = highlightCache.get(key);
    if (cached) {
        highlightCache.delete(key);
        highlightCache.set(key, cached);
    }
    return cached;
}

export function addToCache(
    content: string,
    language: string,
    lines: AstNode[][],
): void {
    if (highlightCache.size >= CACHE_LIMIT) {
        const firstKey = highlightCache.keys().next().value;
        if (firstKey !== undefined) {
            highlightCache.delete(firstKey);
        }
    }
    highlightCache.set(cacheKey(content, language), lines);
}
