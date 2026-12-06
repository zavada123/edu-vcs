import type { World } from "./world.ts";
/** What a goal checks. Branch names default to the current branch where a goal allows it. */
export type GoalCheck = 
/** The folder has a repository. */
{
    readonly type: "repo";
}
/** The student ran a command that starts with these words, e.g. "git status". */
 | {
    readonly type: "ran";
    readonly command: string;
}
/** The last commit of a branch has the file; with `contains`, its text has these words. */
 | {
    readonly type: "committed";
    readonly path: string;
    readonly branch?: string;
    readonly contains?: string;
}
/** A branch does not have the file in its last commit. */
 | {
    readonly type: "notCommitted";
    readonly path: string;
    readonly branch: string;
}
/** Nothing to commit: no changes, no untracked files, no conflicts. */
 | {
    readonly type: "clean";
}
/** A branch has at least `min` commits in its history. */
 | {
    readonly type: "commits";
    readonly min: number;
    readonly branch?: string;
} | {
    readonly type: "branchExists";
    readonly name: string;
} | {
    readonly type: "onBranch";
    readonly name: string;
}
/** `branch` has commits that `base` does not have. */
 | {
    readonly type: "ahead";
    readonly branch: string;
    readonly base: string;
}
/** Every commit of `from` is in `into`. */
 | {
    readonly type: "merged";
    readonly from: string;
    readonly into: string;
}
/** The last commit of the branch is a merge commit (two parents). */
 | {
    readonly type: "mergeCommit";
    readonly branch: string;
}
/** The file in the folder is the same as in the last commit of the current branch. */
 | {
    readonly type: "restored";
    readonly path: string;
}
/** The file in the folder has changes that are not committed. */
 | {
    readonly type: "uncommitted";
    readonly path: string;
}
/** The last commit changed exactly these files. */
 | {
    readonly type: "lastCommitChanged";
    readonly paths: ReadonlyArray<string>;
}
/** A merge is committed: the last commit has two parents, and no file has conflict marks. */
 | {
    readonly type: "noConflict";
}
/** The repository knows the server `origin`. */
 | {
    readonly type: "remote";
}
/** The last commit of the server branch has the file. */
 | {
    readonly type: "serverHas";
    readonly path: string;
    readonly branch: string;
}
/** The server has the branch, with the same last commit as the local branch. */
 | {
    readonly type: "pushed";
    readonly branch: string;
}
/** The local branch has a commit of this author (a classmate's commit came with pull). */
 | {
    readonly type: "hasCommitBy";
    readonly author: string;
    readonly branch: string;
};
/** A condition of a task: the check, its text in the task card, and a hint when it is not met. */
export type Goal = GoalCheck & {
    readonly text: string;
    readonly hint: string;
};
export interface GoalResult {
    readonly text: string;
    readonly hint: string;
    readonly ok: boolean;
}
export declare const checkGoal: (world: World, goal: GoalCheck) => boolean;
export declare const checkGoals: (world: World, goals: ReadonlyArray<Goal>) => ReadonlyArray<GoalResult>;
export declare const allMet: (results: ReadonlyArray<GoalResult>) => boolean;
