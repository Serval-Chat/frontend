import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MessageAttachment } from '@/api/chat/chat.types';
import { FileEmbed } from '@/features/chat/FileEmbed';
import { getMediaBoxStyle } from '@/features/chat/mediaBoxStyle';

const { useFileContentMock, useProxyContentMock } = vi.hoisted(() => ({
    useFileContentMock: vi.fn(
        (): { data: string | null; isLoading: boolean } => ({
            data: null,
            isLoading: false,
        }),
    ),
    useProxyContentMock: vi.fn(
        (): { data: string | null; isLoading: boolean } => ({
            data: null,
            isLoading: false,
        }),
    ),
}));

vi.mock('@/api/files/files.queries', () => ({
    useFileContent: useFileContentMock,
    useFileMetadata: (): { data: null; isLoading: false } => ({
        data: null,
        isLoading: false,
    }),
    useProxyContent: useProxyContentMock,
    useProxyMetadata: (): { data: null; isLoading: false } => ({
        data: null,
        isLoading: false,
    }),
}));

vi.mock('@/ui/primitives/ImageLightbox', (): { ImageLightbox: () => null } => ({
    ImageLightbox: (): null => null,
}));

vi.mock('@/features/messages/CodeBlock', () => ({
    CodeBlock: ({ content }: { content: string }) => (
        <div data-testid="code-block">{content}</div>
    ),
}));

beforeEach((): void => {
    useFileContentMock.mockClear();
    useProxyContentMock.mockClear();
});

afterEach((): void => {
    vi.unstubAllEnvs();
});

const imageAttachment: MessageAttachment = {
    attachmentId: 'image-1',
    type: 'image',
    mimeType: 'image/png',
    name: 'image.png',
    size: 100,
    width: 640,
    height: 480,
};

const videoAttachment: MessageAttachment = {
    attachmentId: 'video-1',
    type: 'video',
    mimeType: 'video/mp4',
    name: 'video.mp4',
    size: 100,
    width: 1280,
    height: 720,
};

