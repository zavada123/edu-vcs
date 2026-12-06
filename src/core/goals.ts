import { changedNames, hasConflictMarks } from "./files.ts"
import { isClean, statusOf } from "./git-local.ts"
import { ancestors, headId, headTree, isAncestor, type Repo } from "./repo.ts"
import type { World } from "./world.ts"

/** What a goal checks. Branch names default to the current branch where a goal allows it. */
export type GoalCheck =
  /** The folder has a repository. */
  | { readonly type: "repo" }
  /** The student ran a command that starts with these words, e.g. "git status". */
  | { readonly type: "ran"; readonly command: string }
  /** The last commit of a branch has the file; with `contains`, its text has these words. */
  | { readonly type: "committed"; readonly path: string; readonly branch?: string; readonly contains?: string }
  /** A branch does not have the file in its last commit. */
  | { readonly type: "notCommitted"; readonly path: string; readonly branch: string }
  /** Nothing to commit: no changes, no untracked files, no conflicts. */
  | { readonly type: "clean" }
  /** A branch has at least `min` commits in its history. */
  | { readonly type: "commits"; readonly min: number; readonly branch?: string }
  | { readonly type: "branchExists"; readonly name: string }
  | { readonly type: "onBranch"; readonly name: string }
  /** `branch` has commits that `base` does not have. */
  | { readonly type: "ahead"; readonly branch: string; readonly base: string }
  /** Every commit of `from` is in `into`. */
  | { readonly type: "merged"; readonly from: string; readonly into: string }
  /** The last commit of the branch is a merge commit (two parents). */
  | { readonly type: "mergeCommit"; readonly branch: string }
  /** The file in the folder is the same as in the last commit of the current branch. */
  | { readonly type: "restored"; readonly path: string }
  /** The file in the folder has changes that are not committed. */
  | { readonly type: "uncommitted"; readonly path: string }
  /** The last commit changed exactly these files. */
  | { readonly type: "lastCommitChanged"; readonly paths: ReadonlyArray<string> }
  /** A merge is committed: the last commit has two parents, and no file has conflict marks. */
  | { readonly type: "noConflict" }
  /** The repository knows the server `origin`. */
  | { readonly type: "remote" }
  /** The last commit of the server branch has the file. */
  | { readonly type: "serverHas"; readonly path: string; readonly branch: string }
  /** The server has the branch, with the same last commit as the local branch. */
  | { readonly type: "pushed"; readonly branch: string }
  /** The local branch has a commit of this author (a classmate's commit came with pull). */
  | { readonly type: "hasCommitBy"; readonly author: string; readonly branch: string }

/** A condition of a task: the check, its text in the task card, and a hint when it is not met. */
export type Goal = GoalCheck & { readonly text: string; readonly hint: string }

export interface GoalResult {
  readonly text: string
  readonly hint: string
  readonly ok: boolean
}

const tipTree = (repo: Repo, branch: string | undefined) => {
  const id = repo.branches[branch ?? repo.head]
  return id === undefined ? undefined : repo.commits[id]?.tree
}

const sameCommand = (ran: string, command: string): boolean => {
  const words = (s: string) => s.trim().split(/\s+/)
  const want = words(command)
  const got = words(ran)
  return want.every((w, i) => got[i] === w)
}

const checkRepo = (world: World, repo: Repo, goal: GoalCheck): boolean => {
  switch (goal.type) {
    case "repo":
      return true
    case "ran":
      return world.history.some((h) => sameCommand(h, goal.command))
    case "committed": {
      const text = tipTree(repo, goal.branch)?.[goal.path]
      return text !== undefined && (goal.contains === undefined || text.toLowerCase().includes(goal.contains.toLowerCase()))
    }
    case "notCommitted": {
      const tree = tipTree(repo, goal.branch)
      return tree !== undefined && tree[goal.path] === undefined
    }
    case "clean":
      return headId(repo) !== undefined && isClean(statusOf(world.work, repo))
    case "commits": {
      const id = repo.branches[goal.branch ?? repo.head]
      return id !== undefined && ancestors(repo.commits, id).size >= goal.min
    }
    case "branchExists":
      return repo.branches[goal.name] !== undefined
    case "onBranch":
      return repo.head === goal.name
    case "ahead": {
      const a = repo.branches[goal.branch]
      const b = repo.branches[goal.base]
      return a !== undefined && b !== undefined && !isAncestor(repo.commits, a, b)
    }
    case "merged": {
      const from = repo.branches[goal.from] ?? repo.tracking[goal.from]
      const into = repo.branches[goal.into]
      return from !== undefined && into !== undefined && isAncestor(repo.commits, from, into)
    }
    case "mergeCommit": {
      const id = repo.branches[goal.branch]
      return id !== undefined && (repo.commits[id]?.parents.length ?? 0) > 1
    }
    case "restored": {
      const saved = headTree(repo)[goal.path]
      return saved !== undefined && world.work[goal.path] === saved
    }
    case "uncommitted": {
      const saved = headTree(repo)[goal.path]
      return world.work[goal.path] !== undefined && world.work[goal.path] !== saved
    }
    case "lastCommitChanged": {
      const id = headId(repo)
      const commit = id === undefined ? undefined : repo.commits[id]
      if (commit === undefined) return false
      const parent = commit.parents[0]
      const before = parent === undefined ? {} : (repo.commits[parent]?.tree ?? {})
      const changed = changedNames(before, commit.tree)
      return changed.length === goal.paths.length && goal.paths.every((p) => changed.includes(p))
    }
    case "noConflict": {
      const id = headId(repo)
      const commit = id === undefined ? undefined : repo.commits[id]
      return (
        repo.merging === null &&
        commit !== undefined &&
        commit.parents.length > 1 &&
        [...Object.values(world.work), ...Object.values(commit.tree)].every((t) => !hasConflictMarks(t))
      )
    }
    case "serverHas": {
      const server = repo.remote === null ? undefined : world.servers[repo.remote.url]
      const tip = server?.branches[goal.branch]
      return tip !== undefined && server?.commits[tip]?.tree[goal.path] !== undefined
    }
    case "remote":
      return repo.remote !== null
    case "pushed": {
      const local = repo.branches[goal.branch]
      const server = repo.remote === null ? undefined : world.servers[repo.remote.url]
      return local !== undefined && server?.branches[goal.branch] === local
    }
    case "hasCommitBy": {
      const id = repo.branches[goal.branch]
      return id !== undefined && [...ancestors(repo.commits, id)].some((c) => repo.commits[c]?.author === goal.author)
    }
  }
}

export const checkGoal = (world: World, goal: GoalCheck): boolean => (world.repo === null ? false : checkRepo(world, world.repo, goal))

export const checkGoals = (world: World, goals: ReadonlyArray<Goal>): ReadonlyArray<GoalResult> =>
  goals.map((g) => ({ text: g.text, hint: g.hint, ok: checkGoal(world, g) }))

export const allMet = (results: ReadonlyArray<GoalResult>): boolean => results.length > 0 && results.every((r) => r.ok)
