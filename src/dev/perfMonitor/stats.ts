export const LONG_FRAME_MS = 50;

export interface FrameWindowSummary {
    frames: number;
    fps: number;
    p50Ms: number;
    p95Ms: number;
    worstMs: number;
    longFrames: number;
}

const round1 = (value: number): number => Math.round(value * 10) / 10;

export const summarizeFrames = (
    frameMs: readonly number[],
    windowMs: number,
): FrameWindowSummary | null => {
    if (frameMs.length === 0 || windowMs <= 0) return null;
    const sorted = [...frameMs].sort((a, b) => a - b);
    const at = (fraction: number): number =>
        sorted[
            Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))
        ]!;
    return {
        frames: sorted.length,
        fps: Math.round((sorted.length * 1000) / windowMs),
        p50Ms: round1(at(0.5)),
        p95Ms: round1(at(0.95)),
        worstMs: round1(sorted[sorted.length - 1]!),
        longFrames: sorted.filter((ms) => ms >= LONG_FRAME_MS).length,
    };
};
