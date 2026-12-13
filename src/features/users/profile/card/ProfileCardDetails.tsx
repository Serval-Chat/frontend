import React from 'react';

import { Calendar, Globe } from 'lucide-react';

import type { User } from '@/api/users/users.types';
import { ParsedText } from '@/features/messages/ParsedText';
import { Box } from '@/ui/primitives/Box';
import { Heading } from '@/ui/primitives/Heading';
import { Link } from '@/ui/primitives/Link';
import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';
import { APP_LOCALE } from '@/utils/locale';
import type { parseText } from '@/utils/textParser/parser';

import { InlineEditableField } from './InlineEditableField';
import { PrivateFieldHint } from './PrivateFieldHint';
import { ProfileLocalTime } from './ProfileLocalTime';
import { ProfileLocation } from './ProfileLocation';

const DetailCell = ({
    title,
    hint,
    className,
    children,
}: {
    title: string;
    hint?: React.ReactNode;
    className: string;
    children: React.ReactNode;
}): React.ReactNode => (
    <Box className={cn('min-w-0', className)}>
        <div className="mb-2 flex items-center gap-1.5">
            <Heading
                className="truncate text-xs font-bold text-muted-foreground uppercase"
                level={3}
            >
                {title}
            </Heading>
            {hint}
        </div>
        {children}
    </Box>
);

const DateRow = ({ date }: { date?: string | Date }): React.ReactNode => (
    <Box className="flex items-center gap-2 text-sm text-foreground/80">
        <Calendar className="shrink-0" size={14} />
        <Text as="span" className="truncate">
            {date
                ? new Date(date).toLocaleDateString(APP_LOCALE, {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                  })
                : null}
        </Text>
    </Box>
);

export const ProfileCardDetails = ({
    user,
    isOwnProfile,
    adminView,
    ps,
    bioNodes,
    bioValue,
    onBioChange,
    visibleConnections,
    joinedAt,
    isWebhook,
    use24HourTime,
}: {
    user?: User | Partial<User>;
    isOwnProfile: boolean;
    adminView?: boolean;
    ps?: User['privacySettings'];
    bioNodes: ReturnType<typeof parseText>;
    bioValue?: string;
    onBioChange?: (value: string) => void;
    visibleConnections: NonNullable<User['connections']>;
    joinedAt?: string;
    isWebhook: boolean;
    use24HourTime?: boolean;
}): React.ReactNode => {
    const timezone = user?.timezone;
    const country = user?.country;
    const hasConnections = visibleConnections.length > 0;
    const showMemberSince = !isWebhook;
    const locationCell =
        country || timezone
            ? (className: string): React.ReactNode => (
                  <DetailCell
                      className={className}
                      title={country ? 'Location' : 'Local Time'}
                  >
                      <Box className="flex flex-col gap-1.5">
                          {country ? (
                              <ProfileLocation
                                  city={user?.city}
                                  country={country}
                              />
                          ) : null}
                          {timezone ? (
                              <ProfileLocalTime
                                  timeZone={timezone}
                                  use24HourTime={use24HourTime}
                              />
                          ) : null}
                      </Box>
                  </DetailCell>
              )
            : null;
    // With no connections the location's row would be half empty. An editable
    // bio is excluded: its full-width editor drops below a float, not beside.
    const floatLocation = !hasConnections && Boolean(user?.bio) && !onBioChange;
    const hasGrid =
        hasConnections ||
        (Boolean(locationCell) && !floatLocation) ||
        showMemberSince ||
        !!joinedAt;

    return (
        <>
            {isWebhook ? null : <Box className="my-3 h-px w-full bg-divider" />}

            {user?.bio || onBioChange ? (
                <Box className="mb-4 flow-root">
                    {locationCell && floatLocation
                        ? locationCell('float-right ml-4 w-[calc(50%-0.5rem)]')
                        : null}
                    <div className="mb-2 flex items-center gap-1.5">
                        <Heading
                            className="text-xs font-bold text-muted-foreground uppercase"
                            level={3}
                        >
                            About Me
                        </Heading>
                        <PrivateFieldHint
                            adminView={adminView}
                            isOwnProfile={isOwnProfile}
                            visible={ps?.hideBio === true}
                        />
                    </div>
                    {onBioChange ? (
                        <InlineEditableField
                            multiline
                            buttonClassName="w-full items-start"
                            inputClassName="min-h-[160px] w-full resize-none rounded-md border border-primary bg-bg-subtle px-1.5 py-1 text-[10px] leading-relaxed text-foreground focus:outline-none"
                            placeholder="Tell us about yourself..."
                            title="Edit bio"
                            value={bioValue ?? user?.bio ?? ''}
                            onChange={onBioChange}
                        >
                            <Box className="min-w-0 flex-1 text-[10px] leading-relaxed whitespace-pre-wrap text-foreground/90">
                                {user?.bio ? (
                                    <ParsedText
                                        nodes={bioNodes}
                                        size="xs"
                                        wrap="preWrap"
                                    />
                                ) : (
                                    <Text
                                        className="text-muted-foreground/70"
                                        fontStyle="italic"
                                    >
                                        Tell us about yourself...
                                    </Text>
                                )}
                            </Box>
                        </InlineEditableField>
                    ) : (
                        <Box className="text-[10px] leading-relaxed whitespace-pre-wrap text-foreground/90">
                            <ParsedText
                                nodes={bioNodes}
                                size="xs"
                                wrap="preWrap"
                            />
                        </Box>
                    )}
                </Box>
            ) : null}

            {hasGrid ? (
                <Box className="mb-4 grid grid-cols-2 gap-x-4 gap-y-4">
                    {hasConnections ? (
                        <DetailCell
                            className="col-start-1"
                            hint={
                                <PrivateFieldHint
                                    adminView={adminView}
                                    isOwnProfile={isOwnProfile}
                                    visible={ps?.hideConnections === true}
                                />
                            }
                            title="Connections"
                        >
                            <Box className="flex flex-col gap-1.5">
                                {visibleConnections.map((connection) => (
                                    <Link
                                        external
                                        className="flex min-w-0 items-center gap-2 text-xs"
                                        href={`https://${connection.value}`}
                                        key={connection.id}
                                        size="xs"
                                    >
                                        <Globe className="shrink-0" size={13} />
                                        <Text className="truncate">
                                            {connection.value}
                                        </Text>
                                    </Link>
                                ))}
                            </Box>
                        </DetailCell>
                    ) : null}

                    {locationCell && !floatLocation
                        ? locationCell('col-start-2')
                        : null}

                    {showMemberSince ? (
                        <DetailCell
                            className="col-start-1"
                            title="Member Since"
                        >
                            <DateRow date={user?.createdAt} />
                        </DetailCell>
                    ) : null}

                    {joinedAt ? (
                        <DetailCell
                            className="col-start-2"
                            title="Joined Server"
                        >
                            <DateRow date={joinedAt} />
                        </DetailCell>
                    ) : null}
                </Box>
            ) : null}
        </>
    );
};
