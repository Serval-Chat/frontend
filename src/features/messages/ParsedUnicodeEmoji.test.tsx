import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ParsedUnicodeEmoji } from './ParsedUnicodeEmoji';

describe('ParsedUnicodeEmoji', (): void => {
    it('exposes the emoji short name through an image role', (): void => {
        render(<ParsedUnicodeEmoji content="🙏" />);

        expect(screen.getByRole('img', { name: 'pray' })).toBeInTheDocument();
    });

    it('stays out of the accessibility tree and has no hover title when decorative', (): void => {
        const { container } = render(
            <ParsedUnicodeEmoji decorative content="🙏" />,
        );

        expect(screen.queryByRole('img')).not.toBeInTheDocument();
        expect(screen.queryByTitle('pray')).not.toBeInTheDocument();
        expect(container.firstElementChild).toHaveAttribute(
            'aria-hidden',
            'true',
        );
    });
});
