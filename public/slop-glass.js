try {
    globalThis.__SLOP_GLASS_THEME =
        localStorage.getItem('slopGlassTheme') === 'true';
} catch {
    globalThis.__SLOP_GLASS_THEME = false;
}
