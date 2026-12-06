import { HELP } from "../core/commands.ts"
import { allMet } from "../core/goals.ts"
import type { Scenario } from "../scenarios/types.ts"
import { RichText } from "./RichText.tsx"
import type { UiAction, UiState } from "./store.ts"

/** The exercise the page opens after this one. */
export interface NextExercise {
  readonly title: string
  readonly go: () => void
}

interface Props {
  readonly scenario: Scenario
  readonly state: UiState
  readonly open: boolean
  readonly onToggle: () => void
  readonly dispatch: (action: UiAction) => void
  readonly selfCheck: boolean
  readonly next: NextExercise | undefined
  readonly onNext: () => void
}

/** The task card: what to do, «Перевірити», the result of each condition and the command cheat sheet. */
export const TaskPanel = ({ scenario, state, open, onToggle, dispatch, selfCheck, next, onNext }: Props) => {
  const results = state.results
  const solved = results !== null && allMet(results)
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
      <div className="eg-task-actions">
        {selfCheck && (
          <button type="button" className="eg-check" onClick={() => dispatch({ type: "check", goals: scenario.goals })}>
            Перевірити
          </button>
        )}
        <button type="button" className="eg-reset" onClick={() => dispatch({ type: "reset" })}>
          Почати спочатку
        </button>
      </div>
      {results !== null && (
        <div className={`eg-results ${solved ? "is-solved" : ""}`} role="status">
          <p className="eg-results-head">{solved ? "🎉 Молодець! Усе виконано." : `Виконано ${results.filter((r) => r.ok).length} з ${results.length}`}</p>
          <ul>
            {results.map((r) => (
              <li key={r.text} className={r.ok ? "is-ok" : "is-bad"}>
                <span aria-hidden="true">{r.ok ? "✅" : "❌"}</span> <RichText text={r.text} />
                {!r.ok && (
                  <small>
                    <RichText text={r.hint} />
                  </small>
                )}
              </li>
            ))}
          </ul>
          {solved && next !== undefined && (
            <button type="button" className="eg-next" onClick={onNext}>
              <span>Наступне завдання →</span>
              <small>{next.title}</small>
            </button>
          )}
        </div>
      )}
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
