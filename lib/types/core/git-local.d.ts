import { type FileMap } from "./files.ts";
import { type Repo } from "./repo.ts";
import { type Step, type World } from "./world.ts";
export type ChangeKind = "new" | "changed" | "removed";
export interface Change {
    readonly name: string;
    readonly kind: ChangeKind;
}
/** What `git status` reports. */
export interface Status {
    /** Changes in the staging area: the next commit saves them. */
    readonly staged: ReadonlyArray<Change>;
    /** Changes of tracked files that are not in the staging area. */
    readonly unstaged: ReadonlyArray<Change>;
    readonly untracked: ReadonlyArray<string>;
    readonly conflicts: ReadonlyArray<string>;
}
export declare const statusOf: (work: FileMap, repo: Repo) => Status;
export declare const isClean: (s: Status) => boolean;
export declare const needRepo: (world: World) => Step;
export declare const gitInit: (world: World) => Step;
export declare const gitStatus: (world: World, repo: Repo) => Step;
export declare const gitAdd: (world: World, repo: Repo, args: ReadonlyArray<string>) => Step;
export declare const gitCommit: (world: World, repo: Repo, args: ReadonlyArray<string>) => Step;
export declare const gitLog: (world: World, repo: Repo, args: ReadonlyArray<string>) => Step;
export declare const gitDiff: (world: World, repo: Repo, args: ReadonlyArray<string>) => Step;
export declare const gitRestore: (world: World, repo: Repo, args: ReadonlyArray<string>) => Step;
export declare const gitConfig: (world: World, args: ReadonlyArray<string>) => Step;
