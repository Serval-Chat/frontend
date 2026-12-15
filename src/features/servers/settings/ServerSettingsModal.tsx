import React, { useState } from 'react';

import {
    Ban,
    ChevronLeft,
    Handshake,
    ScrollText,
    Settings,
    Shield,
    Smile,
    Sticker,
    Timer,
    UserPlus,
    Zap,
} from 'lucide-react';

import type { RolePermissions } from '@/api/servers/servers.types';
import { usePermissions } from '@/hooks/usePermissions';
import { Modal } from '@/ui/primitives/Modal';
import { ModalCloseButton } from '@/ui/primitives/ModalCloseButton';
import { Pressable } from '@/ui/primitives/Pressable';
import { SettingsSidebarLayout } from '@/ui/primitives/settings/SettingsSidebarLayout';
import { cn } from '@/utils/cn';

const AuditLogSettings = React.lazy(() =>
    import('./auditLog/AuditLogSettings').then((m) => ({
        default: m.AuditLogSettings,
    })),
);

const ServerBansSettings = React.lazy(() =>
    import('./ServerBansSettings').then((m) => ({
        default: m.ServerBansSettings,
    })),
);

const ServerBehaviourSettings = React.lazy(() =>
    import('./ServerBehaviourSettings').then((m) => ({
        default: m.ServerBehaviourSettings,
    })),
);

const ServerEmojiSettings = React.lazy(() =>
    import('./ServerEmojiSettings').then((m) => ({
        default: m.ServerEmojiSettings,
    })),
);

const ServerInviteSettings = React.lazy(() =>
    import('./ServerInviteSettings').then((m) => ({
        default: m.ServerInviteSettings,
    })),
);

const ServerOverviewSettings = React.lazy(() =>
    import('./ServerOverviewSettings').then((m) => ({
        default: m.ServerOverviewSettings,
    })),
);

const ServerOnboardingSettings = React.lazy(() =>
    import('./ServerOnboardingSettings').then((m) => ({
        default: m.ServerOnboardingSettings,
    })),
);

const ServerMessageRetentionSettings = React.lazy(() =>
    import('./ServerMessageRetentionSettings').then((m) => ({
        default: m.ServerMessageRetentionSettings,
    })),
);

const ServerRoleSettings = React.lazy(() =>
    import('./ServerRoleSettings').then((m) => ({
        default: m.ServerRoleSettings,
    })),
);

const ServerStickerSettings = React.lazy(() =>
    import('./ServerStickerSettings').then((m) => ({
        default: m.ServerStickerSettings,
    })),
);

interface ServerSettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    serverId: string;
}

const ALL_SECTIONS: {
    id: string;
    label: string;
    icon: React.ComponentType<{ size?: number | string }>;
    permission: keyof RolePermissions;
    category: string;
}[] = [
    {
        id: 'overview',
        label: 'Overview',
        icon: Settings,
        permission: 'manageServer',
        category: 'General',
    },
    {
        id: 'onboarding',
        label: 'Onboarding',
        icon: UserPlus,
        permission: 'manageServer',
        category: 'General',
    },
    {
        id: 'behaviour',
        label: 'Behaviour',
        icon: Zap,
        permission: 'manageServer',
        category: 'General',
    },
    {
        id: 'roles',
        label: 'Roles',
        icon: Shield,
        permission: 'manageRoles',
        category: 'Community',
    },
    {
        id: 'invites',
        label: 'Invites',
        icon: Handshake,
        permission: 'manageInvites',
        category: 'Community',
    },
    {
        id: 'emojis',
        label: 'Emojis',
        icon: Smile,
        permission: 'manageServer',
        category: 'Customization',
    },
    {
        id: 'stickers',
        label: 'Stickers',
        icon: Sticker,
        permission: 'manageStickers',
        category: 'Customization',
    },
    {
        id: 'bans',
        label: 'Bans',
        icon: Ban,
        permission: 'banMembers',
        category: 'Moderation',
    },
    {
        id: 'message-retention',
        label: 'Message Retention',
        icon: Timer,
        permission: 'manageServer',
        category: 'Moderation',
    },
    {
        id: 'audit-log',
        label: 'Audit Log',
        icon: ScrollText,
        permission: 'manageServer',
        category: 'Moderation',
    },
];

