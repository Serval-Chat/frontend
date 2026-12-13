import { fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PausedAnimatedImage } from './PausedAnimatedImage';

const WEBP = 'http://127.0.0.1:3000/api/v1/profile/picture/abc.webp';

describe('PausedAnimatedImage with WebP', () => {
    const drawImage = vi.fn();

    beforeEach(() => {
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            drawImage,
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
    });

    afterEach(() => {
        vi.restoreAllMocks();
        drawImage.mockClear();
    });

    const parts = (container: HTMLElement) => ({
        img: container.querySelector('img')!,
        canvas: container.querySelector('canvas')!,
    });

    it('shows a still frame instead of the animated image while paused', () => {
        const { container } = render(
            <PausedAnimatedImage paused alt="avatar" src={WEBP} />,
        );
        const { img, canvas } = parts(container);
        fireEvent.load(img);

        expect(drawImage).toHaveBeenCalledWith(img, 0, 0);
        expect(img.style.display).toBe('none');
        expect(canvas.style.display).toBe('');
    });

    it('plays the image when unpaused and freezes it again when paused', () => {
        const { container, rerender } = render(
            <PausedAnimatedImage paused alt="avatar" src={WEBP} />,
        );
        const { img, canvas } = parts(container);
        fireEvent.load(img);

        rerender(
            <PausedAnimatedImage alt="avatar" paused={false} src={WEBP} />,
        );
        expect(img.style.display).toBe('');
        expect(canvas.style.display).toBe('none');

        drawImage.mockClear();
        vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(
            true,
        );
        rerender(<PausedAnimatedImage paused alt="avatar" src={WEBP} />);
        expect(drawImage).toHaveBeenCalledTimes(1);
        expect(img.style.display).toBe('none');
    });

    it('keeps the image visible until a still frame exists', () => {
        const { container } = render(
            <PausedAnimatedImage paused alt="avatar" src={WEBP} />,
        );
        expect(parts(container).img.style.display).toBe('');
    });
});
