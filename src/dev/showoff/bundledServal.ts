import { useEffect, useState } from 'react';

let cached: Promise<string | null> | null = null;

// A blob URL, because resolveApiUrl would send a relative path to the API host
// and an absolute one through the file proxy. Shared, so never revoke it.
export const loadBundledServal = (): Promise<string | null> => {
    cached ??= fetch('/serval.png')
        .then(async (response) =>
            response.ok ? URL.createObjectURL(await response.blob()) : null,
        )
        .catch((): null => null)
        .then((url) => {
            if (url === null) cached = null;
            return url;
        });
    return cached;
};

export const useBundledServal = (): string | undefined => {
    const [url, setUrl] = useState<string | undefined>();
    useEffect((): (() => void) => {
        let active = true;
        void loadBundledServal().then((loaded): void => {
            if (active && loaded !== null) setUrl(loaded);
        });
        return (): void => {
            active = false;
        };
    }, []);
    return url;
};
