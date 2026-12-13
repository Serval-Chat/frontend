import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useSmartPosition } from './useSmartPosition';

const VIEWPORT = { width: 1000, height: 800 };
const ELEMENT = { width: 200, height: 300 };

const elementRef = (): { current: HTMLElement } => {
    const element = document.createElement('div');
    Object.defineProperty(element, 'offsetWidth', { value: ELEMENT.width });
    Object.defineProperty(element, 'offsetHeight', { value: ELEMENT.height });
    return { current: element };
};

const triggerAt = (rect: {
    top: number;
    left: number;
    width?: number;
    height?: number;
}): { current: HTMLElement } => {
    const element = document.createElement('button');
    const width = rect.width ?? 160;
    const height = rect.height ?? 40;
    element.getBoundingClientRect = (): DOMRect =>
        ({
            top: rect.top,
            left: rect.left,
            right: rect.left + width,
            bottom: rect.top + height,
            width,
            height,
        }) as DOMRect;
    return { current: element };
};

beforeEach(() => {
    vi.stubGlobal('innerWidth', VIEWPORT.width);
    vi.stubGlobal('innerHeight', VIEWPORT.height);
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe = vi.fn();
            disconnect = vi.fn();
        },
    );
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('useSmartPosition', () => {
    it('keeps the default right-hand placement for side menus', () => {
        const { result } = renderHook(() =>
            useSmartPosition({
                isOpen: true,
                elementRef: elementRef(),
                triggerRef: triggerAt({ top: 100, left: 100 }),
                offset: 10,
            }),
        );

        expect(result.current).toEqual({ x: 270, y: 100 });
    });

    it('opens below the trigger, aligned to its left edge, with bottom placement', () => {
        const { result } = renderHook(() =>
            useSmartPosition({
                isOpen: true,
                elementRef: elementRef(),
                triggerRef: triggerAt({ top: 100, left: 100 }),
                offset: 8,
                placement: 'bottom',
            }),
        );

        expect(result.current).toEqual({ x: 100, y: 148 });
    });

    it('flips above the trigger when there is no room below', () => {
        const { result } = renderHook(() =>
            useSmartPosition({
                isOpen: true,
                elementRef: elementRef(),
                triggerRef: triggerAt({ top: 600, left: 100 }),
                offset: 8,
                placement: 'bottom',
            }),
        );

        expect(result.current).toEqual({ x: 100, y: 292 });
    });

    it('stays inside the viewport when there is room neither above nor below', () => {
        const { result } = renderHook(() =>
            useSmartPosition({
                isOpen: true,
                elementRef: elementRef(),
                triggerRef: triggerAt({ top: 200, left: 100, height: 400 }),
                offset: 8,
                padding: 16,
                placement: 'bottom',
            }),
        );

        expect(result.current.y).toBe(VIEWPORT.height - ELEMENT.height - 16);
    });

    it('stays above while open even after shrinking enough to fit below', () => {
        let height = ELEMENT.height;
        const element = document.createElement('div');
        Object.defineProperty(element, 'offsetWidth', { value: ELEMENT.width });
        Object.defineProperty(element, 'offsetHeight', { get: () => height });
        const triggerRef = triggerAt({ top: 600, left: 100 });

        const { result, rerender } = renderHook(
            ({ isOpen }) =>
                useSmartPosition({
                    isOpen,
                    elementRef: { current: element },
                    triggerRef,
                    offset: 8,
                    placement: 'bottom',
                }),
            { initialProps: { isOpen: true } },
        );
        expect(result.current.y).toBe(292);

        height = 50;
        act(() => {
            globalThis.dispatchEvent(new Event('resize'));
        });
        expect(result.current.y).toBe(600 - 50 - 8);

        rerender({ isOpen: false });
        rerender({ isOpen: true });
        expect(result.current.y).toBe(648);
    });
});
