import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    useCategories,
    useDeleteCategory,
    useSetCategoryBackground,
    useUpdateCategory,
} from '@/api/servers/servers.queries';
import type { Category } from '@/api/servers/servers.types';

import { CategoryOverviewSettings } from './CategoryOverviewSettings';

vi.mock('@/api/servers/servers.queries', () => ({
    useCategories: vi.fn(),
    useDeleteCategory: vi.fn(),
    useSetCategoryBackground: vi.fn(),
    useUpdateCategory: vi.fn(),
}));

const category: Category = {
    id: 'cat-1',
    name: 'Lounge',
    serverId: 'server-1',
    position: 0,
};

describe('CategoryOverviewSettings background image', (): void => {
    const setBackground = vi.fn();

    beforeEach((): void => {
        vi.clearAllMocks();
        vi.mocked(useUpdateCategory).mockReturnValue({
            mutate: vi.fn(),
            isPending: false,
        } as never);
        vi.mocked(useDeleteCategory).mockReturnValue({
            mutate: vi.fn(),
            isPending: false,
        } as never);
        vi.mocked(useSetCategoryBackground).mockReturnValue({
            mutate: setBackground,
            isPending: false,
        } as never);
        vi.mocked(useCategories).mockReturnValue({
            data: [category],
        } as never);
    });

    it('uploads the picked file', (): void => {
        render(<CategoryOverviewSettings category={category} />);

        expect(screen.getByText('No image')).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Remove' }),
        ).not.toBeInTheDocument();

        const file = new File(['x'], 'bg.png', { type: 'image/png' });
        fireEvent.change(screen.getByLabelText('Background Image'), {
            target: { files: [file] },
        });

        expect(useSetCategoryBackground).toHaveBeenCalledWith(
            'server-1',
            'cat-1',
        );
        expect(setBackground).toHaveBeenCalledWith(file);
    });

    it('previews the live background from the categories cache and removes it', (): void => {
        vi.mocked(useCategories).mockReturnValue({
            data: [
                {
                    ...category,
                    backgroundImage: '/api/v1/servers/banner/cat-1-bg.webp',
                },
            ],
        } as never);

        render(<CategoryOverviewSettings category={category} />);

        expect(
            screen.getByTestId('category-background-preview').style
                .backgroundImage,
        ).toContain('/api/v1/servers/banner/cat-1-bg.webp');

        fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
        expect(setBackground).toHaveBeenCalledWith(null);
    });
});
