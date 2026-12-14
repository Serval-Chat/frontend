import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useEmoji } from '@/api/emojis/emojis.queries';
import { ParsedEmoji } from '@/features/messages/ParsedEmoji';
import { isTauri } from '@/utils/tauri';

vi.mock('@/api/emojis/emojis.queries', () => ({
    useEmoji: vi.fn(),
    emojiKeys: { detail: (id: string): string[] => ['emoji', id] },
}));

vi.mock('@/utils/tauri', () => ({ isTauri: vi.fn((): boolean => false) }));

vi.mock('@tanstack/react-query', () => ({
    useQueryClient: (): { getQueryData: () => unknown } => ({
        getQueryData: (): unknown => ({ id: 'e1' }),
    }),
}));

vi.mock('@/features/emoji/hooks/useEmojiInfoBox', () => ({
    useEmojiInfoBox: (): Record<string, unknown> => ({
        selectedEmoji: null,
        infoBoxPosition: null,
        server: undefined,
        showEmojiInfo: vi.fn(),
        closeInfoBox: vi.fn(),
    }),
}));

const SIZE_CLASSES = ['h-[1.5em]', 'w-[1.5em]'];

describe('ParsedEmoji', () => {
    beforeEach(() => {
        vi.mocked(useEmoji).mockReset();
    });

    it('reserves the same box while loading as the loaded emoji occupies', () => {
        vi.mocked(useEmoji).mockReturnValue({
            data: undefined,
            isLoading: true,
        } as ReturnType<typeof useEmoji>);

        const { container, rerender } = render(
            <ParsedEmoji nonInteractive emojiId="e1" />,
        );
        const placeholder = container.firstElementChild;
        expect(placeholder).not.toBeNull();
        for (const cls of SIZE_CLASSES) {
            expect(placeholder?.className).toContain(cls);
        }
        expect(placeholder?.className).toContain('align-text-bottom');

        vi.mocked(useEmoji).mockReturnValue({
            data: {
                id: 'e1',
                name: 'party',
                imageUrl: '/emoji/e1.webp',
                serverId: 's1',
            },
            isLoading: false,
        } as unknown as ReturnType<typeof useEmoji>);

        rerender(<ParsedEmoji nonInteractive emojiId="e1" />);
        const loaded = screen.getByAltText('party');
        for (const cls of SIZE_CLASSES) {
            expect(loaded.className).toContain(cls);
        }
        expect(loaded.className).toContain('align-text-bottom');
    });

    it('keeps a caller className additive rather than dropping the reserved size', () => {
        vi.mocked(useEmoji).mockReturnValue({
            data: undefined,
            isLoading: true,
        } as ReturnType<typeof useEmoji>);

        const { container } = render(
            <ParsedEmoji nonInteractive className="custom-x" emojiId="e1" />,
        );
        const placeholder = container.firstElementChild;
        expect(placeholder?.className).toContain('custom-x');
        for (const cls of SIZE_CLASSES) {
            expect(placeholder?.className).toContain(cls);
        }
    });

    it('uses the large box in both states when isLarge is set', () => {
        vi.mocked(useEmoji).mockReturnValue({
            data: undefined,
            isLoading: true,
        } as ReturnType<typeof useEmoji>);

        const { container, rerender } = render(
            <ParsedEmoji isLarge nonInteractive emojiId="e1" />,
        );
        expect(container.firstElementChild?.className).toContain('h-16');

        vi.mocked(useEmoji).mockReturnValue({
            data: {
                id: 'e1',
                name: 'party',
                imageUrl: '/emoji/e1.webp',
                serverId: 's1',
            },
            isLoading: false,
        } as unknown as ReturnType<typeof useEmoji>);
        rerender(<ParsedEmoji isLarge nonInteractive emojiId="e1" />);
        expect(screen.getByAltText('party').className).toContain('h-16');
    });
});

describe('ParsedEmoji animation', () => {
    let windowFocused = true;

    beforeEach(() => {
        windowFocused = true;
        vi.mocked(isTauri).mockReturnValue(false);
        vi.mocked(useEmoji).mockReturnValue({
            data: {
                id: 'e1',
                name: 'party',
                imageUrl: '/emoji/e1.webp',
                serverId: 's1',
            },
            isLoading: false,
        } as unknown as ReturnType<typeof useEmoji>);
        vi.spyOn(document, 'hasFocus').mockImplementation(
            (): boolean => windowFocused,
        );
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            drawImage: vi.fn(),
        } as unknown as CanvasRenderingContext2D);
        vi.spyOn(
            HTMLImageElement.prototype,
            'naturalWidth',
            'get',
        ).mockReturnValue(64);
        vi.spyOn(
            HTMLImageElement.prototype,
            'naturalHeight',
            'get',
        ).mockReturnValue(64);
        vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(
            true,
        );
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('keeps emoji in a message still until the message is hovered on Tauri', () => {
        vi.mocked(isTauri).mockReturnValue(true);
        let rowHovered = false;
        const matches = Element.prototype.matches;
        vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
            this: Element,
            selector: string,
        ): boolean {
            if (selector === ':hover') return rowHovered;
            return matches.call(this, selector);
        });
        const { container } = render(
            <div id="message-m1">
                <ParsedEmoji emojiId="e1" />
            </div>,
        );
        const row = container.firstElementChild!;
        const img = screen.getByAltText('party');
        fireEvent.load(img);
        expect(img.style.display).toBe('none');

        rowHovered = true;
        fireEvent.mouseEnter(row);
        expect(img.style.display).toBe('');

        rowHovered = false;
        fireEvent.mouseLeave(row);
        expect(img.style.display).toBe('none');
    });

    it('animates emoji in an unhovered message on web', () => {
        vi.spyOn(Element.prototype, 'matches').mockReturnValue(false);
        render(
            <div id="message-m1">
                <ParsedEmoji emojiId="e1" />
            </div>,
        );
        const img = screen.getByAltText('party');
        fireEvent.load(img);
        expect(img.style.display).toBe('');
    });

    it('animates emoji outside messages until the window loses focus', () => {
        render(<ParsedEmoji emojiId="e1" />);
        const img = screen.getByAltText('party');
        expect(img.style.display).toBe('');

        windowFocused = false;
        act((): void => {
            window.dispatchEvent(new Event('blur'));
        });
        expect(img.style.display).toBe('none');
    });
});
