export const MESSAGE_WINDOW_RADIUS = 60;

export interface MessageWindow {
    start: number;
    end: number;
}

export const getMessageWindow = (
    length: number,
    centerIndex: number | null,
    radius: number = MESSAGE_WINDOW_RADIUS,
): MessageWindow => {
    const size = radius * 2 + 1;
    if (centerIndex === null || centerIndex < 0) {
        return { start: Math.max(0, length - size), end: length };
    }
    const start = Math.max(0, Math.min(centerIndex - radius, length - size));
    return { start, end: Math.min(length, start + size) };
};
