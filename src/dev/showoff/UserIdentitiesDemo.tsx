import { USERNAME_FONTS, type User } from '@/api/users/users.types';
import { StyledUserName } from '@/features/users/StyledUserName';
import { UserProfilePicture } from '@/features/users/UserProfilePicture';
import { Link } from '@/ui/primitives/Link';
import { Text } from '@/ui/primitives/Text';

import { DemoItem } from './DemoItem';
import { DemoSection } from './DemoSection';
import { useBundledServal } from './bundledServal';
import { SHOWOFF_SECTIONS } from './config';

const mockUsers: Record<'normal' | 'glowing' | 'gradient' | 'fancy', User> = {
    normal: {
        id: '1',
        username: 'NormalUser',
        login: 'normal',
        createdAt: new Date(),
    } as User,
    glowing: {
        id: '2',
        username: 'Glowing',
        login: 'glow',
        usernameGlow: { enabled: true, color: '#3b82f6' },
        createdAt: new Date(),
    } as User,
    gradient: {
        id: '3',
        username: 'Gayass',
        login: 'rainbow',
        usernameGradient: {
            enabled: true,
            colors: ['#ef4444', '#f59e0b', '#10b981', '#3b82f6'],
            angle: 90,
        },
        createdAt: new Date(),
    } as User,
    fancy: {
        id: '4',
        username: 'Average british person',
        login: 'fancy',
        usernameFont: 'Pacifico' as User['usernameFont'],
        usernameGradient: {
            enabled: true,
            colors: ['#ff00ff', '#00ffff'],
            angle: 45,
        },
        usernameGlow: { enabled: true, color: '#ffffff' },
        createdAt: new Date(),
    } as User,
};

export const UserIdentitiesDemo = () => {
    const serval = useBundledServal();

    return (
        <DemoSection
            id={SHOWOFF_SECTIONS.userIdentities}
            title="User Identities & Avatars"
        >
            <DemoItem id="avatar-sizes" title="Avatar Sizes">
                <div className="flex items-end gap-6">
                    <div className="flex flex-col items-center gap-2">
                        <UserProfilePicture
                            size="sm"
                            src={serval}
                            status="online"
                            username="Small"
                        />
                        <Text size="xs" variant="muted">
                            sm (32px)
                        </Text>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                        <UserProfilePicture
                            size="md"
                            src={serval}
                            status="offline"
                            username="Medium"
                        />
                        <Text size="xs" variant="muted">
                            md (40px)
                        </Text>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                        <UserProfilePicture
                            size="lg"
                            src={serval}
                            status="online"
                            username="Large"
                        />
                        <Text size="xs" variant="muted">
                            lg (48px)
                        </Text>
                    </div>
                </div>
            </DemoItem>

            <DemoItem
                id="avatar-placeholders"
                title="Avatar Placeholders (Initials)"
            >
                <div className="flex gap-4">
                    <UserProfilePicture size="md" username="Antigravity" />
                    <UserProfilePicture size="md" username="John Doe" />
                    <UserProfilePicture size="md" username="System Admin" />
                </div>
            </DemoItem>

            <DemoItem id="styled-usernames" title="Styled Usernames">
                <div className="flex flex-col gap-4">
                    <Link to="/showoff/usernames">
                        Open the username render lab →
                    </Link>
                    <div className="flex items-center gap-2">
                        <Text className="w-24" size="sm" variant="muted">
                            Default:
                        </Text>
                        <StyledUserName user={mockUsers.normal}>
                            NormalUser
                        </StyledUserName>
                    </div>
                    <div className="flex items-center gap-2">
                        <Text className="w-24" size="sm" variant="muted">
                            Glow:
                        </Text>
                        <StyledUserName user={mockUsers.glowing}>
                            {mockUsers.glowing.username}
                        </StyledUserName>
                    </div>
                    <div className="flex items-center gap-2">
                        <Text className="w-24" size="sm" variant="muted">
                            Gradient:
                        </Text>
                        <StyledUserName user={mockUsers.gradient}>
                            {mockUsers.gradient.username}
                        </StyledUserName>
                    </div>
                    <div className="flex items-center gap-2">
                        <Text className="w-24" size="sm" variant="muted">
                            The Full Lux:
                        </Text>
                        <StyledUserName user={mockUsers.fancy}>
                            {mockUsers.fancy.username}
                        </StyledUserName>
                    </div>
                </div>
            </DemoItem>

            <DemoItem id="all-fonts" title="All Username Fonts">
                <div className="flex flex-col gap-4">
                    {USERNAME_FONTS.map((font) => (
                        <div className="flex items-center gap-2" key={font}>
                            <Text className="w-32" size="sm" variant="muted">
                                {font}:
                            </Text>
                            <StyledUserName
                                user={
                                    {
                                        id: `font-${font}`,
                                        username:
                                            font === 'default'
                                                ? 'Default font (Nunito Sans)'
                                                : font,
                                        login: `font-${font}`,
                                        usernameFont: font,
                                    } as User
                                }
                            >
                                {font === 'default'
                                    ? 'Default font (Nunito Sans)'
                                    : font}
                            </StyledUserName>
                        </div>
                    ))}
                </div>
            </DemoItem>
        </DemoSection>
    );
};
