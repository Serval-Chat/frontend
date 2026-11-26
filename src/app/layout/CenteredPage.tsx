import React from 'react';

import { Box } from '@/ui/primitives/Box';

import { DefaultBackground } from './DefaultBackground';

interface CenteredPageProps {
    children: React.ReactNode;
}

export const CenteredPage = ({ children }: CenteredPageProps) => (
    <Box className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-background p-md">
        <DefaultBackground />
        {children}
    </Box>
);
