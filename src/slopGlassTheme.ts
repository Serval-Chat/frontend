const STORAGE_KEY = 'slopGlassTheme';

export const setSlopGlassTheme = (enabled: boolean): void => {
    try {
        localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch {
        return;
    }
    globalThis.setTimeout((): void => {
        globalThis.location.reload();
    }, 600);
};
