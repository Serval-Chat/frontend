import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CategoryBackgroundDemo } from './CategoryBackgroundDemo';

vi.mock('@tanstack/react-virtual', () => ({
    useVirtualizer: (options: { count: number }) => ({
        getVirtualItems: () =>
            Array.from({ length: options.count }, (_, i) => ({
                index: i,
                start: i * 32,
                end: (i + 1) * 32,
                key: i,
            })),
        getTotalSize: (): number => options.count * 32,
        measurementsCache: Array.from({ length: options.count }, (_, i) => ({
            start: i * 32,
            end: (i + 1) * 32,
        })),
        measureElement: vi.fn(),
    }),
}));

const renderDemo = (): void => {
    render(
        <QueryClientProvider client={new QueryClient()}>
            <CategoryBackgroundDemo />
        </QueryClientProvider>,
    );
};

const pickFile = (): File => {
    const file = new File(['x'], 'bg.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Test background'), {
        target: { files: [file] },
    });
    return file;
};

describe('CategoryBackgroundDemo', (): void => {
    const createObjectURL = vi.fn(() => 'blob:local-test');
    const revokeObjectURL = vi.fn();

    beforeEach((): void => {
        createObjectURL.mockClear();
        revokeObjectURL.mockClear();
        vi.stubGlobal('URL', {
            ...URL,
            createObjectURL,
            revokeObjectURL,
        });
    });

    afterEach((): void => {
        vi.unstubAllGlobals();
    });

    it('renders the requested number of test channels under the background', (): void => {
        renderDemo();
        pickFile();
        const background = screen.getByTestId('category-background-with-image');
        expect(background.style.height).toBe(`${9 * 32 - 12}px`);

        fireEvent.change(
            screen.getByLabelText('Test channels in the category'),
            {
                target: { value: '25' },
            },
        );

        expect(screen.getByText('test-channel-25')).toBeInTheDocument();
        expect(
            screen.getByTestId('category-background-with-image').style.height,
        ).toBe(`${26 * 32 - 12}px`);
        expect(
            screen.queryByTestId('category-background-without-image'),
        ).not.toBeInTheDocument();
    });

    it('clamps the channel count', (): void => {
        renderDemo();
        const input = screen.getByLabelText('Test channels in the category');

        fireEvent.change(input, { target: { value: '5000' } });
        expect(input).toHaveValue(200);

        fireEvent.change(input, { target: { value: '-4' } });
        expect(input).toHaveValue(0);
    });

    it('swaps in a picked local file and clears it', (): void => {
        renderDemo();
        expect(
            screen.queryByTestId('category-background-with-image'),
        ).not.toBeInTheDocument();

        const file = pickFile();

        expect(createObjectURL).toHaveBeenCalledWith(file);
        expect(
            screen.getByTestId('category-background-with-image').style
                .backgroundImage,
        ).toContain('blob:local-test');

        fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
        expect(
            screen.queryByTestId('category-background-with-image'),
        ).not.toBeInTheDocument();
    });

    it('loads the bundled serval image without going over the network', async (): Promise<void> => {
        const servalBlob = new Blob(['png'], { type: 'image/png' });
        const fetchMock = vi.fn(async () => new Response(servalBlob));
        vi.stubGlobal('fetch', fetchMock);
        renderDemo();

        fireEvent.click(screen.getByRole('button', { name: 'Serval' }));

        await waitFor((): void => {
            expect(
                screen.getByTestId('category-background-with-image').style
                    .backgroundImage,
            ).toContain('blob:local-test');
        });
        expect(fetchMock).toHaveBeenCalledWith('/serval.png');
    });

    it('revokes a picked image once it is replaced, cleared or unmounted', (): void => {
        createObjectURL
            .mockReturnValueOnce('blob:first')
            .mockReturnValueOnce('blob:second');
        const { unmount } = render(
            <QueryClientProvider client={new QueryClient()}>
                <CategoryBackgroundDemo />
            </QueryClientProvider>,
        );

        pickFile();
        expect(revokeObjectURL).not.toHaveBeenCalled();

        pickFile();
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:first');

        fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:second');

        pickFile();
        unmount();
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:local-test');
    });

    it('never revokes the shared serval image', async (): Promise<void> => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response(new Blob(['png']))),
        );
        renderDemo();

        fireEvent.click(screen.getByRole('button', { name: 'Serval' }));
        await screen.findByTestId('category-background-with-image');
        fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

        expect(
            screen.queryByTestId('category-background-with-image'),
        ).not.toBeInTheDocument();
        expect(revokeObjectURL).not.toHaveBeenCalled();
    });
});
