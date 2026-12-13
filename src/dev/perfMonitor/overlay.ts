import type { FrameWindowSummary } from './stats';

const WIDTH = 180;
const HEIGHT = 50;
const GRAPH_MAX_MS = 100;

export interface PerfOverlay {
    pushFrame: (frameMs: number) => void;
    showSummary: (summary: FrameWindowSummary, domNodes: number) => void;
    setVisible: (visible: boolean) => void;
    destroy: () => void;
}

const fpsColor = (fps: number): string =>
    fps >= 55 ? '#7cfc00' : fps >= 30 ? '#ffd700' : '#ff4d4d';

const barColor = (ms: number): string =>
    ms <= 18 ? '#4caf50' : ms <= 34 ? '#ffc107' : '#f44336';

export const createPerfOverlay = (): PerfOverlay => {
    const box = document.createElement('div');
    Object.assign(box.style, {
        position: 'fixed',
        top: '6px',
        right: '6px',
        zIndex: 'var(--z-index-popout)',
        padding: '4px 6px',
        borderRadius: '6px',
        background: 'rgba(0, 0, 0, 0.8)',
        color: '#ddd',
        font: '11px/1.3 ui-monospace, monospace',
        pointerEvents: 'none',
    });
    const fpsLine = document.createElement('div');
    const detailLine = document.createElement('div');
    const canvas = document.createElement('canvas');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    Object.assign(canvas.style, {
        display: 'block',
        width: `${WIDTH}px`,
        height: `${HEIGHT}px`,
    });
    box.append(fpsLine, detailLine, canvas);
    document.body.append(box);

    const context = canvas.getContext('2d');
    context?.scale(dpr, dpr);
    const history: number[] = new Array<number>(WIDTH).fill(0);
    let visible = true;

    const y = (ms: number): number =>
        HEIGHT - (Math.min(ms, GRAPH_MAX_MS) / GRAPH_MAX_MS) * HEIGHT;

    const draw = (): void => {
        if (!context) return;
        context.clearRect(0, 0, WIDTH, HEIGHT);
        history.forEach((ms, x) => {
            context.fillStyle = barColor(ms);
            context.fillRect(x, y(ms), 1, HEIGHT - y(ms));
        });
        context.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        for (const ms of [16.7, 33.3]) {
            context.beginPath();
            context.moveTo(0, y(ms) + 0.5);
            context.lineTo(WIDTH, y(ms) + 0.5);
            context.stroke();
        }
    };

    return {
        pushFrame: (frameMs): void => {
            history.push(frameMs);
            history.shift();
            if (visible) draw();
        },
        showSummary: (summary, domNodes): void => {
            fpsLine.textContent = `${summary.fps} fps · worst ${Math.round(summary.worstMs)} ms`;
            fpsLine.style.color = fpsColor(summary.fps);
            detailLine.textContent = `p95 ${Math.round(summary.p95Ms)} ms · ${summary.longFrames} long · ${domNodes} nodes`;
        },
        setVisible: (next): void => {
            visible = next;
            box.style.display = next ? '' : 'none';
        },
        destroy: (): void => {
            box.remove();
        },
    };
};
