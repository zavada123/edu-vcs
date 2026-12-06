import { checkGoals, type Goal, type GoalResult } from "../core/goals.ts"
import { applyOp, type Op, replay } from "../core/ops.ts"
import type { Line, World } from "../core/world.ts"

/** Most lines the terminal keeps: older lines scroll away. */
const MAX_LINES = 400

export interface UiState {
  readonly start: World
  readonly world: World
  readonly ops: ReadonlyArray<Op>
  readonly lines: ReadonlyArray<Line>
  readonly results: ReadonlyArray<GoalResult> | null
  /** Counts «Почати спочатку», so the editor drops its draft. */
  readonly resets: number
}

export type UiAction =
  | { readonly type: "op"; readonly op: Op }
  | { readonly type: "check"; readonly goals: ReadonlyArray<Goal> }
  | { readonly type: "reset" }
  | { readonly type: "clear" }

const WELCOME: ReadonlyArray<Line> = [{ kind: "tip", text: "Це навчальний термінал. Друкуй команди й натискай Enter. Список команд: help" }]

const keep = (lines: ReadonlyArray<Line>): ReadonlyArray<Line> => (lines.length > MAX_LINES ? lines.slice(-MAX_LINES) : lines)

export const initialUi = (start: World, ops: ReadonlyArray<Op>): UiState => {
  const done = replay(start, ops)
  return { start, world: done.world, ops, lines: keep([...WELCOME, ...done.out]), results: null, resets: 0 }
}

export const reducer = (state: UiState, action: UiAction): UiState => {
  switch (action.type) {
    case "op": {
      if (action.op.op === "cmd" && action.op.line.trim() === "clear") return { ...state, lines: [] }
      const step = applyOp(state.world, action.op)
      const echo: ReadonlyArray<Line> = action.op.op === "cmd" ? [{ kind: "cmd", text: action.op.line }] : []
      return { ...state, world: step.world, ops: [...state.ops, action.op], lines: keep([...state.lines, ...echo, ...step.out]), results: null }
    }
    case "check":
      return { ...state, results: checkGoals(state.world, action.goals) }
    case "reset":
      return { ...initialUi(state.start, []), resets: state.resets + 1 }
    case "clear":
      return { ...state, lines: [] }
  }
}
