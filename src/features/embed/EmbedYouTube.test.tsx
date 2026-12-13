import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import type { Embed } from '@/types/embed';

import { EmbedYouTube } from './EmbedYouTube';

const embed = {
    type: 'youtube',
    url: 'https://www.youtube.com/watch?v=rjr42vJSrcY',
    title: 'Some video',
    image: { url: '/api/v1/embed/proxy-image?file=thumb.webp' },
    video: { url: 'https://www.youtube.com/embed/rjr42vJSrcY' },
} as Embed;

describe('EmbedYouTube', () => {
    const renderEmbed = () =>
        render(
            <MemoryRouter>
                <EmbedYouTube
                    embed={embed}
                    variant="chat"
                    videoUrl={embed.video!.url}
                />
            </MemoryRouter>,
        );

    it('shows the thumbnail without loading the player', () => {
        const { container } = renderEmbed();
        expect(container.querySelector('iframe')).toBeNull();
        expect(container.querySelector('img')?.getAttribute('src')).toBe(
            '/api/v1/embed/proxy-image?file=thumb.webp',
        );
    });

    it('loads the player and starts playing on click', () => {
        const { container } = renderEmbed();
        fireEvent.click(screen.getByLabelText('Play Some video'));

        const iframe = container.querySelector('iframe');
        expect(iframe?.getAttribute('src')).toBe(
            'https://www.youtube.com/embed/rjr42vJSrcY?autoplay=1',
        );
        expect(iframe?.getAttribute('sandbox')).toBe(
            'allow-presentation allow-scripts allow-popups',
        );
    });

    it('sizes the title link like the surrounding text', () => {
        renderEmbed();
        const titleLink = screen.getByRole('link', { name: 'Some video' });

        expect(titleLink).toHaveClass('text-[length:inherit]');
        expect(titleLink).not.toHaveClass('text-base');
    });
});
