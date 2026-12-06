import { type Step, type World } from "./world.ts";
export declare const MAX_COMMAND_LENGTH = 300;
/** Splits a command line into words. Text in "…", '…' or «…» is one word; `>` and `>>` are words of their own. */
export declare const tokenize: (input: string) => ReadonlyArray<string>;
export declare const HELP: ReadonlyArray<readonly [string, string]>;
/** Runs one command line. `clear` is the terminal's own job: here it does nothing. */
export declare const runCommand: (world: World, input: string) => Step;
/** The file editor of the trainer saves a file (the same as `echo … > file`). */
export declare const saveFile: (world: World, name: string, content: string) => Step;
export declare const removeFile: (world: World, name: string) => Step;
