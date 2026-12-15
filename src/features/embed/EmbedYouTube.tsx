import { useState } from 'react';

import { Play } from 'lucide-react';

import type { Embed } from '@/types/embed';
import { Link } from '@/ui/primitives/Link';
import { Pressable } from '@/ui/primitives/Pressable';
import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';
import { getSafeUrl } from '@/utils/proxy';

interface EmbedYouTubeProps {
    embed: Embed;
    videoUrl: string;
    variant: 'preview' | 'chat';
    isDeleted?: boolean;
    onResize?: () => void;
}

const withAutoplay = (videoUrl: string): string => {
    const url = new URL(videoUrl);
    url.searchParams.set('autoplay', '1');
    return url.toString();
};

export const EmbedYouTube = ({
    embed,
    videoUrl,
    variant,
    isDeleted,
    onResize,
}: EmbedYouTubeProps) => {
    const isShorts = embed.url?.includes('/shorts/') ?? false;
    const [playing, setPlaying] = useState(false);
    const thumbnailUrl = embed.image?.url
        ? getSafeUrl(embed.image.url)
        : undefined;
    const title = embed.title ?? 'YouTube video';
    return (
        <div
            className={cn(
                'mt-1 flex w-full flex-col overflow-hidden rounded-md',
                isShorts ? 'max-w-[300px]' : 'max-w-[520px]',
            )}
            style={{
                borderLeft: '4px solid #ff0000',
            }}
        >
            <div
                className={cn(
                    'glass flex w-full flex-col rounded-r-md',
                    variant === 'preview' ? 'bg-embed-bg' : 'bg-embed-bg/70',
                )}
            >
                {/* Provider */}
                <div className="px-4 pt-3 pb-1">
                    <Text
                        as="p"
                        className={cn(
                            'mb-0.5 text-xs',
                            isDeleted
                                ? 'text-danger/80'
                                : 'text-muted-foreground',
                        )}
                    >
                        {embed.provider?.url ? (
                            <Link
                                className="hover:underline"
                                href={embed.provider.url}
                                size="inherit"
                            >
                                {embed.provider.name ?? 'YouTube'}
                            </Link>
                        ) : (
                            (embed.provider?.name ?? 'YouTube')
                        )}
                    </Text>

                    {/* Title */}
                    {embed.title ? (
                        <Text
                            as="p"
                            className={cn(
                                'mb-0.5 text-sm font-semibold',
                                isDeleted ? 'text-danger' : 'text-foreground',
                            )}
                        >
                            {embed.url ? (
                                <Link
                                    className="text-primary hover:underline"
                                    href={embed.url}
                                    size="inherit"
                                >
                                    {embed.title}
                                </Link>
                            ) : (
                                embed.title
                            )}
                        </Text>
                    ) : null}

                    {/* Author / channel */}
                    {embed.author?.name ? (
                        <Text
                            as="p"
                            className={cn(
                                'mb-2 text-xs',
                                isDeleted
                                    ? 'text-danger/80'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {embed.author.url ? (
                                <Link
                                    className="hover:underline"
                                    href={embed.author.url}
                                    size="inherit"
                                >
                                    {embed.author.name}
                                </Link>
                            ) : (
                                embed.author.name
                            )}
                        </Text>
                    ) : null}
                </div>

                <div
                    className={cn(
                        'relative w-full overflow-hidden',
                        isDeleted && 'opacity-50 grayscale',
                    )}
                    style={{
                        aspectRatio: isShorts ? '9 / 16' : '16 / 9',
                    }}
                >
                    {playing ? (
                        <iframe
                            allowFullScreen
                            allow="autoplay; encrypted-media; picture-in-picture"
                            className="absolute inset-0 h-full w-full"
                            referrerPolicy="strict-origin-when-cross-origin"
                            sandbox="allow-presentation allow-scripts allow-popups"
                            src={withAutoplay(videoUrl)}
                            title={title}
                            onLoad={onResize}
                        />
                    ) : (
                        <Pressable
                            aria-label={`Play ${title}`}
                            className="group/play absolute inset-0 flex h-full w-full items-center justify-center bg-black"
                            onClick={(): void => {
                                setPlaying(true);
                            }}
                        >
                            {thumbnailUrl ? (
                                <img
                                    alt=""
                                    className="absolute inset-0 h-full w-full object-cover"
                                    src={thumbnailUrl}
                                />
                            ) : null}
                            <span className="relative flex h-12 w-16 items-center justify-center rounded-xl bg-black/70 text-white transition-colors group-hover/play:bg-black/90">
                                <Play fill="currentColor" size={24} />
                            </span>
                        </Pressable>
                    )}
                </div>
            </div>
        </div>
    );
};
