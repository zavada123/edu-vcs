import type { FileMap } from "./files.ts"
import type { Repo, ServerRepo } from "./repo.ts"

/** Everything the trainer simulates: the project folder, its repository and the made-up server. */
export interface World {
  /** Files in the project folder (the working tree). */
  readonly work: FileMap
  /** `null` until `git init` or `git clone`. */
  readonly repo: Repo | null
  /** Repositories on the made-up server, by address. */
  readonly servers: Readonly<Record<string, ServerRepo>>
  /** Counter for commit order and ids. */
  readonly seq: number
  /** Author of the student's commits (`git config user.name`). */
  readonly author: string
  /** Commands the student ran, for the goals («ти подивився історію»). */
  readonly history: ReadonlyArray<string>
}

export const DEFAULT_AUTHOR = "Учень"
export const FOLDER = "proekt"

export const emptyWorld: World = { work: {}, repo: null, servers: {}, seq: 0, author: DEFAULT_AUTHOR, history: [] }

/** Kinds of terminal lines: plain output, error, diff lines, a tip from the trainer, success. */
export type LineKind = "out" | "err" | "add" | "del" | "tip" | "ok" | "cmd"

export interface Line {
  readonly kind: LineKind
  readonly text: string
}

export interface Step {
  readonly world: World
  readonly out: ReadonlyArray<Line>
}

export const line = (kind: LineKind, text: string): Line => ({ kind, text })
export const outLines = (...texts: ReadonlyArray<string>): ReadonlyArray<Line> => texts.map((t) => line("out", t))

/** The world did not change; the terminal shows lines. */
export const say = (world: World, ...lines: ReadonlyArray<Line>): Step => ({ world, out: lines })
export const fail = (world: World, text: string, tip?: string): Step => ({
  world,
  out: tip === undefined ? [line("err", text)] : [line("err", text), line("tip", tip)]
})

export const withRepo = (world: World, repo: Repo): World => ({ ...world, repo })
