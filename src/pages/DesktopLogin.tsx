import { Navigate } from 'react-router-dom';

import { CenteredPage } from '@/app/layout/CenteredPage';
import { BannedScreen } from '@/app/screens/BannedScreen';
import { FormContent } from '@/features/auth/FormContent';
import { useBrowserLogin } from '@/features/auth/hooks/useBrowserLogin';
import { useAuth } from '@/hooks/useAuth';
import { Box } from '@/ui/primitives/Box';
import { Button } from '@/ui/primitives/Button';
import { Heading } from '@/ui/primitives/Heading';
import { LoadingSpinner } from '@/ui/primitives/LoadingSpinner';
import { MutedText } from '@/ui/primitives/MutedText';
import { StatusMessage } from '@/ui/primitives/StatusMessage';
import { Text } from '@/ui/primitives/Text';

export const DesktopLogin = () => {
    const { isAuthenticated } = useAuth();
    const { isWaiting, error, banInfo, resetBan, loginWithBrowser, cancel } =
        useBrowserLogin();

    if (isAuthenticated) return <Navigate replace to="/chat/@me" />;

    if (banInfo !== null) {
        return (
            <BannedScreen
                expirationTimestamp={banInfo.expirationTimestamp}
                reason={banInfo.reason}
                onLogout={resetBan}
            />
        );
    }

    return (
        <CenteredPage>
            <FormContent>
                <Box className="space-y-sm text-center">
                    <Heading variant="page">HELLO!</Heading>
                    <Text as="p">
                        Log in through your browser to start chatting.
                    </Text>
                    <MutedText>
                        No account yet? You can create one on the login page
                        that opens.
                    </MutedText>
                </Box>

                <Button
                    className="flex w-full items-center justify-center gap-2 py-sm text-lg font-semibold"
                    disabled={isWaiting}
                    type="button"
                    variant="primary"
                    onClick={(): undefined => void loginWithBrowser()}
                >
                    {isWaiting ? (
                        <>
                            <LoadingSpinner tone="current" />
                            Waiting for your browser…
                        </>
                    ) : (
                        'Log in with browser'
                    )}
                </Button>

                {isWaiting ? (
                    <Button
                        className="w-full"
                        type="button"
                        variant="normal"
                        onClick={cancel}
                    >
                        Cancel
                    </Button>
                ) : null}

                <StatusMessage message={error ?? ''} type="error" />
            </FormContent>
        </CenteredPage>
    );
};
