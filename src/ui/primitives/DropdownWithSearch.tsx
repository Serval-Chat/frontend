import React, { useEffect, useMemo, useRef, useState } from 'react';

import { Check, ChevronDown, Search, X } from 'lucide-react';

import { Box } from '@/ui/primitives/Box';
import { Button } from '@/ui/primitives/Button';
import { Text } from '@/ui/primitives/Text';
import { colors } from '@/ui/theme';
import { cn } from '@/utils/cn';

import { Input } from './Input';
import { Popover } from './Popover';

interface DropdownOption {
    id: string;
    label: string;
    displayLabel?: React.ReactNode;
    icon?: React.ReactNode;
    description?: string;
}

interface DropdownWithSearchProps {
    options: DropdownOption[];
    value: string | null;
    onChange: (value: string | null) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    label?: string;
    className?: string;
    noOptionsMessage?: string;
    allowClear?: boolean;
    disabled?: boolean;
    'aria-label'?: string;
}

export const DropdownWithSearch = ({
    options,
    value,
    onChange,
    placeholder = 'Select an option',
    searchPlaceholder = 'Search...',
    label,
    className,
    noOptionsMessage = 'No options found',
    allowClear = true,
    disabled,
    'aria-label': ariaLabel,
}: DropdownWithSearchProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [triggerWidth, setTriggerWidth] = useState<number>();
    const triggerRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);

    const selectedOption = useMemo(
        (): DropdownOption | undefined =>
            options.find((opt): boolean => opt.id === value),
        [options, value],
    );

    const filteredOptions = useMemo(
        (): DropdownOption[] =>
            options.filter((opt): boolean =>
                opt.label.toLowerCase().includes(searchQuery.toLowerCase()),
            ),
        [options, searchQuery],
    );

    useEffect(() => {
        if (isOpen) searchRef.current?.focus();
    }, [isOpen]);

    const close = (): void => {
        setIsOpen(false);
        setSearchQuery('');
    };

    const handleToggle = (): void => {
        if (isOpen) {
            close();
            return;
        }
        setTriggerWidth(triggerRef.current?.offsetWidth);
        setIsOpen(true);
    };

    const handleSelect = (optionId: string | null): void => {
        onChange(optionId);
        close();
    };

    const handleClear = (e: React.SyntheticEvent): void => {
        e.stopPropagation();
        onChange(null);
    };

    return (
        <Box className={cn('w-full', className)}>
            {label ? (
                <Text
                    as="label"
                    className="mb-2 block text-xs font-bold tracking-wider text-muted-foreground uppercase"
                >
                    {label}
                </Text>
            ) : null}

            <div ref={triggerRef}>
                <Button
                    fullWidth
                    aria-expanded={isOpen}
                    aria-label={
                        ariaLabel
                            ? `${ariaLabel}: ${selectedOption?.label ?? placeholder}`
                            : undefined
                    }
                    className={cn(
                        'flex h-10 w-full items-center justify-between rounded-lg px-4 py-2 text-sm shadow-none transition-all duration-200 focus:ring-2 focus:ring-primary/20 focus:outline-none',
                        isOpen && 'ring-2 ring-primary/20',
                    )}
                    disabled={disabled}
                    justify="between"
                    style={{
                        backgroundColor: colors.bgSubtle,
                        borderColor: isOpen
                            ? colors.primary
                            : colors.borderSubtle,
                    }}
                    type="button"
                    variant="normal"
                    onClick={handleToggle}
                >
                    <div className="flex items-center gap-3 truncate">
                        {selectedOption?.icon ? (
                            <div className="flex-shrink-0">
                                {selectedOption.icon}
                            </div>
                        ) : null}
                        <span
                            className={cn(
                                'truncate',
                                selectedOption
                                    ? 'text-foreground'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {selectedOption
                                ? selectedOption.displayLabel ||
                                  selectedOption.label
                                : placeholder}
                        </span>
                    </div>

                    <div className="ml-2 flex flex-shrink-0 items-center gap-1">
                        {allowClear && value && !disabled ? (
                            <button
                                aria-label="Clear selection"
                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-bg-subtle"
                                type="button"
                                onClick={handleClear}
                                onKeyDown={(e): void => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        handleClear(e);
                                    }
                                }}
                            >
                                <X size={14} />
                            </button>
                        ) : null}
                        <ChevronDown
                            className={cn(
                                'text-muted-foreground transition-transform duration-200',
                                isOpen && 'rotate-180',
                            )}
                            size={16}
                        />
                    </div>
                </Button>
            </div>

            <Popover
                className="flex flex-col"
                isOpen={isOpen}
                offset={8}
                placement="bottom"
                triggerRef={triggerRef}
                onClose={close}
            >
                <div style={{ width: triggerWidth }}>
                    <div className="border-b border-border-subtle bg-background/50 p-2 backdrop-blur-sm">
                        <Input
                            icon={<Search size={14} />}
                            placeholder={searchPlaceholder}
                            ref={searchRef}
                            size="sm"
                            value={searchQuery}
                            onChange={(e): void => {
                                setSearchQuery(e.target.value);
                            }}
                            onKeyDown={(e): void => {
                                if (e.key !== 'Enter') return;
                                const [onlyMatch, ...rest] = filteredOptions;
                                if (onlyMatch && rest.length === 0) {
                                    handleSelect(onlyMatch.id);
                                }
                            }}
                        />
                    </div>

                    <div className="custom-scrollbar max-h-60 overflow-y-auto p-1">
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((option) => (
                                <Button
                                    fullWidth
                                    className={cn(
                                        'group flex w-full items-center justify-between rounded-md border-none px-3 py-2 text-left shadow-none transition-colors',
                                        option.id === value
                                            ? 'bg-primary/10 text-primary'
                                            : 'text-muted-foreground hover:bg-bg-subtle hover:text-foreground',
                                    )}
                                    justify="start"
                                    key={option.id || option.label}
                                    size="md"
                                    variant="ghost"
                                    onClick={(): void => {
                                        handleSelect(option.id);
                                    }}
                                >
                                    <div className="flex items-center gap-3 overflow-hidden">
                                        {option.icon ? (
                                            <div className="flex-shrink-0">
                                                {option.icon}
                                            </div>
                                        ) : null}
                                        <div className="flex min-w-0 flex-col">
                                            <span className="truncate text-sm font-medium">
                                                {option.displayLabel ||
                                                    option.label}
                                            </span>
                                            {option.description ? (
                                                <span className="truncate text-[10px] opacity-70">
                                                    {option.description}
                                                </span>
                                            ) : null}
                                        </div>
                                    </div>
                                    {option.id === value ? (
                                        <Check
                                            className="ml-2 flex-shrink-0"
                                            size={14}
                                        />
                                    ) : null}
                                </Button>
                            ))
                        ) : (
                            <div className="p-4 text-center">
                                <Text
                                    className="text-muted-foreground"
                                    size="xs"
                                >
                                    {noOptionsMessage}
                                </Text>
                            </div>
                        )}
                    </div>
                </div>
            </Popover>
        </Box>
    );
};
