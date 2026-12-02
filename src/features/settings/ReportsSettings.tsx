import type { ReportStatus } from '@/api/reports/reports.api';
import { ReportIdCopy } from '@/features/moderation/ReportIdCopy';
import { useMyReports } from '@/features/moderation/hooks/useReports';
import { Heading } from '@/ui/primitives/Heading';
import { LoadingSpinner } from '@/ui/primitives/LoadingSpinner';
import { Pill, type PillVariant } from '@/ui/primitives/Pill';
import { Text } from '@/ui/primitives/Text';

const STATUS_VARIANTS: Record<ReportStatus, PillVariant> = {
    open: 'primary',
    reviewing: 'neutral',
    resolved: 'success',
    dismissed: 'danger',
};

export const ReportsSettings = () => {
    const { data: reports, isLoading, isError } = useMyReports();
    if (isLoading) return <LoadingSpinner />;
    if (isError)
        return (
            <Text as="p" size="sm" variant="danger">
                Could not load your reports.
            </Text>
        );
    return (
        <div className="flex flex-col gap-4">
            <div>
                <Heading className="mb-0" level={2} variant="sub">
                    My Reports
                </Heading>
                <Text as="p" size="sm" variant="muted">
                    Check the current status of reports you submitted.
                </Text>
            </div>
            {reports?.length ? (
                reports.map((report) => (
                    <div
                        className="rounded-lg border border-border-subtle p-4"
                        key={report.id}
                    >
                        <div className="flex items-center justify-between gap-3">
                            <Text weight="medium">
                                {report.targetType === 'message'
                                    ? 'Message report'
                                    : 'User report'}{' '}
                                ·{' '}
                                {[
                                    report.reasonLabel ??
                                        report.reason.replace(/_/g, ' '),
                                    report.subReasonLabel ??
                                        report.subReason?.replace(/_/g, ' '),
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </Text>
                            <Pill variant={STATUS_VARIANTS[report.status]}>
                                {report.status}
                            </Pill>
                        </div>
                        <Text as="p" className="mt-2" size="xs" variant="muted">
                            Submitted{' '}
                            {new Date(report.createdAt).toLocaleString()}
                        </Text>
                        <div className="mt-3">
                            <ReportIdCopy id={report.id} />
                        </div>
                    </div>
                ))
            ) : (
                <Text as="p" size="sm" variant="muted">
                    You have not submitted any reports.
                </Text>
            )}
        </div>
    );
};
