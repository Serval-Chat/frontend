import { useMemo, useRef, useState } from 'react';

import type { User } from '@/api/users/users.types';
import { UserItem } from '@/features/users/UserItem';
import { ProfilePopup } from '@/features/users/profile/ProfilePopup';
import { Button } from '@/ui/primitives/Button';
import { Text } from '@/ui/primitives/Text';
import { resolveApiUrl } from '@/utils/apiUrl';

import { DemoItem } from './DemoItem';
import { DemoSection } from './DemoSection';
import { useBundledServal } from './bundledServal';
import { SHOWOFF_SECTIONS } from './config';

const DEMO_CREATED_AT = new Date();

const mockUser: User = {
    id: 'mock-1',
    username: 'catflare',
    displayName: 'Catflare',
    login: 'nekoflare',
    banner:
        resolveApiUrl(
            '/api/v1/profile/banner/19f0253d8960f45cc6e9193c3d34e2fb.gif',
        ) ?? '',
    bio: 'I love servals! They are so cute and big. \n\nWorking on Serchat, the most beautiful chat app.',
    pronouns: 'she/her',
    badges: [
        {
            id: 'early_supporter',
            name: 'Early Supporter',
            description: 'Supported the project in its early stages.',
            icon: 'heart',
            color: '#FF6B6B',
            createdAt: new Date().toISOString(),
        },
        {
            id: 'developer',
            name: 'Developer',
            description:
                'Core developer of Serchat or other Serchat related things.',
            icon: 'code_brackets',
            color: '#FFA348',
            createdAt: new Date().toISOString(),
        },
        {
            id: 'serval_enthusiast',
            name: 'Serval Enthusiast',
            description: 'Really, really likes servals.',
            icon: 'cat',
            color: '#FFD93D',
            createdAt: new Date().toISOString(),
        },
    ],
    customStatus: {
        text: 'Sleeping in a sunbeam...',
        emoji: '🐱',
    },
    createdAt: new Date('2024-01-01'),
    usernameGradient: {
        enabled: true,
        colors: ['#FFD700', '#FFA500'],
        angle: 45,
    },
} as User;

export const UserProfilePopupDemo = () => {
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const triggerRef = useRef<HTMLDivElement>(null);
    const serval = useBundledServal();
    const user = useMemo(
        (): User => ({ ...mockUser, profilePicture: serval }),
        [serval],
    );

    return (
        <DemoSection
            id={SHOWOFF_SECTIONS.userProfilePopup}
            title="User Profile Popup"
        >
            <DemoItem id="profile-popup-direct" title="Direct Popup Trigger">
                <div className="flex flex-col gap-4">
                    <Text as="p" className="mb-2" size="sm" variant="muted">
                        Click the button below to see the profile popup with
                        complete mock data.
                    </Text>
                    <div className="w-fit" ref={triggerRef}>
                        <Button
                            className="w-fit rounded-md bg-primary px-4 py-2 font-semibold text-black transition-opacity hover:opacity-90"
                            variant="primary"
                            onClick={(): void => {
                                setIsPopupOpen(true);
                            }}
                        >
                            Show Mock Profile
                        </Button>
                    </div>

                    <ProfilePopup
                        disableFetch
                        isOpen={isPopupOpen}
                        joinedAt={new Date('2024-05-20').toISOString()}
                        triggerRef={triggerRef}
                        user={user}
                        userId={user.id}
                        onClose={(): void => {
                            setIsPopupOpen(false);
                        }}
                    />
                </div>
            </DemoItem>

            <DemoItem
                id="profile-popup-context"
                title="Context Menu Integration"
            >
                <div className="flex max-w-sm flex-col gap-4">
                    <Text as="p" className="mb-2" size="sm" variant="muted">
                        Right-click these user items to see the "Show Profile"
                        option.
                    </Text>
                    <UserItem
                        noFetch
                        allRoles={[
                            {
                                id: 'role-1',
                                name: 'Admin',
                                color: '#FF0000',
                                position: 0,
                                serverId: 's1',
                            },
                            {
                                id: 'role-2',
                                name: 'Moderator',
                                color: '#00FF00',
                                position: 1,
                                serverId: 's1',
                            },
                            {
                                id: 'role-3',
                                name: 'idk',
                                color: null,
                                colors: ['#6b6cc2', '#c300ff'],
                                position: 2,
                                serverId: 's1',
                            },
                        ]}
                        user={user}
                        userId={user.id}
                    />
                    <UserItem
                        noFetch
                        user={
                            {
                                id: 'mock-2',
                                username: 'RegularUser',
                                createdAt: DEMO_CREATED_AT,
                                customStatus: { text: 'Just chilling' },
                            } as User
                        }
                        userId="mock-2"
                    />
                </div>
            </DemoItem>
        </DemoSection>
    );
};
