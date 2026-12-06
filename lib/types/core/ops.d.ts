import { type FileMap } from "./files.ts";
import { type Line, type Step, type World } from "./world.ts";
/** A step of the student: a command in the terminal, or a file saved or removed in the editor. */
export type Op = {
    readonly op: "cmd";
    readonly line: string;
} | {
    readonly op: "write";
    readonly path: string;
    readonly content: string;
} | {
    readonly op: "remove";
    readonly path: string;
};
/**
 * A step that builds the start of a scenario. Besides the student's steps: an empty repository on the made-up
 * server, and a commit that a classmate sends to the server (the student meets it with `git pull`).
 */
export type SetupOp = Op | {
    readonly op: "server";
    readonly url: string;
} | {
    readonly op: "classmate";
    readonly url: string;
    readonly author: string;
    readonly files: FileMap;
    readonly message: string;
};
export declare const applyOp: (world: World, op: Op) => Step;
/** The start of a scenario: its setup steps from an empty world. The student's command history starts empty. */
export declare const buildWorld: (setup: ReadonlyArray<SetupOp>) => World;
export interface Replayed {
    readonly world: World;
    readonly out: ReadonlyArray<Line>;
}
/** Runs the student's steps; the terminal shows each command and its output. */
export declare const replay: (start: World, ops: ReadonlyArray<Op>) => Replayed;
export declare const MAX_OPS = 500;
/** Reads a saved log of steps; anything that is not a list of steps gives `undefined`. */
export declare const parseOps: (value: unknown) => ReadonlyArray<Op> | undefined;
