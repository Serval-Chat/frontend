import { useMemo, useState } from 'react';

import { Turnstile } from '@marsidev/react-turnstile';

import { Text } from '@/ui/primitives/Text';

import {
    TURNSTILE_SCRIPT_LOAD_ERROR,
    TURNSTILE_TIMEOUT_ERROR,
    TURNSTILE_UNSUPPORTED_ERROR,
    describeTurnstileError,
} from './turnstileErrors';

interface TurnstileWidgetProps {
    onTokenChange: (token: string) => void;
}

export const TurnstileWidget = ({ onTokenChange }: TurnstileWidgetProps) => {
    const [error, setError] = useState<string | null>(null);

    const fail = (message: string): void => {
        onTokenChange('');
        setError(message);
    };

    const scriptOptions = useMemo(
        () => ({
            onError: (): void => {
                onTokenChange('');
                setError(TURNSTILE_SCRIPT_LOAD_ERROR);
            },
        }),
        [onTokenChange],
    );

    return (
        <div className="flex flex-col items-center gap-2">
            <Turnstile
                scriptOptions={scriptOptions}
                siteKey={import.meta.env.VITE_TURNSTILE_SITE_KEY || ''}
                onError={(code): void => {
                    fail(describeTurnstileError(code));
                }}
                // The widget re-solves on its own after expiry; the old token
                // must not be submitted in the meantime.
                onExpire={(): void => {
                    onTokenChange('');
                }}
                onSuccess={(token): void => {
                    setError(null);
                    onTokenChange(token);
                }}
                onTimeout={(): void => {
                    fail(TURNSTILE_TIMEOUT_ERROR);
                }}
                onUnsupported={(): void => {
                    fail(TURNSTILE_UNSUPPORTED_ERROR);
                }}
            />
            {error ? (
                <Text
                    align="center"
                    as="p"
                    role="alert"
                    size="sm"
                    variant="danger"
                >
                    {error}
                </Text>
            ) : null}
        </div>
    );
};
