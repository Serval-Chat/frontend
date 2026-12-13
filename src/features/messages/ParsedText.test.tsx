import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import type { ASTNode } from '@/utils/textParser/types';

import { ParsedText } from './ParsedText';

const linkNode = {
    type: 'link',
    url: 'https://example.com',
    text: 'example',
} as ASTNode;

const renderLink = (size?: 'lg'): HTMLElement => {
    render(
        <MemoryRouter>
            <ParsedText nodes={[linkNode]} size={size} />
        </MemoryRouter>,
    );
    return screen.getByRole('link', { name: 'example' });
};

describe('ParsedText links', () => {
    it('inherit the surrounding font size when no size is given', () => {
        const link = renderLink();

        expect(link).toHaveClass('text-[length:inherit]');
        expect(link).not.toHaveClass('text-base');
    });

    it('use the explicit size when one is given', () => {
        const link = renderLink('lg');

        expect(link).toHaveClass('text-lg');
        expect(link).not.toHaveClass('text-[length:inherit]');
    });
});
