import React, { createContext, use } from 'react';

const OpenPinsContext = createContext<(() => void) | null>(null);

export const OpenPinsProvider = ({
    openPins,
    children,
}: {
    openPins: () => void;
    children: React.ReactNode;
}) => (
    <OpenPinsContext.Provider value={openPins}>
        {children}
    </OpenPinsContext.Provider>
);

// eslint-disable-next-line react-refresh/only-export-components
export const useOpenPins = (): (() => void) | null => use(OpenPinsContext);
