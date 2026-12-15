import type React from 'react';

import { resolveApiUrl } from '@/utils/apiUrl';

import type { RowBackground } from './channelListModel';

const CATEGORY_GAP_PX = 12;

export const CategoryBackgroundSlice = ({
    background,
    testId,
}: {
    background: RowBackground;
    testId: string;
}): React.ReactNode => (
    <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
    >
        <div
            className="absolute inset-x-0 overflow-hidden rounded-md bg-cover bg-center"
            data-testid={testId}
            style={{
                top: background.offset + CATEGORY_GAP_PX,
                height: background.height - CATEGORY_GAP_PX,
                backgroundImage: `url("${resolveApiUrl(background.image) ?? ''}")`,
            }}
        >
            <div
                className={
                    __SLOP_GLASS_THEME
                        ? 'h-full w-full bg-(--background)/70'
                        : 'h-full w-full bg-bg-primary/70'
                }
            />
        </div>
    </div>
);
