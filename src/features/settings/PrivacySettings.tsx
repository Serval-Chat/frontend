import { useMemo, useState } from 'react';

import {
    useMe,
    useUpdateLocation,
    useUpdatePrivacySettings,
    useUpdateTimezone,
} from '@/api/users/users.queries';
import type { PrivacySettings as PrivacySettingsType } from '@/api/users/users.types';
import { CountryFlag } from '@/features/users/CountryFlag';
import { Button } from '@/ui/primitives/Button';
import { DropdownWithSearch } from '@/ui/primitives/DropdownWithSearch';
import { Heading } from '@/ui/primitives/Heading';
import { Input } from '@/ui/primitives/Input';
import { Text } from '@/ui/primitives/Text';
import { useToast } from '@/ui/primitives/Toast';
import { Toggle } from '@/ui/primitives/Toggle';
import { getCountryOptions } from '@/utils/countries';
import { extractApiError } from '@/utils/extractApiError';
import { detectTimezone, getTimezoneOptions } from '@/utils/timezone';

interface PrivacyToggleRowProps {
    label: string;
    description: string;
    checked: boolean;
    disabled?: boolean;
    onCheckedChange: (checked: boolean) => void;
    children?: React.ReactNode;
}

const PrivacyToggleRow = ({
    label,
    description,
    checked,
    disabled,
    onCheckedChange,
    children,
}: PrivacyToggleRowProps) => (
    <div className="glass rounded-lg border border-border-subtle bg-bg-subtle p-4">
        <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
                <Text weight="bold">{label}</Text>
                <Text size="xs" variant="muted">
                    {description}
                </Text>
            </div>
            <Toggle
                aria-label={label}
                checked={checked}
                disabled={disabled}
                onCheckedChange={onCheckedChange}
            />
        </div>
        {children ? <div className="mt-3">{children}</div> : null}
    </div>
);

const LocalTimeRow = ({ timezone }: { timezone: string | null }) => {
    const { mutate: updateTimezone, isPending } = useUpdateTimezone();
    const { showToast } = useToast();

    const options = useMemo(
        () => getTimezoneOptions(new Date(), [timezone, detectTimezone()]),
        [timezone],
    );

    const save = (next: string | null): void => {
        updateTimezone(next, {
            onError: (): void => {
                showToast('Failed to update timezone.', 'error');
            },
        });
    };

    return (
        <PrivacyToggleRow
            checked={timezone !== null}
            description="Show your current local time on your profile. Off by default."
            disabled={isPending}
            label="Show My Local Time"
            onCheckedChange={(checked): void => {
                save(checked ? detectTimezone() : null);
            }}
        >
            {timezone !== null ? (
                <DropdownWithSearch
                    allowClear={false}
                    aria-label="Timezone"
                    disabled={isPending}
                    noOptionsMessage="No matching timezones"
                    options={options}
                    searchPlaceholder="Search timezones..."
                    value={timezone}
                    onChange={(next): void => {
                        if (next) save(next);
                    }}
                />
            ) : null}
        </PrivacyToggleRow>
    );
};

const LocationRow = ({
    country,
    city,
}: {
    country: string | null;
    city: string | null;
}) => {
    const { mutate: updateLocation, isPending } = useUpdateLocation();
    const { showToast } = useToast();
    const [enabling, setEnabling] = useState(false);
    const [cityDraft, setCityDraft] = useState(city ?? '');
    const countryOptions = useMemo(
        () =>
            getCountryOptions().map((option) => ({
                ...option,
                icon: <CountryFlag code={option.id} />,
            })),
        [],
    );

    const shown = country !== null || enabling;
    const trimmedCity = cityDraft.trim();
    const cityChanged = trimmedCity !== (city ?? '');

    const save = (next: { country: string | null; city: string | null }) => {
        updateLocation(next, {
            onError: (error): void => {
                showToast(
                    extractApiError(error, 'Failed to update location.'),
                    'error',
                );
            },
        });
    };

    const saveCity = (): void => {
        if (country !== null && cityChanged) {
            save({ country, city: trimmedCity || null });
        }
    };

    return (
        <PrivacyToggleRow
            checked={shown}
            description="Show your country, and optionally your city, on your profile. Off by default."
            disabled={isPending}
            label="Show My Location"
            onCheckedChange={(checked): void => {
                if (checked) setEnabling(true);
                else if (country === null) setEnabling(false);
                else save({ country: null, city: null });
            }}
        >
            {shown ? (
                <div className="flex flex-col gap-2">
                    <DropdownWithSearch
                        allowClear={false}
                        aria-label="Country"
                        disabled={isPending}
                        noOptionsMessage="No matching countries"
                        options={countryOptions}
                        placeholder="Choose a country"
                        searchPlaceholder="Search countries..."
                        value={country}
                        onChange={(next): void => {
                            if (next) save({ country: next, city });
                        }}
                    />
                    <div className="flex gap-2">
                        <Input
                            aria-label="City"
                            disabled={country === null || isPending}
                            maxLength={64}
                            placeholder={
                                country === null
                                    ? 'Choose a country first'
                                    : 'City (optional)'
                            }
                            value={cityDraft}
                            onChange={(event): void => {
                                setCityDraft(event.target.value);
                            }}
                            onKeyDown={(event): void => {
                                if (event.key === 'Enter') saveCity();
                            }}
                        />
                        <Button
                            disabled={country === null || !cityChanged}
                            loading={isPending}
                            size="sm"
                            variant="primary"
                            onClick={saveCity}
                        >
                            Save
                        </Button>
                    </div>
                </div>
            ) : null}
        </PrivacyToggleRow>
    );
};

