import { type FileMap } from "./files.ts";
/** One saved snapshot of the project. The id is a short made-up hash: the same steps always give the same ids. */
export interface Commit {
    readonly id: string;
    readonly parents: ReadonlyArray<string>;
    readonly message: string;
    readonly author: string;
    readonly tree: FileMap;
    /** Order of creation in the whole world: the graph puts commits from left to right by it. */
    readonly seq: number;
}
export type Commits = Readonly<Record<string, Commit>>;
/** A merge that stopped on a conflict: `git add` the fixed files, then `git commit`. */
export interface Merging {
    readonly branch: string;
    readonly theirs: string;
    /** Files that still have a conflict. `git add` removes a fixed file from the list. */
    readonly conflicts: ReadonlyArray<string>;
}
export interface Remote {
    readonly name: string;
    readonly url: string;
}
/** The local repository (the `.git` folder). */
export interface Repo {
    readonly commits: Commits;
    /** Branch → id of its last commit. A new repository has no branches until the first commit. */
    readonly branches: Readonly<Record<string, string>>;
    /** The current branch. There is no "detached HEAD" in the trainer. */
    readonly head: string;
    /** The staging area: the snapshot the next commit saves. */
    readonly index: FileMap;
    readonly merging: Merging | null;
    readonly remote: Remote | null;
    /** Branch on the server → the commit as the last fetch or push saw it (`origin/main`). */
    readonly tracking: Readonly<Record<string, string>>;
    /** Branches that know their branch on the server (`push -u`, `clone`): `git push` and `git pull` work without names. */
    readonly upstream: ReadonlyArray<string>;
}
/** A repository on the made-up server (like GitHub). */
export interface ServerRepo {
    readonly url: string;
    readonly commits: Commits;
    readonly branches: Readonly<Record<string, string>>;
}
export declare const DEFAULT_BRANCH = "main";
export declare const REMOTE_NAME = "origin";
export declare const emptyRepo: Repo;
/** FNV-1a: a short, stable hex id for a commit. */
export declare const shortHash: (text: string) => string;
export declare const makeCommit: (seq: number, parents: ReadonlyArray<string>, message: string, author: string, tree: FileMap) => Commit;
export declare const headId: (repo: Repo) => string | undefined;
export declare const headTree: (repo: Repo) => FileMap;
/** The commit and every commit before it. */
export declare const ancestors: (commits: Commits, id: string) => ReadonlySet<string>;
/** True when `a` is `b` or comes before it. */
export declare const isAncestor: (commits: Commits, a: string, b: string) => boolean;
/** The newest commit that both histories share. */
export declare const mergeBase: (commits: Commits, a: string, b: string) => string | undefined;
/** Commits of a history, newest first. */
export declare const historyOf: (commits: Commits, tips: ReadonlyArray<string>) => ReadonlyArray<Commit>;
/** Commits of `from` and all before it, added to `into`. */
export declare const copyHistory: (into: Commits, from: Commits, tip: string) => Commits;
export interface Merged {
    readonly tree: FileMap;
    readonly conflicts: ReadonlyArray<string>;
}
/**
 * Three-way merge of whole files: a file changed on one side takes that change; a file changed on both sides in
 * different ways is a conflict with both texts between the marks. Real git merges by lines; for the trainer a whole
 * file is enough and easy to read.
 */
export declare const mergeTrees: (base: FileMap, ours: FileMap, theirs: FileMap, branch: string) => Merged;
