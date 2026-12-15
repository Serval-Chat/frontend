import { useState } from 'react';

import { ChevronLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { Heading } from '@/ui/primitives/Heading';
import { IconButton } from '@/ui/primitives/IconButton';
import { Modal } from '@/ui/primitives/Modal';
import { ModalCloseButton } from '@/ui/primitives/ModalCloseButton';
import { cn } from '@/utils/cn';

import { AccessibilitySettings } from './AccessibilitySettings';
import { AccountSettings } from './AccountSettings';
import { ActiveSessionsSettings } from './ActiveSessionsSettings';
import { AppearanceSettings } from './AppearanceSettings';
import { AvatarDecorationsSettings } from './AvatarDecorationsSettings';
import { BlockingSettings } from './BlockingSettings';
import { DeveloperSettings } from './DeveloperSettings';
import { KeybindSettings } from './KeybindSettings';
import { NotificationSettings } from './NotificationSettings';
import { PrivacySettings } from './PrivacySettings';
import { ReportsSettings } from './ReportsSettings';
import { SecuritySettings } from './SecuritySettings';
import { SettingsSidebar } from './SettingsSidebar';
import { StandingSettings } from './StandingSettings';
import { WebsiteConnectionsSettings } from './WebsiteConnectionsSettings';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    sectionOverride?: string | null;
}

const SECTION_URL_MAP: Record<string, string> = {
    'my-account': 'account',
    connections: 'connections',
    security: 'security',
    sessions: 'sessions',
    appearance: 'appearance',
    decorations: 'decorations',
    accessibility: 'accessibility',
    privacy: 'privacy',
    blocking: 'blocking',
    standing: 'standing',
    reports: 'reports',
    notifications: 'notifications',
    keybinds: 'keybinds',
    developer: 'developer',
};

const SECTION_ID_TO_URL: Record<string, string> = {
    account: 'my-account',
    connections: 'connections',
    security: 'security',
    sessions: 'sessions',
    appearance: 'appearance',
    decorations: 'decorations',
    accessibility: 'accessibility',
    privacy: 'privacy',
    blocking: 'blocking',
    standing: 'standing',
    reports: 'reports',
    notifications: 'notifications',
    keybinds: 'keybinds',
    developer: 'developer',
};

export const SettingsModal = ({
    isOpen,
    onClose,
    sectionOverride,
}: SettingsModalProps) => {
    const location = useLocation();
    const navigate = useNavigate();

    const urlSegment = location.pathname.split('/').pop() ?? '';
    const routeSection = SECTION_URL_MAP[urlSegment] ?? 'account';

    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(true);

    const activeSection = sectionOverride ?? routeSection;

    const handleSetSection = (sectionId: string): void => {
        setIsMobileSidebarOpen(false);
        const urlPath = SECTION_ID_TO_URL[sectionId] ?? 'my-account';
        void navigate(`/chat/@setting/${urlPath}`, { replace: true });
    };

    return (
        <Modal
            mobileFullScreen
            noPadding
            className="flex flex-row overflow-hidden bg-background p-0 md:h-[92vh] md:max-h-[900px] md:w-[98%] md:max-w-[1500px]"
            isOpen={isOpen}
            showCloseButton={false}
            onClose={onClose}
        >
            <div className="flex h-full w-full">
                <div
                    className={cn(
                        'h-full shrink-0',
                        isMobileSidebarOpen
                            ? 'w-full md:w-auto'
                            : 'hidden md:block',
                    )}
                >
                    <SettingsSidebar
                        activeSection={activeSection}
                        setActiveSection={handleSetSection}
                        onClose={onClose}
                    />
                </div>

                <div
                    className={cn(
                        'relative flex h-full flex-1 flex-col overflow-hidden',
                        !__SLOP_GLASS_THEME && 'bg-background',
                        isMobileSidebarOpen ? 'hidden md:flex' : 'flex',
                    )}
                >
                    <div
                        className={cn(
                            __SLOP_GLASS_THEME && 'pride-glass',
                            'flex shrink-0 items-center justify-between border-b border-border-subtle px-6 py-5',
                        )}
                    >
                        <div className="flex items-center gap-2">
                            <div className="md:hidden">
                                <IconButton
                                    aria-label="Back to settings sections"
                                    className="text-muted-foreground hover:bg-bg-subtle hover:text-foreground"
                                    icon={ChevronLeft}
                                    iconSize={24}
                                    onClick={(): void => {
                                        setIsMobileSidebarOpen(true);
                                    }}
                                />
                            </div>
                            <Heading
                                className="m-0"
                                level={2}
                                variant="section"
                            >
                                Settings
                            </Heading>
                        </div>
                        <ModalCloseButton onClick={onClose} />
                    </div>

                    <div className="scrollbar-thin scrollbar-thumb-bg-secondary scrollbar-track-transparent flex-1 overflow-y-auto p-6">
                        {activeSection === 'account' ? (
                            <AccountSettings />
                        ) : null}
                        {activeSection === 'connections' ? (
                            <WebsiteConnectionsSettings />
                        ) : null}
                        {activeSection === 'security' ? (
                            <SecuritySettings />
                        ) : null}
                        {activeSection === 'sessions' ? (
                            <ActiveSessionsSettings />
                        ) : null}
                        {activeSection === 'appearance' ? (
                            <AppearanceSettings />
                        ) : null}
                        {activeSection === 'accessibility' ? (
                            <AccessibilitySettings />
                        ) : null}
                        {activeSection === 'privacy' ? (
                            <PrivacySettings />
                        ) : null}
                        {activeSection === 'blocking' ? (
                            <BlockingSettings />
                        ) : null}
                        {activeSection === 'standing' ? (
                            <StandingSettings />
                        ) : null}
                        {activeSection === 'reports' ? (
                            <ReportsSettings />
                        ) : null}
                        {activeSection === 'notifications' ? (
                            <NotificationSettings />
                        ) : null}
                        {activeSection === 'keybinds' ? (
                            <KeybindSettings />
                        ) : null}
                        {activeSection === 'developer' ? (
                            <DeveloperSettings />
                        ) : null}
                        {activeSection === 'decorations' ? (
                            <AvatarDecorationsSettings />
                        ) : null}
                    </div>
                </div>
            </div>
        </Modal>
    );
};
