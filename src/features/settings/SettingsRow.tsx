import { Panel } from '@/ui/primitives/Panel';
import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';

interface SettingsSectionProps {
    title: string;
    children: React.ReactNode;
}

export const SettingsSection = ({
    title,
    children,
}: SettingsSectionProps): React.ReactNode => (
    <section className="space-y-2">
        <Text
            className="px-1 tracking-wider"
            size="xs"
            transform="uppercase"
            variant="muted"
            weight="bold"
        >
            {title}
        </Text>
        <Panel
            flush
            className="glass-thin divide-y divide-border-subtle overflow-hidden"
        >
            {children}
        </Panel>
    </section>
);

interface SettingsRowStatus {
    active: boolean;
    label: string;
}

interface SettingsRowProps {
    icon: React.ElementType<{ size?: number | string }>;
    title: string;
    status?: SettingsRowStatus;
    description: React.ReactNode;
    skeleton?: boolean;
    action?: React.ReactNode;
    children?: React.ReactNode;
}

export const SettingsRow = ({
    icon: Icon,
    title,
    status,
    description,
    skeleton,
    action,
    children,
}: SettingsRowProps): React.ReactNode => (
    <div className="px-5 py-4">
        <div className="flex items-center gap-4">
            <div
                className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground',
                    __SLOP_GLASS_THEME
                        ? 'glass-clear'
                        : 'border border-border-subtle bg-background',
                )}
            >
                <Icon size={18} />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <Text size="sm" weight="bold">
                    {title}
                </Text>
                <Text size="xs" skeleton={skeleton} variant="muted">
                    {status ? (
                        <>
                            <Text
                                className="inline-flex items-center gap-1.5"
                                variant={status.active ? 'success' : undefined}
                                weight="medium"
                            >
                                <span
                                    aria-hidden
                                    className={cn(
                                        'size-2 shrink-0 rounded-full',
                                        status.active
                                            ? 'bg-success'
                                            : 'border border-muted-foreground',
                                    )}
                                />
                                {status.label}
                            </Text>
                            {' · '}
                        </>
                    ) : null}
                    {description}
                </Text>
            </div>
            {action ? (
                <div className="flex shrink-0 items-center gap-2 [&>*]:min-w-36">
                    {action}
                </div>
            ) : null}
        </div>
        {children ? <div className="mt-4 pl-13">{children}</div> : null}
    </div>
);
