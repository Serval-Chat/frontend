import { ConCommandRegistry } from '@/console/ConCommandRegistry';
import { ansitestCommand } from '@/console/commands/ansitest';
import { basicCommand } from '@/console/commands/basic';
import { clsCommand } from '@/console/commands/cls';
import { dateCommand } from '@/console/commands/date';
import { dotSlashCommand } from '@/console/commands/dotSlash';
import { echoCommand } from '@/console/commands/echo';
import { editCommand } from '@/console/commands/edit';
import { fallbackCommand } from '@/console/commands/fallback';
import { fastfetchCommand } from '@/console/commands/fastfetch';
import { filesystemCommands } from '@/console/commands/filesystem';
import { formatCommand } from '@/console/commands/format';
import { glassCommand } from '@/console/commands/glass';
import { helpCommand } from '@/console/commands/help';
import { meowCommand } from '@/console/commands/meow';
import { modeCommand } from '@/console/commands/mode';
import { progressCommand } from '@/console/commands/progress';
import { runCommand } from '@/console/commands/run';
import { snakeCommand } from '@/console/commands/snake';
import { sysmsgCommand } from '@/console/commands/sysmsg';
import { timeCommand } from '@/console/commands/time';
import { uploadCommand } from '@/console/commands/upload';
import { userctlCommand } from '@/console/commands/userctl';
import { verCommand } from '@/console/commands/ver';

export { ConCommandRegistry } from '@/console/ConCommandRegistry';
export { DosFileSystem } from '@/console/DosFileSystem';
export { Terminal } from '@/console/Terminal';
export type {
    ConsoleKeyEvent,
    ConsoleProgram,
    CommandContext,
    CommandResult,
    ConCommandReactor,
    CopyFileOptions,
    CopyFileResult,
} from '@/console/ConCommandRegistry';
export type { TerminalLine, TerminalSize } from '@/console/Terminal';
export type { DosAttribute, DosEntry } from '@/console/DosFileSystem';

export const registry = new ConCommandRegistry();

registry.register(echoCommand);
registry.register(dotSlashCommand);
registry.register(runCommand);
registry.register(helpCommand);
registry.register(modeCommand);
registry.register(verCommand);
registry.register(clsCommand);
registry.register(dateCommand);
registry.register(timeCommand);
for (const command of filesystemCommands) {
    registry.register(command);
}
registry.register(editCommand);
registry.register(uploadCommand);
registry.register(userctlCommand);
registry.register(progressCommand);
registry.register(snakeCommand);
registry.register(ansitestCommand);
registry.register(fastfetchCommand);
registry.register(meowCommand);
registry.register(basicCommand);
registry.register(formatCommand);
registry.register(sysmsgCommand);
registry.register(glassCommand);
registry.register(fallbackCommand);
