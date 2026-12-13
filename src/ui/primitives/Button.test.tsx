import { fireEvent, render, screen } from '@testing-library/react';
import { Trash2 } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';

describe('Button', (): void => {
    it('restores its border after hover and calls supplied mouse handlers', (): void => {
        const onMouseEnter = vi.fn();
        const onMouseLeave = vi.fn();

        render(
            <Button onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
                Action
            </Button>,
        );

        const button = screen.getByRole('button');
        const originalBorderColor = button.style.borderColor;

        fireEvent.mouseEnter(button);
        expect(button.style.borderColor).toBe('var(--primary)');
        expect(onMouseEnter).toHaveBeenCalledTimes(1);

        fireEvent.mouseLeave(button);
        expect(button.style.borderColor).toBe(originalBorderColor);
        expect(onMouseLeave).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['sm', '14'],
        ['md', '16'],
        ['lg', '18'],
    ] as const)(
        'scales the default icon size for size %s',
        (size, expected): void => {
            render(
                <Button icon={Trash2} size={size}>
                    Remove
                </Button>,
            );

            const icon = screen.getByRole('button').querySelector('svg');
            expect(icon?.getAttribute('width')).toBe(expected);
        },
    );

    it('keeps an explicit iconSize', (): void => {
        render(
            <Button icon={Trash2} iconSize={20} size="sm">
                Remove
            </Button>,
        );

        const icon = screen.getByRole('button').querySelector('svg');
        expect(icon?.getAttribute('width')).toBe('20');
    });

    it('gives ghost buttons a hover background distinct from bg-subtle cards', (): void => {
        render(<Button variant="ghost">Remove</Button>);

        const button = screen.getByRole('button');
        fireEvent.mouseEnter(button);
        expect(button.style.backgroundColor).toBe('var(--bg-secondary)');
    });

    it('scales its padding by --button-padding-scale', (): void => {
        render(<Button>Action</Button>);

        expect(screen.getByRole('button').style.paddingInline).toBe(
            'calc(0.75rem * var(--button-padding-scale, 0.75))',
        );
    });
});
