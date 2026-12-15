import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
    LexicalTypeaheadMenuPlugin,
    MenuOption,
} from '@lexical/react/LexicalTypeaheadMenuPlugin';
import {
    $getSelection,
    $isRangeSelection,
    COMMAND_PRIORITY_EDITOR,
} from 'lexical';
import type { TextNode } from 'lexical';

import type { SlashCommand } from '@/api/interactions/interactions.api';
import type { ServerMember } from '@/api/servers/servers.types';
import { Box } from '@/ui/primitives/Box';
import { Text } from '@/ui/primitives/Text';
import { cn } from '@/utils/cn';

import { $createSlashArgChipNode } from './SlashArgChipNode';
import { $createSlashCommandChipNode } from './SlashCommandChipNode';
import {
    CANCEL_SLASH_COMMAND,
    clearSlashChips,
    focusSlashArgInput,
} from './slashChipHelpers';

class SlashCommandOption extends MenuOption {
    type: 'command' | 'user';
    command?: SlashCommand;
    user?: ServerMember['user'];

    constructor(
        data:
            | { type: 'command'; command: SlashCommand }
            | {
                  type: 'user';
                  user: ServerMember['user'];
              },
    ) {
        super(
            data.type === 'command'
                ? `slash-cmd-${data.command.id}`
                : `slash-user-${data.user.id}`,
        );
        this.type = data.type;
        if (data.type === 'command') {
            this.command = data.command;
        } else {
            this.user = data.user;
        }
    }
}

interface MenuWrapperProps {
    anchorElementRef: React.RefObject<HTMLElement | null>;
    selectedIndex: number | null;
    setHighlightedIndex: (index: number) => void;
    options: SlashCommandOption[];
    selectOptionAndCleanUp: (option: SlashCommandOption) => void;
}

const MenuWrapper = ({
    anchorElementRef,
    selectedIndex,
    setHighlightedIndex,
    options,
    selectOptionAndCleanUp,
}: MenuWrapperProps): React.ReactNode => {
    const mobileMenuEdgeGap = 16;
    const [mobileMenuStyle, setMobileMenuStyle] =
        React.useState<React.CSSProperties>();

    React.useEffect((): void => {
        if (selectedIndex === null && options.length > 0) {
            setHighlightedIndex(0);
        }
    }, [options.length, selectedIndex, setHighlightedIndex]);

    React.useLayoutEffect((): (() => void) | undefined => {
        if (options.length === 0) return;

        const updateMobileMenuStyle = (): void => {
            const anchorElement = anchorElementRef.current;
            if (
                !anchorElement ||
                !globalThis.matchMedia('(max-width: 768px)').matches
            ) {
                setMobileMenuStyle(undefined);
                return;
            }

            const anchorRect = anchorElement.getBoundingClientRect();
            const visualViewport = window.visualViewport;
            const viewportLeft = visualViewport?.offsetLeft ?? 0;
            const viewportWidth = visualViewport?.width ?? window.innerWidth;

            setMobileMenuStyle({
                left: viewportLeft - anchorRect.left + mobileMenuEdgeGap,
                right: 'auto',
                width: viewportWidth - mobileMenuEdgeGap * 2,
            });
        };

        updateMobileMenuStyle();
        window.addEventListener('resize', updateMobileMenuStyle);
        window.visualViewport?.addEventListener(
            'resize',
            updateMobileMenuStyle,
        );
        window.visualViewport?.addEventListener(
            'scroll',
            updateMobileMenuStyle,
            { passive: true },
        );

        return (): void => {
            window.removeEventListener('resize', updateMobileMenuStyle);
            window.visualViewport?.removeEventListener(
                'resize',
                updateMobileMenuStyle,
            );
            window.visualViewport?.removeEventListener(
                'scroll',
                updateMobileMenuStyle,
            );
        };
    }, [anchorElementRef, options.length]);

    const resolvedMobileMenuStyle =
        options.length === 0 ? undefined : mobileMenuStyle;

    return (
        <Box
            className="glass absolute right-0 bottom-full left-0 z-[var(--z-index-popover)] mx-4 mb-2 overflow-hidden rounded-lg border border-border-subtle bg-background shadow-lg backdrop-blur-md max-md:mx-0 max-md:rounded-none"
            style={resolvedMobileMenuStyle}
        >
            <Box className="scrollbar-thin max-h-72 overflow-y-auto p-1">
                {options.map((option, index) => (
                    <Box
                        className={cn(
                            'flex cursor-pointer items-center gap-3 rounded-md px-3 py-1.5 transition-colors max-md:py-2.5',
                            index === (selectedIndex ?? 0)
                                ? 'bg-primary/15 text-foreground'
                                : 'hover:bg-white/5',
                        )}
                        key={option.key}
                        onClick={(): void => {
                            selectOptionAndCleanUp(option);
                        }}
                    >
                        <Text
                            className={cn(
                                'truncate text-sm font-bold',
                                index === (selectedIndex ?? 0)
                                    ? 'text-primary'
                                    : 'text-foreground',
                            )}
                        >
                            {option.type === 'command'
                                ? `/${option.command?.name ?? ''}`
                                : option.user?.displayName ||
                                  option.user?.username}
                        </Text>
                        <Text className="truncate" size="xs" variant="muted">
                            {option.type === 'command'
                                ? option.command?.description
                                : `@${option.user?.username ?? ''}`}
                        </Text>
                    </Box>
                ))}
            </Box>
        </Box>
    );
};

