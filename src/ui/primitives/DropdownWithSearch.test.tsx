import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DropdownWithSearch } from './DropdownWithSearch';
import { useEscapeToClose } from './useEscapeToClose';

const options = [
    { id: 'pl', label: 'Poland' },
    { id: 'pt', label: 'Portugal' },
    { id: 'jp', label: 'Japan' },
];

beforeEach(() => {
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe = vi.fn();
            disconnect = vi.fn();
            unobserve = vi.fn();
        },
    );
});

afterEach(() => {
    vi.unstubAllGlobals();
});

const renderCountryDropdown = (onChange = vi.fn()) =>
    render(
        <DropdownWithSearch
            aria-label="Country"
            options={options}
            value={null}
            onChange={onChange}
        />,
    );

const trigger = (): HTMLElement =>
    screen.getByRole('button', { name: /^Country:/ });
const search = (): HTMLElement | null =>
    screen.queryByPlaceholderText('Search...');

describe('DropdownWithSearch', () => {
    it('names the trigger with its label and the current selection', () => {
        render(
            <DropdownWithSearch
                aria-label="Country"
                options={options}
                value="pl"
                onChange={vi.fn()}
            />,
        );

        expect(
            screen.getByRole('button', { name: 'Country: Poland' }),
        ).toHaveAttribute('aria-expanded', 'false');
    });

    it('falls back to the placeholder in the name when nothing is selected', () => {
        render(
            <DropdownWithSearch
                aria-label="Country"
                options={options}
                placeholder="Choose a country"
                value={null}
                onChange={vi.fn()}
            />,
        );

        expect(
            screen.getByRole('button', { name: 'Country: Choose a country' }),
        ).toBeInTheDocument();
    });

    it('filters by search and selects an option', () => {
        const onChange = vi.fn();
        render(
            <DropdownWithSearch
                aria-label="Country"
                options={options}
                value={null}
                onChange={onChange}
            />,
        );

        fireEvent.click(screen.getByRole('button', { name: /^Country:/ }));
        fireEvent.change(screen.getByPlaceholderText('Search...'), {
            target: { value: 'po' },
        });

        expect(
            screen.queryByRole('button', { name: 'Japan' }),
        ).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Portugal' }));
        expect(onChange).toHaveBeenCalledWith('pt');
    });

    it('cannot be opened or cleared while disabled', () => {
        render(
            <DropdownWithSearch
                disabled
                aria-label="Country"
                options={options}
                value="pl"
                onChange={vi.fn()}
            />,
        );

        const trigger = screen.getByRole('button', { name: /^Country:/ });
        expect(trigger).toBeDisabled();
        fireEvent.click(trigger);
        expect(
            screen.queryByPlaceholderText('Search...'),
        ).not.toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Clear selection' }),
        ).not.toBeInTheDocument();
    });
});

describe('DropdownWithSearch closing', () => {
    it('closes on Escape and forgets the search', () => {
        renderCountryDropdown();

        fireEvent.click(trigger());
        fireEvent.change(search()!, { target: { value: 'po' } });
        fireEvent.keyDown(window, { key: 'Escape' });

        expect(search()).not.toBeInTheDocument();
        fireEvent.click(trigger());
        expect(search()).toHaveValue('');
        expect(
            screen.getByRole('button', { name: 'Japan' }),
        ).toBeInTheDocument();
    });

    it('only closes itself on Escape when it sits inside another overlay', () => {
        const closeModal = vi.fn();
        const FakeModal = () => {
            useEscapeToClose(true, closeModal);
            return (
                <DropdownWithSearch
                    aria-label="Country"
                    options={options}
                    value={null}
                    onChange={vi.fn()}
                />
            );
        };
        render(<FakeModal />);

        fireEvent.click(trigger());
        fireEvent.keyDown(window, { key: 'Escape' });

        expect(search()).not.toBeInTheDocument();
        expect(closeModal).not.toHaveBeenCalled();

        fireEvent.keyDown(window, { key: 'Escape' });
        expect(closeModal).toHaveBeenCalledTimes(1);
    });

    it('closes when clicking outside, but not when clicking into its own search box', () => {
        renderCountryDropdown();

        fireEvent.click(trigger());
        fireEvent.mouseDown(search()!);
        expect(search()).toBeInTheDocument();

        fireEvent.mouseDown(document.body);
        expect(search()).not.toBeInTheDocument();
    });

    it('closes when the trigger is clicked again', () => {
        renderCountryDropdown();

        fireEvent.click(trigger());
        expect(trigger()).toHaveAttribute('aria-expanded', 'true');
        fireEvent.click(trigger());

        expect(search()).not.toBeInTheDocument();
        expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    });
});

describe('DropdownWithSearch list placement', () => {
    it('renders the list outside a clipping container so it cannot be cut off', () => {
        render(
            <div data-testid="clip" style={{ overflow: 'hidden', height: 40 }}>
                <DropdownWithSearch
                    aria-label="Country"
                    options={options}
                    value={null}
                    onChange={vi.fn()}
                />
            </div>,
        );

        fireEvent.click(trigger());

        expect(screen.getByTestId('clip')).not.toContainElement(search());
        expect(document.body).toContainElement(search());
    });

    it('focuses the search box when it opens, so typing filters straight away', () => {
        renderCountryDropdown();

        fireEvent.click(trigger());

        expect(search()).toHaveFocus();
    });
});

describe('DropdownWithSearch keyboard', () => {
    it('picks the only remaining match on Enter', () => {
        const onChange = vi.fn();
        renderCountryDropdown(onChange);

        fireEvent.click(trigger());
        fireEvent.change(search()!, { target: { value: 'pol' } });
        fireEvent.keyDown(search()!, { key: 'Enter' });

        expect(onChange).toHaveBeenCalledWith('pl');
        expect(search()).not.toBeInTheDocument();
    });

    it('does nothing on Enter while more than one option matches', () => {
        const onChange = vi.fn();
        renderCountryDropdown(onChange);

        fireEvent.click(trigger());
        fireEvent.change(search()!, { target: { value: 'p' } });
        fireEvent.keyDown(search()!, { key: 'Enter' });

        expect(onChange).not.toHaveBeenCalled();
        expect(search()).toBeInTheDocument();
    });
});
