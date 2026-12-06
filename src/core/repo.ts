import { CONFLICT_END, CONFLICT_MIDDLE, CONFLICT_START, type FileMap } from "./files.ts"

/** One saved snapshot of the project. The id is a short made-up hash: the same steps always give the same ids. */
export interface Commit {
  readonly id: string
  readonly parents: ReadonlyArray<string>
  readonly message: string
  readonly author: string
  readonly tree: FileMap
  /** Order of creation in the whole world: the graph puts commits from left to right by it. */
  readonly seq: number
}

export type Commits = Readonly<Record<string, Commit>>

/** A merge that stopped on a conflict: `git add` the fixed files, then `git commit`. */
export interface Merging {
  readonly branch: string
  readonly theirs: string
  /** Files that still have a conflict. `git add` removes a fixed file from the list. */
  readonly conflicts: ReadonlyArray<string>
}

export interface Remote {
  readonly name: string
  readonly url: string
}

/** The local repository (the `.git` folder). */
export interface Repo {
  readonly commits: Commits
  /** Branch → id of its last commit. A new repository has no branches until the first commit. */
  readonly branches: Readonly<Record<string, string>>
  /** The current branch. There is no "detached HEAD" in the trainer. */
  readonly head: string
  /** The staging area: the snapshot the next commit saves. */
  readonly index: FileMap
  readonly merging: Merging | null
  readonly remote: Remote | null
  /** Branch on the server → the commit as the last fetch or push saw it (`origin/main`). */
  readonly tracking: Readonly<Record<string, string>>
  /** Branches that know their branch on the server (`push -u`, `clone`): `git push` and `git pull` work without names. */
  readonly upstream: ReadonlyArray<string>
}

/** A repository on the made-up server (like GitHub). */
export interface ServerRepo {
  readonly url: string
  readonly commits: Commits
  readonly branches: Readonly<Record<string, string>>
}

export const DEFAULT_BRANCH = "main"
export const REMOTE_NAME = "origin"

export const emptyRepo: Repo = {
  commits: {},
  branches: {},
  head: DEFAULT_BRANCH,
  index: {},
  merging: null,
  remote: null,
  tracking: {},
  upstream: []
}

/** FNV-1a: a short, stable hex id for a commit. */
export const shortHash = (text: string): string => {
  let h = 0x811c9dc5
  for (const ch of text) {
    h ^= ch.codePointAt(0) ?? 0
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, "0").slice(0, 7)
}

export const makeCommit = (seq: number, parents: ReadonlyArray<string>, message: string, author: string, tree: FileMap): Commit => ({
  id: shortHash(`${seq}|${parents.join(",")}|${author}|${message}`),
  parents,
  message,
  author,
  tree,
  seq
})

export const headId = (repo: Repo): string | undefined => repo.branches[repo.head]

export const headTree = (repo: Repo): FileMap => {
  const id = headId(repo)
  return id === undefined ? {} : (repo.commits[id]?.tree ?? {})
}

/** The commit and every commit before it. */
export const ancestors = (commits: Commits, id: string): ReadonlySet<string> => {
  const seen = new Set<string>()
  const todo = [id]
  while (todo.length > 0) {
    const next = todo.pop()
    if (next === undefined || seen.has(next)) continue
    const commit = commits[next]
    if (commit === undefined) continue
    seen.add(next)
    todo.push(...commit.parents)
  }
  return seen
}

/** True when `a` is `b` or comes before it. */
export const isAncestor = (commits: Commits, a: string, b: string): boolean => ancestors(commits, b).has(a)

/** The newest commit that both histories share. */
export const mergeBase = (commits: Commits, a: string, b: string): string | undefined => {
  const ofB = ancestors(commits, b)
  return [...ancestors(commits, a)]
    .filter((id) => ofB.has(id))
    .sort((x, y) => (commits[y]?.seq ?? 0) - (commits[x]?.seq ?? 0))[0]
}

/** Commits of a history, newest first. */
export const historyOf = (commits: Commits, tips: ReadonlyArray<string>): ReadonlyArray<Commit> => {
  const ids = new Set(tips.flatMap((t) => [...ancestors(commits, t)]))
  return [...ids].flatMap((id) => commits[id] ?? []).sort((a, b) => b.seq - a.seq)
}

/** Commits of `from` and all before it, added to `into`. */
export const copyHistory = (into: Commits, from: Commits, tip: string): Commits => {
  const added = [...ancestors(from, tip)].flatMap((id) => from[id] ?? [])
  return { ...into, ...Object.fromEntries(added.map((c) => [c.id, c])) }
}

export interface Merged {
  readonly tree: FileMap
  readonly conflicts: ReadonlyArray<string>
}

const conflictText = (ours: string, theirs: string, branch: string): string =>
  [`${CONFLICT_START} HEAD`, ours, CONFLICT_MIDDLE, theirs, `${CONFLICT_END} ${branch}`].join("\n")

/**
 * Three-way merge of whole files: a file changed on one side takes that change; a file changed on both sides in
 * different ways is a conflict with both texts between the marks. Real git merges by lines; for the trainer a whole
 * file is enough and easy to read.
 */
export const mergeTrees = (base: FileMap, ours: FileMap, theirs: FileMap, branch: string): Merged => {
  const names = [...new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)])].sort((a, b) => a.localeCompare(b))
  const entries: Array<readonly [string, string]> = []
  const conflicts: Array<string> = []
  for (const name of names) {
    const b = base[name]
    const o = ours[name]
    const t = theirs[name]
    if (o === t || t === b) {
      if (o !== undefined) entries.push([name, o])
    } else if (o === b) {
      if (t !== undefined) entries.push([name, t])
    } else {
      conflicts.push(name)
      entries.push([name, conflictText(o ?? "", t ?? "", branch)])
    }
  }
  return { tree: Object.fromEntries(entries), conflicts }
}
