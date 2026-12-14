import { useEffect } from 'react';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminBadges } from './AdminBadges';

const createBadge = vi.fn();
const setBadgeIcon = vi.fn();
const showToast = vi.fn();

vi.mock('@/features/admin/hooks/useAdminBadges', () => ({
    useAdminBadges: () => ({ data: [], isLoading: false, error: null }),
    useCreateAdminBadge: () => ({ mutate: createBadge, isPending: false }),
    useUpdateAdminBadge: () => ({ mutate: vi.fn(), isPending: false }),
    useSetAdminBadgeIcon: () => ({ mutate: setBadgeIcon, isPending: false }),
    useDeleteAdminBadge: () => ({ mutate: vi.fn(), isPending: false }),
    useAssignBadgeToUser: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('@/features/admin/hooks/useAdminUsers', () => ({
    useAdminUsers: () => ({ data: [], isLoading: false }),
}));

vi.mock('@/features/settings/ImageCropModal', () => ({
    ImageCropModal: ({
        imageFile,
        onConfirm,
    }: {
        imageFile: File | null;
        onConfirm: (file: File) => void;
    }) => {
        useEffect((): void => {
            if (imageFile) onConfirm(imageFile);
        }, [imageFile, onConfirm]);
        return null;
    },
}));

vi.mock('@/ui/primitives/Toast', async () => ({
    ...(await vi.importActual('@/ui/primitives/Toast')),
    useToast: () => ({ showToast }),
}));

describe('AdminBadges editor', (): void => {
    beforeEach((): void => {
        vi.clearAllMocks();
        createBadge.mockImplementation(
            (
                payload: { id: string },
                opts: { onSuccess: (b: object) => void },
            ) => {
                opts.onSuccess({ ...payload });
            },
        );
        setBadgeIcon.mockImplementation(
            (_vars: unknown, opts: { onError: (e: Error) => void }) => {
                opts.onError(new Error('Invalid image file'));
            },
        );
    });

    it('closes after create when the image upload fails, so Save cannot re-create', async (): Promise<void> => {
        render(<AdminBadges />);
        fireEvent.click(screen.getByText('New badge'));

        fireEvent.change(screen.getByPlaceholderText('bug_hunter'), {
            target: { value: 'tester' },
        });
        fireEvent.change(screen.getByPlaceholderText('Bug Hunter'), {
            target: { value: 'Tester' },
        });
        fireEvent.change(screen.getByPlaceholderText('Shown on hover'), {
            target: { value: 'Tests things' },
        });
        const fileInput = document.querySelector('input[type="file"]');
        fireEvent.change(fileInput as Element, {
            target: {
                files: [new File(['x'], 'icon.png', { type: 'image/png' })],
            },
        });

        fireEvent.click(screen.getByText('Save'));

        expect(createBadge).toHaveBeenCalledTimes(1);
        expect(setBadgeIcon).toHaveBeenCalledTimes(1);
        expect(showToast).toHaveBeenCalledWith(
            'Badge created, but the image update failed: Invalid image file',
            'error',
        );
        await waitFor((): void => {
            expect(screen.queryByText('Create Badge')).toBeNull();
        });
    });
});
