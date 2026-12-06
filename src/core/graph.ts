import { historyOf, type Commits } from "./repo.ts"

/** A label on a commit in the picture: a local branch, the current branch (HEAD) or a server branch. */
export interface GraphLabel {
  readonly text: string
  readonly kind: "branch" | "head" | "remote"
}

export interface GraphNode {
  readonly id: string
  readonly message: string
  readonly author: string
  /** Column from the left, by the order of creation. */
  readonly col: number
  /** Row: one row for each branch that has commits of its own. */
  readonly row: number
  readonly merge: boolean
  readonly labels: ReadonlyArray<GraphLabel>
}

export interface GraphEdge {
  readonly from: string
  readonly to: string
}

export interface Graph {
  readonly nodes: ReadonlyArray<GraphNode>
  readonly edges: ReadonlyArray<GraphEdge>
  readonly rows: number
  /** Branch name of each row, for the row titles. */
  readonly rowNames: ReadonlyArray<string>
}

export interface GraphRefs {
  readonly commits: Commits
  readonly branches: Readonly<Record<string, string>>
  /** The current branch; `undefined` for a server repository. */
  readonly head: string | undefined
  /** Server branches as the local repository saw them, with the prefix, e.g. `origin/main`. */
  readonly remote: Readonly<Record<string, string>>
}

/** Branch order for rows: the main branch first, then the others by their first own commit. */
const branchOrder = (refs: GraphRefs): ReadonlyArray<readonly [string, string]> => {
  const local = Object.entries(refs.branches)
  const remote = Object.entries(refs.remote)
  const seq = (id: string) => refs.commits[id]?.seq ?? 0
  return [...local.sort(([a, x], [b, y]) => (a === "main" ? -1 : b === "main" ? 1 : seq(x) - seq(y))), ...remote]
}

/** Lays out the commits: columns by time, a row for each branch along its first parents. */
export const layoutGraph = (refs: GraphRefs): Graph => {
  const list = [...historyOf(refs.commits, [...Object.values(refs.branches), ...Object.values(refs.remote)])].reverse()
  const col = new Map(list.map((c, i) => [c.id, i]))
  const row = new Map<string, number>()
  const rowNames: Array<string> = []
  const claim = (name: string, tip: string) => {
    let id: string | undefined = tip
    let claimed = false
    while (id !== undefined && !row.has(id)) {
      row.set(id, rowNames.length)
      claimed = true
      id = refs.commits[id]?.parents[0]
    }
    if (claimed) rowNames.push(name)
  }
  for (const [name, tip] of branchOrder(refs)) claim(name, tip)
  // Commits that only a merge reaches (a branch merged and gone, a classmate's commit under a merge): a row of their own.
  for (const c of [...list].reverse()) if (!row.has(c.id)) claim("", c.id)
  const labels = (id: string): ReadonlyArray<GraphLabel> => [
    ...Object.entries(refs.branches)
      .filter(([, at]) => at === id)
      .map(([b]): GraphLabel => ({ text: b, kind: b === refs.head ? "head" : "branch" })),
    ...Object.entries(refs.remote)
      .filter(([, at]) => at === id)
      .map(([b]): GraphLabel => ({ text: b, kind: "remote" }))
  ]
  return {
    nodes: list.map((c) => ({
      id: c.id,
      message: c.message,
      author: c.author,
      col: col.get(c.id) ?? 0,
      row: row.get(c.id) ?? 0,
      merge: c.parents.length > 1,
      labels: labels(c.id)
    })),
    edges: list.flatMap((c) => c.parents.filter((p) => col.has(p)).map((p) => ({ from: p, to: c.id }))),
    rows: Math.max(1, rowNames.length),
    rowNames
  }
}
