import { useState } from 'react';

import { LockKeyhole, Mail } from 'lucide-react';

import { useMe } from '@/api/users/users.queries';
import { Button } from '@/ui/primitives/Button';
import { Heading } from '@/ui/primitives/Heading';
import { Text } from '@/ui/primitives/Text';

import { ChangeLoginModal } from './ChangeLoginModal';
import { ChangePasswordModal } from './ChangePasswordModal';
import { PasskeySettings } from './PasskeySettings';
import { PasswordlessSettings } from './PasswordlessSettings';
import { SettingsRow, SettingsSection } from './SettingsRow';
import { TwoFactorSettings } from './TwoFactorSettings';

const maskLogin = (login: string): string => {
    const atIndex = login.indexOf('@');
    if (atIndex <= 0) return login;

    const local = login.slice(0, atIndex);
    const domain = login.slice(atIndex);
    const visible = local.slice(0, Math.min(2, local.length));
    const maskLength = Math.max(local.length - visible.length, 3);
    return `${visible}${'*'.repeat(maskLength)}${domain}`;
};

export const SecuritySettings = (): React.ReactNode => {
    const { data: user } = useMe();
    const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const skeleton = !user;

    return (
        <div className="max-w-3xl">
            <Heading className="mb-1" level={3}>
                Authentication
            </Heading>
            <Text className="mb-6" size="sm" variant="muted">
                Manage how you sign in and keep your account secure.
            </Text>
            <div className="space-y-6">
                <SettingsSection title="Login">
                    <SettingsRow
                        action={
                            user?.passwordless ? null : (
                                <Button
                                    size="sm"
                                    skeleton={skeleton}
                                    variant="normal"
                                    onClick={(): void => {
                                        setIsLoginModalOpen(true);
                                    }}
                                >
                                    Change E-mail
                                </Button>
                            )
                        }
                        description={
                            user
                                ? maskLogin(user.login ?? '')
                                : 'name@example.com'
                        }
                        icon={Mail}
                        skeleton={skeleton}
                        title="E-mail"
                    />
                    {user?.passwordless ? null : (
                        <SettingsRow
                            action={
                                <Button
                                    size="sm"
                                    skeleton={skeleton}
                                    variant="normal"
                                    onClick={(): void => {
                                        setIsPasswordModalOpen(true);
                                    }}
                                >
                                    Change Password
                                </Button>
                            }
                            description="Use a long, unique password you don't use anywhere else."
                            icon={LockKeyhole}
                            title="Password"
                        />
                    )}
                </SettingsSection>
                <SettingsSection title="Sign-in methods">
                    <TwoFactorSettings user={user} />
                    <PasskeySettings />
                    <PasswordlessSettings user={user} />
                </SettingsSection>
            </div>

            <ChangeLoginModal
                isOpen={isLoginModalOpen}
                onClose={(): void => {
                    setIsLoginModalOpen(false);
                }}
            />

            <ChangePasswordModal
                isOpen={isPasswordModalOpen}
                onClose={(): void => {
                    setIsPasswordModalOpen(false);
                }}
            />
        </div>
    );
};
