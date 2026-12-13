import { describe, expect, it } from 'vitest';

import { summarizeFrames } from './stats';

describe('summarizeFrames', () => {
    it('returns nothing for an empty window', () => {
        expect(summarizeFrames([], 5000)).toBeNull();
    });

    it('derives fps from the window length, not the frame times', () => {
        const frames = new Array<number>(50).fill(16.7);
        expect(summarizeFrames(frames, 5000)?.fps).toBe(10);
    });

    it('reports percentiles, the worst frame and long frames', () => {
        const frames = [...new Array<number>(18).fill(16), 60, 220];
        expect(summarizeFrames(frames, 1000)).toEqual({
            frames: 20,
            fps: 20,
            p50Ms: 16,
            p95Ms: 220,
            worstMs: 220,
            longFrames: 2,
        });
    });
});