export const ServerSettingsModal = ({
    isOpen,
    onClose,
    serverId,
}: ServerSettingsModalProps) => {
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(true);
    const { hasPermission, isOwner } = usePermissions(serverId);

    const sections = React.useMemo(
        () =>
            ALL_SECTIONS.map((s) => ({
                ...s,
                hidden: !isOwner && !hasPermission(s.permission),
            })),
        [hasPermission, isOwner],
    );

    const defaultSection = React.useMemo(() => {
        const firstVisibleSection = sections.find((s) => !s.hidden);
        return firstVisibleSection?.id ?? 'overview';
    }, [sections]);

    const [activeSection, setActiveSection] = useState<string>(defaultSection);

    // Update active section when it becomes hidden due to permission changes
    const activeSectionIsHidden = React.useMemo(
        () => sections.find((s) => s.id === activeSection)?.hidden ?? false,
        [sections, activeSection],
    );

    React.useEffect(() => {
        if (isOpen && activeSectionIsHidden) {
            // Defer state update to avoid setting state during render
            const timer = setTimeout(() => {
                setActiveSection(defaultSection);
            }, 0);
            return () => {
                clearTimeout(timer);
            };
        }
    }, [isOpen, activeSectionIsHidden, defaultSection]);

    const handleSetSection = (sectionId: string): void => {
        setIsMobileSidebarOpen(false);
        setActiveSection(sectionId);
    };

    return (
        <Modal
            fullScreen
            noPadding
            className="glass-thin bg-background"
            frost={6}
            isOpen={isOpen}
            showCloseButton={false}
            onClose={onClose}
        >
            <div className="relative flex h-full w-full">
                {/* Navigation Sidebar */}
                <div
                    className={cn(
                        'h-full shrink-0',
                        isMobileSidebarOpen
                            ? 'w-full md:w-auto'
                            : 'hidden md:block',
                    )}
                >
                    <SettingsSidebarLayout
                        activeSection={activeSection}
                        sections={sections}
                        setActiveSection={handleSetSection}
                    />
                </div>
                {/* Content Area */}
                <div
                    className={cn(
                        'relative flex h-full flex-1 flex-col overflow-hidden',
                        !__SLOP_GLASS_THEME && 'bg-background',
                        isMobileSidebarOpen ? 'hidden md:flex' : 'flex',
                    )}
                >
                    {/* Mobile Back Header */}
                    {isMobileSidebarOpen ? null : (
                        <div className="sticky top-0 z-40 flex shrink-0 items-center border-b border-border-subtle bg-background px-4 py-3 md:hidden">
                            <Pressable
                                className="flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground"
                                onClick={(): void => {
                                    setIsMobileSidebarOpen(true);
                                }}
                            >
                                <ChevronLeft size={20} />
                                Back
                            </Pressable>
                        </div>
                    )}

                    {/* Close Button Top Right */}
                    <div
                        className={cn(
                            'absolute top-6 z-50 transition-all duration-300 md:top-8',
                            activeSection === 'roles'
                                ? 'right-6 md:right-80'
                                : 'right-6 md:right-12',
                        )}
                    >
                        <ModalCloseButton onClick={onClose} />
                    </div>
                    <div
                        className={cn(
                            'scrollbar-thin scrollbar-thumb-bg-secondary scrollbar-track-transparent flex-1 overflow-y-auto',
                            activeSection !== 'roles' && 'p-12',
                        )}
                    >
                        <div
                            className={cn(
                                'mx-auto h-full',
                                activeSection === 'roles'
                                    ? 'max-w-none'
                                    : 'max-w-4xl',
                            )}
                        >
                            <React.Suspense fallback={null}>
                                {activeSection === 'overview' ? (
                                    <ServerOverviewSettings
                                        serverId={serverId}
                                    />
                                ) : null}
                                {activeSection === 'roles' ? (
                                    <ServerRoleSettings serverId={serverId} />
                                ) : null}
                                {activeSection === 'onboarding' ? (
                                    <ServerOnboardingSettings
                                        serverId={serverId}
                                    />
                                ) : null}
                                {activeSection === 'emojis' ? (
                                    <ServerEmojiSettings serverId={serverId} />
                                ) : null}
                                {activeSection === 'stickers' ? (
                                    <ServerStickerSettings
                                        serverId={serverId}
                                    />
                                ) : null}
                                {activeSection === 'invites' ? (
                                    <ServerInviteSettings serverId={serverId} />
                                ) : null}
                                {activeSection === 'behaviour' ? (
                                    <ServerBehaviourSettings
                                        serverId={serverId}
                                    />
                                ) : null}
                                {activeSection === 'bans' ? (
                                    <ServerBansSettings serverId={serverId} />
                                ) : null}
                                {activeSection === 'message-retention' ? (
                                    <ServerMessageRetentionSettings
                                        serverId={serverId}
                                    />
                                ) : null}
                                {activeSection === 'audit-log' ? (
                                    <AuditLogSettings serverId={serverId} />
                                ) : null}
                            </React.Suspense>
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
};
