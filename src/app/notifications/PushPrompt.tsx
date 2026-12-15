import { useEffect, useState } from 'react';

import { X } from 'lucide-react';

import { setupWebPush } from '@/lib/pushClient';
import { Button } from '@/ui/primitives/Button';
import { Heading } from '@/ui/primitives/Heading';
import { Text } from '@/ui/primitives/Text';
import { isTauri } from '@/utils/tauri';

export const PushPrompt = () => {
    const [isVisible, setIsVisible] = useState(false);
    const [isGranting, setIsGranting] = useState(false);

    useEffect((): (() => void) | undefined => {
        if (isTauri() || !('Notification' in globalThis)) return;

        if (
            Notification.permission === 'denied' ||
            Notification.permission === 'granted'
        ) {
            return;
        }

        if (Notification.permission === 'default') {
            const isDismissed =
                localStorage.getItem('push_prompt_dismissed') === 'true';
            if (!isDismissed) {
                const timer = setTimeout((): void => {
                    setIsVisible(true);
                }, 1500);
                return (): void => {
                    clearTimeout(timer);
                };
            }
        }
    }, []);

    const handleDismiss = (): void => {
        localStorage.setItem('push_prompt_dismissed', 'true');
        setIsVisible(false);
    };

    const handleEnable = async (): Promise<void> => {
        setIsGranting(true);
        try {
            await setupWebPush();
            setIsVisible(false);
        } catch (error) {
            console.error(
                'Failed to setup push notifications from prompt',
                error,
            );
        } finally {
            setIsGranting(false);
        }
    };

    if (!isVisible) return null;

    return (
        <div className="animate-in slide-in-from-bottom-5 glass fixed right-4 bottom-4 left-4 z-[9999] flex flex-col gap-3 rounded-lg border border-border-subtle bg-background p-4 shadow-2xl md:right-auto md:w-80">
            <Button
                aria-label="Dismiss banner"
                className="text-muted-foreground hover:text-foreground"
                size="sm"
                style={{ position: 'absolute', top: '0.5rem', right: '0.5rem' }}
                variant="ghost"
                onClick={handleDismiss}
            >
                <X size={16} />
            </Button>

            <Heading
                className="pr-5 text-foreground"
                level={3}
                variant="chat-h3"
            >
                Never Miss a Message
            </Heading>
            <Text className="text-muted-foreground" size="sm">
                Enable push notifications to know when your friends message you.
            </Text>

            <div className="mt-2 flex justify-end gap-2">
                <Button
                    className="text-muted-foreground hover:text-foreground"
                    size="sm"
                    variant="ghost"
                    onClick={handleDismiss}
                >
                    Not Now
                </Button>
                <Button
                    loading={isGranting}
                    size="sm"
                    variant="primary"
                    onClick={(): void => {
                        void handleEnable();
                    }}
                >
                    {isGranting ? 'Enabling...' : 'Enable'}
                </Button>
            </div>
        </div>
    );
};
