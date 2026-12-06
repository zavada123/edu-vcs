import { type KeyboardEvent, useEffect, useRef, useState } from "react"
import { MAX_COMMAND_LENGTH } from "../core/commands.ts"
import { FOLDER, type Line } from "../core/world.ts"

interface Props {
  readonly lines: ReadonlyArray<Line>
  /** Commands typed earlier: ↑ and ↓ bring them back. */
  readonly typed: ReadonlyArray<string>
  readonly branch: string | null
  readonly onRun: (command: string) => void
}

const prompt = (branch: string | null): string => `~/${FOLDER}${branch === null ? "" : ` (${branch})`} $`

/** A terminal: the transcript and one input line. */
export const Terminal = ({ lines, typed, branch, onRun }: Props) => {
  const [input, setInput] = useState("")
  // Position in `typed` while the student walks the history with ↑ / ↓; `typed.length` is the new line.
  const [back, setBack] = useState(typed.length)
  const screen = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setBack(typed.length)
  }, [typed.length])

  useEffect(() => {
    const el = screen.current
    if (el !== null) el.scrollTop = el.scrollHeight
  }, [lines])

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      onRun(input)
      setInput("")
    } else if (e.key === "ArrowUp" && back > 0) {
      e.preventDefault()
      setBack(back - 1)
      setInput(typed[back - 1] ?? "")
    } else if (e.key === "ArrowDown") {
      e.preventDefault()
      const at = Math.min(typed.length, back + 1)
      setBack(at)
      setInput(typed[at] ?? "")
    }
  }

  return (
    // A click anywhere on the terminal puts the cursor in its input line, as in a real terminal.
    <div className="eg-term" onClick={() => window.getSelection()?.toString() === "" && field.current?.focus()}>
      <div className="eg-term-screen" ref={screen} role="log" aria-live="polite" aria-label="Вивід термінала">
        {lines.map((l, i) =>
          l.kind === "cmd" ? (
            <div key={i} className="eg-line is-cmd">
              <span className="eg-prompt">$</span> {l.text}
            </div>
          ) : (
            <div key={i} className={`eg-line is-${l.kind}`}>
              {l.text === "" ? " " : l.text}
            </div>
          )
        )}
      </div>
      <label className="eg-term-input">
        <span className="eg-prompt">{prompt(branch)}</span>
        <input
          ref={field}
          value={input}
          maxLength={MAX_COMMAND_LENGTH}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label="Команда"
          placeholder="наприклад: git status"
        />
      </label>
    </div>
  )
}