export const PrivacySettings = () => {
    const { data: user } = useMe();
    const { mutate: updatePrivacy, isPending } = useUpdatePrivacySettings();
    const { showToast } = useToast();

    if (!user) return null;

    const ps = user.privacySettings ?? {
        privateProfile: false,
        hideDisplayName: false,
        hidePronouns: false,
        hideConnections: false,
        hideBio: false,
        hideStatus: false,
    };

    const handleToggle = (
        key: keyof PrivacySettingsType,
        value: boolean,
    ): void => {
        updatePrivacy(
            { [key]: value },
            {
                onError: (): void => {
                    showToast('Failed to update privacy settings.', 'error');
                },
            },
        );
    };

    return (
        <div className="max-w-2xl">
            <Heading className="mb-1" level={3}>
                Privacy
            </Heading>
            <Text className="mb-6" size="sm" variant="muted">
                Control what others can see on your profile.
            </Text>

            <div className="space-y-3">
                <div className="mb-2">
                    <Text
                        className="mb-3 text-sm font-bold uppercase"
                        variant="muted"
                    >
                        Profile Visibility
                    </Text>
                    <PrivacyToggleRow
                        checked={ps.privateProfile}
                        description="Only people you follow or are friends with can view your full profile."
                        disabled={isPending}
                        label="Private Profile"
                        onCheckedChange={(v): void => {
                            handleToggle('privateProfile', v);
                        }}
                    />
                </div>

                <div>
                    <Text
                        className="mb-3 text-sm font-bold uppercase"
                        variant="muted"
                    >
                        Hide Specific Fields
                    </Text>
                    <div className="space-y-2">
                        <PrivacyToggleRow
                            checked={ps.hideDisplayName}
                            description="Your display name will not be shown to others."
                            disabled={isPending}
                            label="Make Display Name Private"
                            onCheckedChange={(v): void => {
                                handleToggle('hideDisplayName', v);
                            }}
                        />
                        <PrivacyToggleRow
                            checked={ps.hidePronouns}
                            description="Your pronouns will not be shown to others."
                            disabled={isPending}
                            label="Make Pronouns Private"
                            onCheckedChange={(v): void => {
                                handleToggle('hidePronouns', v);
                            }}
                        />
                        <PrivacyToggleRow
                            checked={ps.hideBio}
                            description="Your bio will not be shown to others."
                            disabled={isPending}
                            label="Make Bio Private"
                            onCheckedChange={(v): void => {
                                handleToggle('hideBio', v);
                            }}
                        />
                        <PrivacyToggleRow
                            checked={ps.hideStatus}
                            description="Your custom status will not be shown to others."
                            disabled={isPending}
                            label="Make Status Private"
                            onCheckedChange={(v): void => {
                                handleToggle('hideStatus', v);
                            }}
                        />
                        <PrivacyToggleRow
                            checked={ps.hideConnections}
                            description="Your linked websites and connections will not be shown to others."
                            disabled={isPending}
                            label="Make Connections Private"
                            onCheckedChange={(v): void => {
                                handleToggle('hideConnections', v);
                            }}
                        />
                    </div>
                </div>

                <div>
                    <Text
                        className="mb-3 text-sm font-bold uppercase"
                        variant="muted"
                    >
                        Location & Time
                    </Text>
                    <div className="space-y-2">
                        <LocationRow
                            city={user.city ?? null}
                            country={user.country ?? null}
                            // Keyed on the saved values so an unsaved city
                            // draft is dropped when the profile changes.
                            key={`${user.country ?? ''}|${user.city ?? ''}`}
                        />
                        <LocalTimeRow timezone={user.timezone ?? null} />
                    </div>
                </div>
            </div>
        </div>
    );
};
