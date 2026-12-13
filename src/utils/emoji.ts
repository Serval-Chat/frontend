import emojiData from 'emoji-datasource-apple/emoji.json';

export interface EmojiData {
    name: string;
    unified: string;
    non_qualified: string | null;
    docomo: string | null;
    au: string | null;
    softbank: string | null;
    google: string | null;
    image: string;
    sheet_x: number;
    sheet_y: number;
    short_name: string;
    short_names: string[];
    text: string | null;
    texts: string | null;
    category: string;
    subcategory: string;
    sort_order: number;
    added_in: string;
    has_img_apple: boolean;
    has_img_google: boolean;
    has_img_twitter: boolean;
    has_img_facebook: boolean;
    skin_variations?: Record<
        string,
        {
            unified: string;
            non_qualified: string | null;
            image: string;
            sheet_x: number;
            sheet_y: number;
            added_in: string;
            has_img_apple: boolean;
            has_img_google: boolean;
            has_img_twitter: boolean;
            has_img_facebook: boolean;
        }
    >;
    obsoletes?: string;
    obsoleted_by?: string;
}

const EXCLUDED_CATEGORIES = new Set(['Component']);

export const groupedEmojis: Record<string, EmojiData[]> = {};

for (const emoji of emojiData as EmojiData[]) {
    if (!emoji.has_img_apple) continue;
    if (EXCLUDED_CATEGORIES.has(emoji.category)) continue;
    const bucket = (groupedEmojis[emoji.category] ??= []);
    bucket.push(emoji);
}

for (const bucket of Object.values(groupedEmojis)) {
    bucket.sort((a, b): number => a.sort_order - b.sort_order);
}

export const categories = Object.keys(groupedEmojis).toSorted(
    (a, b): number => {
        const order = [
            'Smileys & Emotion',
            'People & Body',
            'Animals & Nature',
            'Food & Drink',
            'Travel & Places',
            'Activities',
            'Objects',
            'Symbols',
            'Flags',
        ];
        const ai = order.indexOf(a);
        const bi = order.indexOf(b);
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    },
);

export const categoryIconMap: Record<string, EmojiData | undefined> = {
    'Smileys & Emotion': (emojiData as EmojiData[]).find(
        (e): boolean =>
            e.has_img_apple &&
            (e.short_name === 'grinning' || e.short_name === 'smiley'),
    ),
    'People & Body': (emojiData as EmojiData[]).find(
        (e): boolean =>
            e.has_img_apple &&
            (e.short_name === 'wave' || e.short_name === 'raised_hand'),
    ),
    'Animals & Nature': (emojiData as EmojiData[]).find(
        (e): boolean =>
            e.has_img_apple &&
            (e.short_name === 'bear' || e.short_name === 'dog'),
    ),
    'Food & Drink': (emojiData as EmojiData[]).find(
        (e): boolean =>
            e.has_img_apple &&
            (e.short_name === 'hamburger' || e.short_name === 'pizza'),
    ),
    'Travel & Places': (emojiData as EmojiData[]).find(
        (e): boolean =>
            e.has_img_apple &&
            (e.short_name === 'car' || e.short_name === 'rocket'),
    ),
    Activities: (emojiData as EmojiData[]).find(
        (e): boolean =>
            e.has_img_apple &&
            (e.short_name === 'soccer' || e.short_name === 'basketball'),
    ),
    Objects: (emojiData as EmojiData[]).find(
        (e): boolean =>
            e.has_img_apple &&
            (e.short_name === 'bulb' ||
                e.short_name === 'flashlight' ||
                e.short_name === 'computer'),
    ),
    Symbols: (emojiData as EmojiData[]).find(
        (e): boolean =>
            e.has_img_apple &&
            (e.short_name === 'heart' || e.short_name === 'purple_heart'),
    ),
    Flags: (emojiData as EmojiData[]).find(
        (e): boolean =>
            e.has_img_apple &&
            (e.short_name === 'white_flag' ||
                e.short_name === 'flag-white' ||
                e.short_name === 'triangular_flag_on_post'),
    ),
};

const TOTAL_COLS = 62;
const TOTAL_ROWS = 62;

export const getSpriteStyle = (emoji?: {
    sheet_x: number;
    sheet_y: number;
}): React.CSSProperties => {
    if (!emoji) return {};
    return {
        backgroundImage:
            'image-set(url(/emoji-sheet.webp) type("image/webp"), url(/emoji-sheet.png) type("image/png"))',
        backgroundPosition: `${String((emoji.sheet_x / (TOTAL_COLS - 1)) * 100)}% ${String((emoji.sheet_y / (TOTAL_ROWS - 1)) * 100)}%`,
        backgroundSize: `${String(TOTAL_COLS * 100)}% ${String(TOTAL_ROWS * 100)}%`,
        width: '100%',
        height: '100%',
        display: 'block',
    };
};

export const getUnicode = (emoji: { unified: string }): string =>
    String.fromCodePoint(
        ...emoji.unified.split('-').map((u): number => Number.parseInt(u, 16)),
    );

export const emojiMap = new Map<string, EmojiData>();

for (const emoji of emojiData as EmojiData[]) {
    if (!emoji.has_img_apple) continue;

    const unicode = getUnicode(emoji);
    if (!emojiMap.has(unicode)) {
        emojiMap.set(unicode, emoji);
    }

    if (emoji.non_qualified) {
        const nqUnicode = String.fromCodePoint(
            ...emoji.non_qualified
                .split('-')
                .map((u): number => Number.parseInt(u, 16)),
        );
        if (!emojiMap.has(nqUnicode)) {
            emojiMap.set(nqUnicode, emoji);
        }
    }

    if (emoji.skin_variations) {
        for (const sv of Object.values(emoji.skin_variations)) {
            if (!sv.has_img_apple) continue;
            const svUnicode = getUnicode(sv);
            if (!emojiMap.has(svUnicode)) {
                emojiMap.set(svUnicode, {
                    ...emoji,
                    unified: sv.unified,
                    sheet_x: sv.sheet_x,
                    sheet_y: sv.sheet_y,
                });
            }
        }
    }
}

let maxEmojiLength = 0;
const emojiFirstCodeUnits = new Set<number>();
for (const unicode of emojiMap.keys()) {
    maxEmojiLength = Math.max(maxEmojiLength, unicode.length);
    emojiFirstCodeUnits.add(unicode.charCodeAt(0));
}

// this is faster on jscore
export const matchEmojiAt = (text: string, index: number): string | null => {
    if (!emojiFirstCodeUnits.has(text.charCodeAt(index))) return null;
    const longest = Math.min(maxEmojiLength, text.length - index);
    for (let length = longest; length > 0; length--) {
        const candidate = text.slice(index, index + length);
        if (emojiMap.has(candidate)) return candidate;
    }
    return null;
};

export const findEmoji = (
    text: string,
): { emoji: string; index: number } | null => {
    for (let index = 0; index < text.length; index++) {
        const emoji = matchEmojiAt(text, index);
        if (emoji) return { emoji, index };
    }
    return null;
};
