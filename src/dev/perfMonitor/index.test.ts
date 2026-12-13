import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PERF_LOG_URL, startPerfMonitor } from './index';

describe('startPerfMonitor', () => {
    let frameCallbacks: FrameRequestCallback[] = [];
    let now = 0;
    let stop: () => void = () => undefined;

    const runFrames = (count: number, frameMs: number): void => {
        for (let i = 0; i < count; i++) {
            now += frameMs;
            const callbacks = frameCallbacks;
            frameCallbacks = [];
            for (const callback of callbacks) callback(now);
        }
    };

    beforeEach(() => {
        vi.useFakeTimers();
        frameCallbacks = [];
        now = 0;
        vi.spyOn(performance, 'now').mockImplementation(() => now);
        vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
            (cb: FrameRequestCallback) => {
                frameCallbacks.push(cb);
                return frameCallbacks.length;
            },
        );
        vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(
            () => undefined,
        );
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
            null,
        );
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null));
    });

    afterEach(() => {
        stop();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    const sentRecords = (): Record<string, unknown>[] =>
        vi
            .mocked(fetch)
            .mock.calls.filter(([url]) => url === PERF_LOG_URL)
            .map(([, init]) => JSON.parse(String(init?.body)));

    it('logs a summary of each window of frames to the dev server', () => {
        stop = startPerfMonitor();
        runFrames(1, 0);
        runFrames(100, 20);
        runFrames(2, 120);
        vi.advanceTimersByTime(5000);

        const [record] = sentRecords();
        expect(record).toMatchObject({
            frames: 102,
            worstMs: 120,
            longFrames: 2,
            platform: 'web',
            path: '/',
        });
        expect(record?.domNodes).toBeGreaterThan(0);
    });

    it('does not log windows with no frames', () => {
        stop = startPerfMonitor();
        vi.advanceTimersByTime(5000);
        expect(sentRecords()).toHaveLength(0);
    });

    it('toggles the overlay with Ctrl+Shift+F and remembers it', () => {
        stop = startPerfMonitor();
        const overlay = document.body.lastElementChild as HTMLElement;
        expect(overlay.style.display).toBe('');

        window.dispatchEvent(
            new KeyboardEvent('keydown', {
                code: 'KeyF',
                ctrlKey: true,
                shiftKey: true,
            }),
        );
        expect(overlay.style.display).toBe('none');
        stop();

        stop = startPerfMonitor();
        expect(
            (document.body.lastElementChild as HTMLElement).style.display,
        ).toBe('none');
    });
});
