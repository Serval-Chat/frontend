import { isTauri } from '@/utils/tauri';

import { createPerfOverlay } from './overlay';
import { type FrameWindowSummary, summarizeFrames } from './stats';

export const PERF_LOG_URL = '/__perf-log';
const LOG_INTERVAL_MS = 5000;
const OVERLAY_REFRESH_MS = 500;
const OVERLAY_HIDDEN_KEY = 'serchat:perf-overlay-hidden';

export interface PerfLogRecord extends FrameWindowSummary {
    t: string;
    session: string;
    platform: 'tauri' | 'web';
    path: string;
    domNodes: number;
    focused: boolean;
}

const readOverlayHidden = (): boolean => {
    try {
        return localStorage.getItem(OVERLAY_HIDDEN_KEY) === 'true';
    } catch {
        return false;
    }
};

const writeOverlayHidden = (hidden: boolean): void => {
    try {
        if (hidden) localStorage.setItem(OVERLAY_HIDDEN_KEY, 'true');
        else localStorage.removeItem(OVERLAY_HIDDEN_KEY);
    } catch {
        return;
    }
};

const sendRecord = (record: PerfLogRecord): void => {
    void fetch(PERF_LOG_URL, {
        method: 'POST',
        body: JSON.stringify(record),
        keepalive: true,
    }).catch(() => undefined);
};

export const startPerfMonitor = (): (() => void) => {
    const session = Math.random().toString(36).slice(2, 10);
    const platform = isTauri() ? 'tauri' : 'web';
    const overlay = createPerfOverlay();
    let overlayHidden = readOverlayHidden();
    overlay.setVisible(!overlayHidden);

    let logFrames: number[] = [];
    let logStart = performance.now();
    let overlayFrames: number[] = [];
    let overlayStart = logStart;
    let lastFrame: number | null = null;
    let rafId = 0;

    const domNodeCount = (): number =>
        document.getElementsByTagName('*').length;

    const flushLog = (now: number): void => {
        const summary = summarizeFrames(logFrames, now - logStart);
        logFrames = [];
        logStart = now;
        if (!summary) return;
        sendRecord({
            t: new Date().toISOString(),
            session,
            platform,
            path: location.pathname,
            domNodes: domNodeCount(),
            focused: document.hasFocus(),
            ...summary,
        });
    };

    const onFrame = (now: number): void => {
        if (lastFrame !== null && document.visibilityState === 'visible') {
            const frameMs = now - lastFrame;
            logFrames.push(frameMs);
            overlayFrames.push(frameMs);
            overlay.pushFrame(frameMs);
        }
        lastFrame = now;

        if (now - overlayStart >= OVERLAY_REFRESH_MS) {
            const summary = summarizeFrames(overlayFrames, now - overlayStart);
            if (summary && !overlayHidden)
                overlay.showSummary(summary, domNodeCount());
            overlayFrames = [];
            overlayStart = now;
        }
        rafId = requestAnimationFrame(onFrame);
    };
    rafId = requestAnimationFrame(onFrame);

    const logTimer = window.setInterval(() => {
        flushLog(performance.now());
    }, LOG_INTERVAL_MS);

    const onVisibilityChange = (): void => {
        lastFrame = null;
        if (document.visibilityState === 'hidden') flushLog(performance.now());
    };
    const onKeyDown = (event: KeyboardEvent): void => {
        if (!event.ctrlKey || !event.shiftKey || event.code !== 'KeyF') return;
        event.preventDefault();
        overlayHidden = !overlayHidden;
        writeOverlayHidden(overlayHidden);
        overlay.setVisible(!overlayHidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('keydown', onKeyDown);

    return (): void => {
        cancelAnimationFrame(rafId);
        window.clearInterval(logTimer);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('keydown', onKeyDown);
        overlay.destroy();
    };
};
