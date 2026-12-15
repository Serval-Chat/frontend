import type React from 'react';

import { resolveApiUrl } from '@/utils/apiUrl';

import type { CategoryBackground } from './channelListModel';

export const CategoryBackgrounds = ({
    backgrounds,
}: {
    backgrounds: CategoryBackground[];
}): React.ReactNode =>
    backgrounds.map(
        (background): React.ReactNode => (
            <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 overflow-hidden rounded-md bg-cover bg-center"
                data-testid={`category-background-${background.categoryId}`}
                key={background.categoryId}
                style={{
                    top: background.top,
                    height: background.height,
                    backgroundImage: `url("${resolveApiUrl(background.image) ?? ''}")`,
                }}
            >
                <div className="h-full w-full bg-bg-primary/70" />
            </div>
        ),
    );
