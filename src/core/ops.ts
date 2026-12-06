import { removeFile, runCommand, saveFile } from "./commands.ts"
import { withFile, type FileMap } from "./files.ts"
import { DEFAULT_BRANCH, makeCommit, type ServerRepo } from "./repo.ts"
import { emptyWorld, type Line, type Step, type World } from "./world.ts"

/** A step of the student: a command in the terminal, or a file saved or removed in the editor. */
export type Op =
  | { readonly op: "cmd"; readonly line: string }
  | { readonly op: "write"; readonly path: string; readonly content: string }
  | { readonly op: "remove"; readonly path: string }

/**
 * A step that builds the start of a scenario. Besides the student's steps: an empty repository on the made-up
 * server, and a commit that a classmate sends to the server (the student meets it with `git pull`).
 */
export type SetupOp =
  | Op
  | { readonly op: "server"; readonly url: string }
  | {
      readonly op: "classmate"
      readonly url: string
      readonly author: string
      readonly files: FileMap
      readonly message: string
    }

export const applyOp = (world: World, op: Op): Step => {
  switch (op.op) {
    case "cmd":
      return runCommand(world, op.line)
    case "write":
      return saveFile(world, op.path, op.content)
    case "remove":
      return removeFile(world, op.path)
  }
}

const classmateCommit = (world: World, server: ServerRepo, author: string, files: FileMap, message: string): World => {
  const tip = server.branches[DEFAULT_BRANCH]
  const before = tip === undefined ? {} : (server.commits[tip]?.tree ?? {})
  const tree = Object.entries(files).reduce((t, [name, text]) => withFile(t, name, text), before)
  const commit = makeCommit(world.seq + 1, tip === undefined ? [] : [tip], message, author, tree)
  const next: ServerRepo = { ...server, commits: { ...server.commits, [commit.id]: commit }, branches: { ...server.branches, [DEFAULT_BRANCH]: commit.id } }
  return { ...world, seq: world.seq + 1, servers: { ...world.servers, [server.url]: next } }
}

const applySetup = (world: World, op: SetupOp): World => {
  switch (op.op) {
    case "server":
      return { ...world, servers: { ...world.servers, [op.url]: { url: op.url, commits: {}, branches: {} } } }
    case "classmate": {
      const server = world.servers[op.url]
      return server === undefined ? world : classmateCommit(world, server, op.author, op.files, op.message)
    }
    default:
      return applyOp(world, op).world
  }
}

/** The start of a scenario: its setup steps from an empty world. The student's command history starts empty. */
export const buildWorld = (setup: ReadonlyArray<SetupOp>): World => ({ ...setup.reduce(applySetup, emptyWorld), history: [] })

export interface Replayed {
  readonly world: World
  readonly out: ReadonlyArray<Line>
}

/** Runs the student's steps; the terminal shows each command and its output. */
export const replay = (start: World, ops: ReadonlyArray<Op>): Replayed =>
  ops.reduce<Replayed>(
    (acc, op) => {
      const step = applyOp(acc.world, op)
      const echo: ReadonlyArray<Line> = op.op === "cmd" ? [{ kind: "cmd", text: op.line }] : []
      return { world: step.world, out: [...acc.out, ...echo, ...step.out] }
    },
    { world: start, out: [] }
  )

export const MAX_OPS = 500

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === "object" && value !== null

const opOf = (value: unknown): Op | undefined => {
  if (!isRecord(value)) return undefined
  const { op, line, path, content } = value
  if (op === "cmd" && typeof line === "string") return { op, line }
  if (op === "write" && typeof path === "string" && typeof content === "string") return { op, path, content }
  if (op === "remove" && typeof path === "string") return { op, path }
  return undefined
}

/** Reads a saved log of steps; anything that is not a list of steps gives `undefined`. */
export const parseOps = (value: unknown): ReadonlyArray<Op> | undefined => {
  if (!Array.isArray(value) || value.length > MAX_OPS) return undefined
  const ops = value.map(opOf)
  return ops.every((o): o is Op => o !== undefined) ? ops : undefined
}