interface LexicalSlashCommandPluginProps {
    commands: SlashCommand[];
    members?: ServerMember[];
    enabled: boolean;
    isOpenRef?: React.MutableRefObject<boolean>;
}

export const LexicalSlashCommandPlugin = ({
    commands,
    enabled,
    isOpenRef,
}: LexicalSlashCommandPluginProps) => {
    const [editor] = useLexicalComposerContext();
    const [queryString, setQueryString] = useState<string | null>(null);

    useEffect(
        (): (() => void) =>
            editor.registerCommand(
                CANCEL_SLASH_COMMAND,
                (): true => {
                    editor.update((): void => {
                        clearSlashChips();
                    });
                    return true;
                },
                COMMAND_PRIORITY_EDITOR,
            ),
        [editor],
    );

    const options = useMemo((): SlashCommandOption[] => {
        if (!enabled || queryString === null) return [];
        if (!queryString.startsWith('cmd:')) return [];

        const query = queryString.slice(4).toLowerCase();
        return commands
            .filter((command): boolean =>
                command.name.toLowerCase().includes(query),
            )
            .slice(0, 10)
            .map(
                (command): SlashCommandOption =>
                    new SlashCommandOption({ type: 'command', command }),
            );
    }, [commands, enabled, queryString]);

    const isOpen = enabled && queryString !== null && options.length > 0;

    React.useEffect((): void => {
        // false positive: queryString is set by Lexical's own onQueryChange
        // callback below (an external subscription), not a handler in this
        // component, so there's no single event handler to move this ref sync into.
        // react-doctor-disable-next-line react-doctor/no-event-handler
        if (isOpenRef) {
            isOpenRef.current = isOpen;
        }
    }, [isOpen, isOpenRef]);

    const matchTrigger = useCallback(
        (text: string) => {
            if (!enabled) return null;

            const commandMatch = /^\/([a-zA-Z0-9_-]{0,50})$/.exec(text);
            if (commandMatch) {
                return {
                    leadOffset: 0,
                    matchingString: `cmd:${commandMatch[1]}`,
                    replaceableString: text,
                };
            }

            return null;
        },
        [enabled],
    );

    const onSelectOption = useCallback(
        (
            selectedOption: SlashCommandOption,
            nodeToRemove: TextNode | null,
            closeMenu: () => void,
        ): void => {
            editor.update((): void => {
                if (nodeToRemove) {
                    nodeToRemove.remove();
                }
                const selection = $getSelection();
                if (!$isRangeSelection(selection)) return;

                if (
                    selectedOption.type !== 'command' ||
                    !selectedOption.command
                ) {
                    return;
                }

                const cmdOptions = selectedOption.command.options ?? [];
                const nodes = [
                    $createSlashCommandChipNode(
                        selectedOption.command.name,
                        selectedOption.command.id,
                    ),
                    ...cmdOptions.map((opt, i) =>
                        $createSlashArgChipNode(
                            opt.name,
                            i,
                            opt.required ?? false,
                            i === cmdOptions.length - 1,
                        ),
                    ),
                ];

                selection.insertNodes(nodes);

                if (cmdOptions.length > 0) {
                    setTimeout((): void => {
                        focusSlashArgInput(editor, 0);
                    }, 60);
                }

                closeMenu();
            });
        },
        [editor],
    );

    return (
        <LexicalTypeaheadMenuPlugin<SlashCommandOption>
            menuRenderFn={(
                anchorElementRef,
                { selectedIndex, selectOptionAndCleanUp, setHighlightedIndex },
            ) => {
                const menuOpen = options.length > 0;
                if (!menuOpen) return null;

                return (
                    <MenuWrapper
                        anchorElementRef={anchorElementRef}
                        options={options}
                        selectOptionAndCleanUp={selectOptionAndCleanUp}
                        selectedIndex={selectedIndex}
                        setHighlightedIndex={setHighlightedIndex}
                    />
                );
            }}
            options={options}
            triggerFn={matchTrigger}
            onQueryChange={setQueryString}
            onSelectOption={onSelectOption}
        />
    );
};