describe('FileEmbed', (): void => {
    it('renders image attachments with stable dimensions and reports load resize', (): void => {
        const onResize = vi.fn();

        render(<FileEmbed attachment={imageAttachment} onResize={onResize} />);

        const image = screen.getByRole('img', { name: 'image.png' });
        expect(image).toHaveAttribute('width', '640');
        expect(image).toHaveAttribute('height', '480');
        expect(image).toHaveStyle({ aspectRatio: '640 / 480' });

        fireEvent.load(image);

        expect(onResize).toHaveBeenCalled();
    });

    it('loads attachments from the configured API host, not the page origin', (): void => {
        vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test/');

        render(<FileEmbed attachment={imageAttachment} />);

        expect(screen.getByRole('img', { name: 'image.png' })).toHaveAttribute(
            'src',
            'https://api.example.test/api/v1/files/download/image-1',
        );
    });

    it('sizes spoiler placeholders from attachment dimensions', (): void => {
        render(
            <FileEmbed
                attachment={{ ...videoAttachment, spoiler: true }}
                onResize={vi.fn()}
            />,
        );

        expect(screen.getByText('SPOILER (VIDEO)')).toBeInTheDocument();
        expect(
            screen.getByText('SPOILER (VIDEO)').closest('.group'),
        ).toHaveStyle({
            aspectRatio: '1280 / 720',
        });
    });

    it('renders video attachments with dimensions and reports metadata resize', (): void => {
        const onResize = vi.fn();
        const { container } = render(
            <FileEmbed attachment={videoAttachment} onResize={onResize} />,
        );

        const video = container.querySelector('video');
        expect(video).toHaveAttribute('width', '1280');
        expect(video).toHaveAttribute('height', '720');

        fireEvent.loadedMetadata(video!);

        expect(onResize).toHaveBeenCalled();
    });

    it('renders embedded attachment content instantly instead of fetching it', (): void => {
        const textAttachment: MessageAttachment = {
            attachmentId: 'text-1',
            type: 'text',
            mimeType: 'text/plain',
            name: 'notes.txt',
            size: 20,
            content: 'embedded content here',
        };

        render(<FileEmbed attachment={textAttachment} />);

        expect(screen.getByTestId('code-block')).toHaveTextContent(
            'embedded content here',
        );
        expect(useFileContentMock).toHaveBeenCalledWith(null);
    });

    it('resolves embedded content independently for each attachment, not just the last one rendered', (): void => {
        const attachmentA: MessageAttachment = {
            attachmentId: 'text-a',
            type: 'text',
            mimeType: 'text/plain',
            name: 'a.txt',
            size: 20,
            content: 'content A',
        };
        const attachmentB: MessageAttachment = {
            attachmentId: 'text-b',
            type: 'text',
            mimeType: 'text/plain',
            name: 'b.txt',
            size: 20,
            content: 'content B',
        };
        const attachmentC: MessageAttachment = {
            attachmentId: 'text-c',
            type: 'text',
            mimeType: 'text/plain',
            name: 'c.txt',
            size: 20,
            content: 'content C',
        };

        render(
            <>
                <FileEmbed attachment={attachmentA} />
                <FileEmbed attachment={attachmentB} />
                <FileEmbed attachment={attachmentC} />
            </>,
        );

        const blocks = screen.getAllByTestId('code-block');
        expect(blocks.map((el) => el.textContent)).toEqual([
            'content A',
            'content B',
            'content C',
        ]);
    });

    it('falls back to fetching content over the network when it is not embedded', (): void => {
        const textAttachment: MessageAttachment = {
            attachmentId: 'text-2',
            type: 'text',
            mimeType: 'text/plain',
            name: 'notes.txt',
            size: 20,
        };

        render(<FileEmbed attachment={textAttachment} />);

        expect(useFileContentMock).toHaveBeenCalledWith(
            expect.stringContaining('/api/v1/files/download/text-2'),
        );
    });

    it('reserves a skeleton sized to the file, instead of a tiny fixed spinner, while content loads', (): void => {
        useFileContentMock.mockReturnValue({ data: null, isLoading: true });

        const smallAttachment: MessageAttachment = {
            attachmentId: 'text-small',
            type: 'text',
            mimeType: 'text/plain',
            name: 'small.txt',
            size: 80,
        };
        const { unmount } = render(<FileEmbed attachment={smallAttachment} />);
        const smallLineCount = screen.getAllByTestId(
            'code-embed-skeleton-line',
        ).length;
        expect(smallLineCount).toBeGreaterThan(0);
        unmount();

        const largeAttachment: MessageAttachment = {
            attachmentId: 'text-large',
            type: 'text',
            mimeType: 'text/plain',
            name: 'large.txt',
            size: 5000,
        };
        render(<FileEmbed attachment={largeAttachment} />);
        const largeLineCount = screen.getAllByTestId(
            'code-embed-skeleton-line',
        ).length;

        expect(largeLineCount).toBeGreaterThan(smallLineCount);

        useFileContentMock.mockReturnValue({ data: null, isLoading: false });
    });
});

describe('getMediaBoxStyle', (): void => {
    const portraitAttachment: MessageAttachment = {
        ...imageAttachment,
        width: 643,
        height: 718,
    };

    it('narrows the box by the height cap so the aspect ratio survives it', (): void => {
        const style = getMediaBoxStyle(portraitAttachment);

        expect(style.aspectRatio).toBe('643 / 718');
        expect(style.maxWidth).toBe('550px');
        expect(style.maxHeight).toBe('min(450px, 70vh)');
        expect(style.width).toMatch(
            /^min\(550px, 100%, calc\(min\(450px, 70vh\) \* 0\.8955/,
        );
    });

    it('leaves the height cap non-binding for landscape images', (): void => {
        const style = getMediaBoxStyle(imageAttachment);

        expect(style.aspectRatio).toBe('640 / 480');
        expect(style.maxWidth).toBe('550px');
        expect(style.width).toMatch(
            /^min\(550px, 100%, calc\(min\(450px, 70vh\) \* 1\.333/,
        );
    });

    it('derives the width limit from the height cap for extremely tall images', (): void => {
        const style = getMediaBoxStyle({
            ...imageAttachment,
            width: 100,
            height: 5000,
        });

        expect(style.width).toMatch(
            /^min\(100px, 100%, calc\(min\(450px, 70vh\) \* 0\.02\)/,
        );
    });
});
