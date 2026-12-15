import { StrictMode, Suspense } from 'react';

import '@fontsource-variable/bricolage-grotesque/opsz.css';
import '@fontsource-variable/onest/index.css';
import { LazyMotion, domAnimation } from 'framer-motion';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import { AppRoutes } from '@/AppRoutes';
import { InAppNotificationProvider } from '@/app/notifications/InAppNotificationProvider';
import { RootErrorBoundary } from '@/app/screens/RootErrorBoundary';
import { Seo } from '@/app/seo/Seo';
import { teardownWebPush } from '@/lib/pushClient';
import { LimitedAnimationsProvider } from '@/providers/LimitedAnimationsProvider';
import { QueryProvider } from '@/providers/QueryProvider';
import { StoreProvider } from '@/providers/StoreProvider';
import { ThemeProvider } from '@/providers/ThemeProvider';
import '@/sentry';
import '@/styles/index.css';
import { ToastProvider } from '@/ui/primitives/Toast';
import { hasAuthToken } from '@/utils/authToken';
import { isTauri } from '@/utils/tauri';

if (isTauri()) document.documentElement.classList.add('tauri');
if (__SLOP_GLASS_THEME) void import('@/styles/glass.css');

globalThis.addEventListener('auth-change', (): void => {
    if (!hasAuthToken()) {
        teardownWebPush().catch(console.error);
    }
});

if (
    import.meta.env.DEV &&
    import.meta.env.VITE_ENABLE_WCAG_PROFILER === 'true'
) {
    void import('@/dev/wcagProfiler').then((m): void => {
        m.startWcagProfiler(import.meta.env);
    });
}

if (
    import.meta.env.DEV &&
    import.meta.env.VITE_ENABLE_PERF_MONITOR !== 'false'
) {
    void import('@/dev/perfMonitor').then((m): void => {
        m.startPerfMonitor();
    });
}

createRoot(document.querySelector('#root')!).render(
    <StrictMode>
        <LazyMotion features={domAnimation}>
            <StoreProvider>
                <QueryProvider>
                    <ThemeProvider>
                        <ToastProvider>
                            <BrowserRouter>
                                <RootErrorBoundary>
                                    <LimitedAnimationsProvider>
                                        <InAppNotificationProvider>
                                            <Seo />
                                            <Suspense
                                                fallback={
                                                    <div className="flex h-screen items-center justify-center">
                                                        Loading...
                                                    </div>
                                                }
                                            >
                                                <AppRoutes />
                                            </Suspense>
                                        </InAppNotificationProvider>
                                    </LimitedAnimationsProvider>
                                </RootErrorBoundary>
                            </BrowserRouter>
                        </ToastProvider>
                    </ThemeProvider>
                </QueryProvider>
            </StoreProvider>
        </LazyMotion>
    </StrictMode>,
);
