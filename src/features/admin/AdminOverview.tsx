import { type ReactNode, useState } from 'react';

import {
    MessageSquare,
    Server,
    ShieldAlert,
    UserCheck,
    Users,
} from 'lucide-react';

import {
    type StatsRange,
    useAdminStats,
} from '@/features/admin/hooks/useAdminStats';
import { Box } from '@/ui/primitives/Box';
import { LoadingSpinner } from '@/ui/primitives/LoadingSpinner';
import { Pressable } from '@/ui/primitives/Pressable';
import { Stack } from '@/ui/primitives/Stack';
import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';
import { APP_LOCALE } from '@/utils/locale';

import { AdminErrorDisplay } from './AdminErrorDisplay';
import { StatCard } from './StatCard';
import { StatChart } from './StatChart';

const RANGES: { label: string; value: StatsRange }[] = [
    { label: '24h', value: '24h' },
    { label: '7d', value: '7d' },
    { label: '30d', value: '30d' },
    { label: 'Lifetime', value: 'all' },
];

export const AdminOverview = (): ReactNode => {
    const [range, setRange] = useState<StatsRange>('24h');
    const { data: stats, isLoading, error } = useAdminStats(range);

    if (isLoading) {
        return (
            <Box className="flex h-64 items-center justify-center">
                <LoadingSpinner size="lg" />
            </Box>
        );
    }

    if (error || !stats) {
        return (
            <Box className="flex min-h-[400px] items-center justify-center">
                <AdminErrorDisplay
                    error={error}
                    title="Statistics Unavailable"
                />
            </Box>
        );
    }

    return (
        <Stack
            className="animate-in fade-in slide-in-from-bottom-4 duration-700"
            gap="xl"
        >
            {/* Stat number cards */}
            <Box className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
                <StatCard
                    icon={<Users size={20} />}
                    title="Total Users"
                    value={stats.users.toLocaleString(APP_LOCALE)}
                />
                <StatCard
                    icon={<UserCheck size={20} />}
                    title="Online Now"
                    value={stats.activeUsers.toLocaleString(APP_LOCALE)}
                />
                <StatCard
                    icon={<ShieldAlert size={20} />}
                    title="Active Bans"
                    value={stats.bans.toLocaleString(APP_LOCALE)}
                />
                <StatCard
                    icon={<Server size={20} />}
                    title="Total Servers"
                    value={stats.servers.toLocaleString(APP_LOCALE)}
                />
                <StatCard
                    icon={<MessageSquare size={20} />}
                    title="Messages Sent"
                    value={stats.messages.toLocaleString(APP_LOCALE)}
                />
            </Box>

            {/* Timeline controls + charts */}
            <Stack gap="md">
                {/* Range selector */}
                <Box className="flex items-center justify-between">
                    <Text size="sm" variant="muted" weight="medium">
                        Activity
                    </Text>
                    <Box className="glass flex items-center gap-1 rounded-xl border border-border-subtle bg-bg-subtle p-1">
                        {RANGES.map(({ label, value }) => (
                            <Pressable
                                className={cn(
                                    'rounded-lg px-3 py-1 text-xs font-medium transition-all duration-200',
                                    range === value
                                        ? 'bg-primary text-foreground-inverse shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                                key={value}
                                onClick={(): void => {
                                    setRange(value);
                                }}
                            >
                                {label}
                            </Pressable>
                        ))}
                    </Box>
                </Box>

                {/* Chart grid */}
                <Box className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <StatChart
                        data={stats.usersSparkline}
                        range={range}
                        title="New Users"
                    />
                    <StatChart
                        data={stats.bansSparkline}
                        range={range}
                        title="New Bans"
                    />
                    <StatChart
                        data={stats.serversSparkline}
                        range={range}
                        title="New Servers"
                    />
                    <StatChart
                        data={stats.messagesSparkline}
                        range={range}
                        title="Messages Sent"
                    />
                </Box>
            </Stack>
        </Stack>
    );
};
