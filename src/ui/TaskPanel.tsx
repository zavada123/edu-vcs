import { HELP } from "../core/commands.ts"
import { allMet, type GoalResult } from "../core/goals.ts"
import type { Scenario } from "../scenarios/types.ts"
import { RichText } from "./RichText.tsx"
import type { UiAction } from "./store.ts"

/** The exercise the page opens after this one. */
export interface NextExercise {
  readonly title: string
  readonly go: () => void
}

interface Props {
  readonly scenario: Scenario
  /** The goals as they are now: the checklist ticks a goal as soon as the student meets it. */
  readonly results: ReadonlyArray<GoalResult>
  /** `false`: the page checks the answer itself, so the card shows the goals without ticks and hints. */
  readonly selfCheck: boolean
  readonly open: boolean
  readonly onToggle: () => void
  readonly dispatch: (action: UiAction) => void
  readonly next: NextExercise | undefined
  readonly onNext: () => void
}

/** The task card: what to do, a live checklist of the goals with a hint for the next one, and the cheat sheet. */
export const TaskPanel = ({ scenario, results, selfCheck, open, onToggle, dispatch, next, onNext }: Props) => {
  const solved = selfCheck && allMet(results)
  const done = results.filter((r) => r.ok).length
  const firstOpen = results.findIndex((r) => !r.ok)
  return (
    <div className={`eg-task ${open ? "is-open" : ""}`}>
      <div className="eg-task-head">
        <h2>{scenario.title}</h2>
        <button type="button" className="eg-task-hide" aria-label="Сховати завдання" onClick={onToggle}>
          ✕
        </button>
      </div>
      <ol className="eg-task-steps">
        {scenario.task.map((step) => (
          <li key={step}>
            <RichText text={step} />
          </li>
        ))}
      </ol>
      <div className={`eg-goals ${solved ? "is-solved" : ""}`}>
        <p className="eg-goals-head" role="status">
          {solved ? "🎉 Молодець! Усе виконано." : selfCheck ? `Виконано ${done} з ${results.length}` : "Що треба зробити"}
        </p>
        <ul>
          {results.map((r, i) => {
            const ok = selfCheck && r.ok
            return (
              <li key={r.text} className={ok ? "is-ok" : ""}>
                <span className="eg-box" aria-hidden="true">
                  {ok ? "✓" : ""}
                </span>
                <span className="eg-goal-text">
                  <RichText text={r.text} />
                  <span className="eg-visually-hidden">{ok ? " — виконано" : " — ще не виконано"}</span>
                  {selfCheck && i === firstOpen && (
                    <small>
                      💡 <RichText text={r.hint} />
                    </small>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
        {solved && next !== undefined && (
          <button type="button" className="eg-next" onClick={onNext}>
            <span>Наступне завдання →</span>
            <small>{next.title}</small>
          </button>
        )}
      </div>
      <div className="eg-task-actions">
        <button type="button" className="eg-reset" onClick={() => dispatch({ type: "reset" })}>
          Почати спочатку
        </button>
      </div>
      <details className="eg-cheat">
        <summary>Шпаргалка команд</summary>
        <dl>
          {HELP.map(([command, what]) => (
            <div key={command}>
              <dt>
                <code>{command}</code>
              </dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  )
}
