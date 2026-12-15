/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_API_BASE_URL: string;
    readonly VITE_WEB_URL?: string;
    readonly VITE_ALTERNATIVE_URLS: string;
    readonly VITE_MAX_MESSAGE_LENGTH: number;
    readonly VITE_ENABLE_SENTRY: string;
    readonly VITE_ENABLE_WCAG_PROFILER?: string;
    readonly VITE_ENABLE_PERF_MONITOR?: string;
    readonly VITE_TURNSTILE_SITE_KEY?: string;
    readonly VITE_PROJ_LEVEL: 'release' | 'development';
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}

declare const __TAURI_BUILD__: boolean;
// eslint-disable-next-line no-var
declare var __SLOP_GLASS_THEME: boolean;
