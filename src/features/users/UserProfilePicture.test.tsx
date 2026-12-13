import { fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { UserProfilePicture } from './UserProfilePicture';

describe('UserProfilePicture animation', () => {
    beforeEach(() => {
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
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('shows a still avatar until hovered', () => {
        const { container } = render(
            <UserProfilePicture
                noIndicator
                src="https://ser.chat/api/v1/profile/picture/abc.webp"
                username="neko"
            />,
        );
        const img = container.querySelector('img')!;
        const canvas = container.querySelector('canvas')!;
        fireEvent.load(img);

        expect(img.style.display).toBe('none');
        expect(canvas.style.display).toBe('');

        fireEvent.mouseEnter(container.firstElementChild!);
        expect(img.style.display).toBe('');
        expect(canvas.style.display).toBe('none');
    });

    it('leaves static avatars as plain images', () => {
        const { container } = render(
            <UserProfilePicture
                noIndicator
                src="https://ser.chat/api/v1/profile/picture/abc.jpg"
                username="neko"
            />,
        );
        fireEvent.load(container.querySelector('img')!);

        expect(container.querySelector('canvas')).toBeNull();
        expect(container.querySelector('img')!.style.display).toBe('');
    });
});
