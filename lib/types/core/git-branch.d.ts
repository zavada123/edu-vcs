import { type Repo } from "./repo.ts";
import { type Step, type World } from "./world.ts";
export declare const gitBranch: (world: World, repo: Repo, args: ReadonlyArray<string>) => Step;
export declare const gitSwitch: (world: World, repo: Repo, args: ReadonlyArray<string>) => Step;
/** A branch name or a server branch (`origin/main`): the commit id. */
export declare const resolveRef: (repo: Repo, ref: string) => string | undefined;
/** Merge a commit into the current branch: fast-forward, a merge commit, or a stop on a conflict. */
export declare const mergeInto: (world: World, repo: Repo, theirs: string, label: string) => Step;
export declare const gitMerge: (world: World, repo: Repo, args: ReadonlyArray<string>) => Step;
