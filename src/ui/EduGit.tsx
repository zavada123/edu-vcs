import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react"
import { allMet, checkGoals } from "../core/goals.ts"
import type { GraphRefs } from "../core/graph.ts"
import { buildWorld, type Op } from "../core/ops.ts"
import { REMOTE_NAME, type ServerRepo } from "../core/repo.ts"
import type { World } from "../core/world.ts"
import type { Scenario } from "../scenarios/types.ts"
import { Files } from "./Files.tsx"
import { useFullScreen } from "./fullscreen.ts"
import { GraphView } from "./GraphView.tsx"
import { initialUi, reducer } from "./store.ts"
import { type NextExercise, TaskPanel } from "./TaskPanel.tsx"
import { Terminal } from "./Terminal.tsx"
import "./git.css"
import "./rich-text.css"

interface Props {
  /** To show another scenario, give the component a new `key`, for example the scenario id. */
  readonly scenario: Scenario
  /** Called with `true` as soon as every goal of the task is met (the checklist ticks them while the student works). */
  readonly onCheck?: (solved: boolean) => void
  /** Called with the log of all steps each time it changes. */
  readonly onChange?: (ops: ReadonlyArray<Op>) => void
  /** A log saved earlier: the trainer starts with these steps made. */
  readonly initialOps?: ReadonlyArray<Op>
  /** `false`: the page checks the answer itself, so the card shows the goals without ticks. */
  readonly selfCheck?: boolean
  /** The exercise after this one: after a passed check the task card shows «Наступне завдання». */
  readonly next?: NextExercise
  /** Each new positive value opens the trainer in full screen, on mount too; `0` leaves it as the student set it. */
  readonly openFullScreen?: number
}

const localRefs = (world: World): GraphRefs | null =>
  world.repo === null
    ? null
    : {
        commits: world.repo.commits,
        branches: world.repo.branches,
        head: world.repo.head,
        remote: Object.fromEntries(Object.entries(world.repo.tracking).map(([b, id]) => [`${REMOTE_NAME}/${b}`, id]))
      }

/** The server the student works with: the one of `origin`, or before `clone` the only one there is. */
const serverOf = (world: World): ServerRepo | undefined =>
  world.repo?.remote != null ? world.servers[world.repo.remote.url] : Object.values(world.servers)[0]

const serverRefs = (server: ServerRepo): GraphRefs => ({ commits: server.commits, branches: server.branches, head: undefined, remote: {} })

/** The whole trainer for one scenario: files, commit graphs, a terminal and the task card. */
export const EduGit = ({ scenario, onCheck, onChange, initialOps = [], selfCheck = true, next, openFullScreen = 0 }: Props) => {
  const start = useMemo(() => buildWorld(scenario.setup), [scenario])
  const [state, dispatch] = useReducer(reducer, null, () => initialUi(start, initialOps))
  const [taskOpen, setTaskOpen] = useState(true)
  const { full, toggle: toggleFull, handOver } = useFullScreen(openFullScreen)
  const { world } = state

  // A ref, so a new callback on every render of the page does not report the same log again.
  const changed = useRef(onChange)
  useEffect(() => {
    changed.current = onChange
  })
  useEffect(() => {
    changed.current?.(state.ops)
  }, [state.ops])

  // The checklist is live: the trainer reports the exercise solved as soon as every goal is met.
  const results = useMemo(() => checkGoals(world, scenario.goals), [world, scenario])
  const solved = selfCheck && allMet(results)
  const reported = useRef(onCheck)
  useEffect(() => {
    reported.current = onCheck
  })
  useEffect(() => {
    if (solved) reported.current?.(true)
  }, [solved])

  const onOp = useCallback((op: Op) => dispatch({ type: "op", op }), [])
  const onRun = useCallback((line: string) => dispatch({ type: "op", op: { op: "cmd", line } }), [])
  const typed = useMemo(() => state.ops.flatMap((o) => (o.op === "cmd" ? [o.line] : [])), [state.ops])
  const server = serverOf(world)

  return (
    <div className={`eg-root ${full ? "is-full" : ""} ${taskOpen ? "has-task" : ""}`}>
      <TaskPanel
        scenario={scenario}
        results={results}
        open={taskOpen}
        onToggle={() => setTaskOpen(false)}
        dispatch={dispatch}
        selfCheck={selfCheck}
        next={next}
        onNext={() => {
          handOver()
          next?.go()
        }}
      />
      <div className="eg-window">
        <div className="eg-bar">
          <strong className="eg-title">
            <span aria-hidden="true">🌿</span> Git-лабораторія
          </strong>
          {world.repo !== null && (
            <span className="eg-branch" title="Поточна гілка">
              гілка: <b>{world.repo.head}</b>
            </span>
          )}
          <span className="eg-bar-gap" />
          {!taskOpen && (
            <button type="button" className="eg-small" onClick={() => setTaskOpen(true)}>
              📋 Завдання
            </button>
          )}
          <button type="button" className="eg-small" onClick={toggleFull} aria-pressed={full}>
            {full ? "Згорнути" : "На весь екран"}
          </button>
        </div>
        <div className="eg-body">
          <Files world={world} resets={state.resets} onOp={onOp} />
          <div className="eg-main">
            <div className="eg-graphs">
              <GraphView title="Мій репозиторій" refs={localRefs(world)} empty={world.repo === null ? "Репозиторію ще немає: git init або git clone" : "Комітів ще немає"} />
              {server !== undefined && <GraphView title={`Сервер: ${server.url.replace(/^https:\/\//, "")}`} refs={serverRefs(server)} empty="На сервері ще порожньо" />}
            </div>
            <Terminal lines={state.lines} typed={typed} branch={world.repo?.head ?? null} onRun={onRun} />
          </div>
        </div>
      </div>
    </div>
  )
}
