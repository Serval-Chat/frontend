import type { TurnstileProps } from '@marsidev/react-turnstile';
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TurnstileWidget } from './TurnstileWidget';

let turnstileProps: TurnstileProps;

vi.mock('@marsidev/react-turnstile', () => ({
    Turnstile: (props: TurnstileProps): null => {
        turnstileProps = props;
        return null;
    },
}));

const renderWidget = (): ReturnType<typeof vi.fn> => {
    const onTokenChange = vi.fn();
    render(<TurnstileWidget onTokenChange={onTokenChange} />);
    return onTokenChange;
};

describe('TurnstileWidget', (): void => {
    beforeEach((): void => {
        vi.clearAllMocks();
    });

    it('passes the token through on success without an error', (): void => {
        const onTokenChange = renderWidget();
        act((): void => {
            turnstileProps.onSuccess?.('tok-1');
        });
        expect(onTokenChange).toHaveBeenLastCalledWith('tok-1');
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('shows the error code and clears the token when the widget errors', (): void => {
        const onTokenChange = renderWidget();
        act((): void => {
            turnstileProps.onSuccess?.('tok-1');
            turnstileProps.onError?.('110200');
        });
        expect(onTokenChange).toHaveBeenLastCalledWith('');
        const alert = screen.getByRole('alert');
        expect(alert.textContent).toContain("isn't set up for this app");
        expect(alert.textContent).toContain('error 110200');
    });

    it('clears the error once a retry succeeds', (): void => {
        const onTokenChange = renderWidget();
        act((): void => {
            turnstileProps.onError?.('600010');
        });
        expect(screen.getByRole('alert')).toBeDefined();
        act((): void => {
            turnstileProps.onSuccess?.('tok-2');
        });
        expect(onTokenChange).toHaveBeenLastCalledWith('tok-2');
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('drops an expired token so it cannot be submitted', (): void => {
        const onTokenChange = renderWidget();
        act((): void => {
            turnstileProps.onSuccess?.('tok-1');
            turnstileProps.onExpire?.('tok-1');
        });
        expect(onTokenChange).toHaveBeenLastCalledWith('');
    });

    it.each([
        ['onTimeout', 'timed out'],
        ['onUnsupported', "isn't supported"],
    ] as const)('reports %s as an error', (callback, message): void => {
        const onTokenChange = renderWidget();
        act((): void => {
            turnstileProps.onSuccess?.('tok-1');
            turnstileProps[callback]?.();
        });
        expect(onTokenChange).toHaveBeenLastCalledWith('');
        expect(screen.getByRole('alert').textContent).toContain(message);
    });

    it('reports a failure to load the Turnstile script', (): void => {
        const onTokenChange = renderWidget();
        act((): void => {
            turnstileProps.scriptOptions?.onError?.();
        });
        expect(onTokenChange).toHaveBeenLastCalledWith('');
        expect(screen.getByRole('alert').textContent).toContain(
            "couldn't load",
        );
    });
});
