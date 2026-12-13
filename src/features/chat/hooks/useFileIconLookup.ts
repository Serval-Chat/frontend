import { useSyncExternalStore } from 'react';

import type { getIcon } from 'material-file-icons';

type GetIcon = typeof getIcon;

let lookup: GetIcon | null = null;
let started = false;
const listeners = new Set<() => void>();

const start = (): void => {
    if (started) return;
    started = true;
    void import('material-file-icons').then((module): void => {
        lookup = module.getIcon;
        listeners.forEach((listener): void => {
            listener();
        });
    });
};

const subscribe = (listener: () => void): (() => void) => {
    start();
    listeners.add(listener);
    return (): void => {
        listeners.delete(listener);
    };
};

export const useFileIconLookup = (): GetIcon | null =>
    useSyncExternalStore(
        subscribe,
        () => lookup,
        () => null,
    );
