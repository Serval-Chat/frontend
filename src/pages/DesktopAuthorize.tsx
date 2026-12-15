import { useEffect, useMemo, useState } from 'react';

import { useLocation, useNavigate } from 'react-router-dom';

import { authApi } from '@/api/auth/auth.api';
import { useMe } from '@/api/users/users.queries';
import { CenteredPage } from '@/app/layout/CenteredPage';
import { FormContent } from '@/features/auth/FormContent';
import {
    desktopCallbackUrl,
    parseDesktopLoginRequest,
    rememberDesktopLoginReturn,
} from '@/features/auth/desktopLogin';
import { useAuth } from '@/hooks/useAuth';
import { Box } from '@/ui/primitives/Box';
import { Button } from '@/ui/primitives/Button';
import { Heading } from '@/ui/primitives/Heading';
import { LoadingSpinner } from '@/ui/primitives/LoadingSpinner';
import { MutedText } from '@/ui/primitives/MutedText';
import { StatusMessage } from '@/ui/primitives/StatusMessage';
import { Text } from '@/ui/primitives/Text';
import { resolveDisplayName } from '@/utils/displayName';

type Phase = 'confirm' | 'sending' | 'done' | 'cancelled';

export const DesktopAuthorize = () => {
    const { search } = useLocation();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const { data: me } = useMe();
    const request = useMemo(() => parseDesktopLoginRequest(search), [search]);
    const [phase, setPhase] = useState<Phase>('confirm');
    const [error, setError] = useState('');

    useEffect((): void => {
        if (request !== null && !isAuthenticated) {
            rememberDesktopLoginReturn(search);
            void navigate('/login', { replace: true });
        }
    }, [request, isAuthenticated, search, navigate]);

    if (request === null) {
        return (
            <CenteredPage>
                <FormContent>
                    <Box className="space-y-sm text-center">
                        <Heading variant="page">Link expired</Heading>
                        <Text as="p">
                            This sign-in link is invalid. Start again from the
                            Serchat desktop app.
                        </Text>
                    </Box>
                </FormContent>
            </CenteredPage>
        );
    }

    const authorize = async (): Promise<void> => {
        setError('');
        setPhase('sending');
        try {
            const { code } = await authApi.desktopAuthorize(request.challenge);
            setPhase('done');
            globalThis.location.assign(desktopCallbackUrl(request, { code }));
        } catch {
            setPhase('confirm');
            setError('Could not authorize the app. Please try again.');
        }
    };

    const cancel = (): void => {
        setPhase('cancelled');
        globalThis.location.assign(
            desktopCallbackUrl(request, { error: 'access_denied' }),
        );
    };

    if (phase === 'done' || phase === 'cancelled') {
        return (
            <CenteredPage>
                <FormContent>
                    <Box className="space-y-sm text-center">
                        <Heading variant="page">
                            {phase === 'done' ? 'All done!' : 'Cancelled'}
                        </Heading>
                        <Text as="p">You can go back to the Serchat app.</Text>
                    </Box>
                </FormContent>
            </CenteredPage>
        );
    }

    return (
        <CenteredPage>
            <FormContent>
                <Box className="space-y-sm text-center">
                    <Heading variant="page">Log in to Serchat Desktop?</Heading>
                    <Text as="p">
                        The Serchat app on this computer wants to sign in as{' '}
                        <Text weight="bold">
                            {resolveDisplayName(
                                me?.displayName,
                                me?.username,
                            ) ?? 'you'}
                        </Text>
                        .
                    </Text>
                    <MutedText>
                        Only continue if you just clicked “Log in with browser”
                        in the app yourself.
                    </MutedText>
                </Box>

                <Box className="space-y-sm">
                    <Button
                        className="flex w-full items-center justify-center gap-2 py-sm text-lg font-semibold"
                        disabled={phase === 'sending' || !isAuthenticated}
                        type="button"
                        variant="primary"
                        onClick={(): undefined => void authorize()}
                    >
                        {phase === 'sending' ? (
                            <LoadingSpinner tone="current" />
                        ) : (
                            'Log in to the app'
                        )}
                    </Button>
                    <Button
                        className="w-full"
                        disabled={phase === 'sending'}
                        type="button"
                        variant="normal"
                        onClick={cancel}
                    >
                        Cancel
                    </Button>
                </Box>

                <StatusMessage message={error} type="error" />
            </FormContent>
        </CenteredPage>
    );
};
