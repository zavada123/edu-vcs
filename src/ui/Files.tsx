import { useEffect, useState } from "react"
import { fileNames, isFileName } from "../core/files.ts"
import { statusOf } from "../core/git-local.ts"
import type { Op } from "../core/ops.ts"
import type { World } from "../core/world.ts"

type Mark = "untracked" | "modified" | "staged" | "conflict" | "deleted" | "saved" | "none"

const MARKS: Readonly<Record<Mark, { readonly short: string; readonly title: string }>> = {
  untracked: { short: "U", title: "Новий: git ще не відстежує" },
  modified: { short: "M", title: "Змінено, але не на сцені" },
  staged: { short: "A", title: "На сцені: піде в наступний коміт" },
  conflict: { short: "!", title: "Конфлікт злиття" },
  deleted: { short: "D", title: "Видалено з папки" },
  saved: { short: "✓", title: "Збережено в коміті" },
  none: { short: "", title: "Репозиторію ще немає" }
}

const marksOf = (world: World): ReadonlyArray<readonly [string, Mark]> => {
  const repo = world.repo
  if (repo === null) return fileNames(world.work).map((n) => [n, "none"])
  const s = statusOf(world.work, repo)
  const deleted = s.unstaged.filter((c) => c.kind === "removed").map((c) => c.name)
  const markOf = (n: string): Mark => {
    if (s.conflicts.includes(n)) return "conflict"
    if (s.untracked.includes(n)) return "untracked"
    if (s.unstaged.some((c) => c.name === n)) return "modified"
    if (s.staged.some((c) => c.name === n)) return "staged"
    return "saved"
  }
  return [...fileNames(world.work).map((n): readonly [string, Mark] => [n, markOf(n)]), ...deleted.map((n): readonly [string, Mark] => [n, "deleted"])]
}

interface Props {
  readonly world: World
  readonly resets: number
  readonly onOp: (op: Op) => void
}

/** The project folder: files with their git state, and a small editor for one file. */
export const Files = ({ world, resets, onOp }: Props) => {
  const [open, setOpen] = useState<string | null>(null)
  const [draft, setDraft] = useState("")
  const [naming, setNaming] = useState<string | null>(null)
  const saved = open === null ? undefined : world.work[open]

  // A new start, or the file changed by a command (restore, switch, merge): the editor shows the new text.
  useEffect(() => {
    if (open !== null && saved === undefined) setOpen(null)
    else setDraft(saved ?? "")
  }, [saved, open])
  useEffect(() => {
    setOpen(null)
    setNaming(null)
  }, [resets])

  const create = () => {
    const name = (naming ?? "").trim()
    if (!isFileName(name)) return
    if (world.work[name] === undefined) onOp({ op: "write", path: name, content: "" })
    setNaming(null)
    setOpen(name)
  }
  const nameOk = naming === null || naming.trim() === "" || isFileName(naming.trim())

  return (
    <section className="eg-files" aria-labelledby="eg-files-title">
      <div className="eg-panel-head">
        <h3 id="eg-files-title">Файли</h3>
        <button type="button" className="eg-small" onClick={() => setNaming("")}>
          ＋ Файл
        </button>
      </div>
      {naming !== null && (
        <form
          className="eg-new-file"
          onSubmit={(e) => {
            e.preventDefault()
            create()
          }}
        >
          <input
            value={naming}
            onChange={(e) => setNaming(e.target.value)}
            placeholder="nazva.txt"
            aria-label="Назва нового файлу"
            aria-invalid={!nameOk}
            // The student asked for a new file: the cursor goes to its name.
            autoFocus
            onKeyDown={(e) => e.key === "Escape" && setNaming(null)}
          />
          <button type="submit" className="eg-small is-main">
            Створити
          </button>
          {!nameOk && <small className="eg-bad-name">Латинські літери, цифри, крапка, дефіс: novyna.txt</small>}
        </form>
      )}
      <ul className="eg-file-list">
        {marksOf(world).map(([name, mark]) => (
          <li key={name}>
            <button
              type="button"
              className={`eg-file ${open === name ? "is-open" : ""}`}
              disabled={mark === "deleted"}
              onClick={() => setOpen(open === name ? null : name)}
              aria-expanded={open === name}
            >
              <span aria-hidden="true">📄</span>
              <span className="eg-file-name">{name}</span>
              {mark !== "none" && (
                <span className={`eg-mark is-${mark}`} title={MARKS[mark].title}>
                  <span aria-hidden="true">{MARKS[mark].short}</span>
                  <span className="eg-visually-hidden">{MARKS[mark].title}</span>
                </span>
              )}
            </button>
          </li>
        ))}
        {fileNames(world.work).length === 0 && <li className="eg-empty">Папка порожня</li>}
      </ul>
      {open !== null && saved !== undefined && (
        <div className="eg-editor">
          <label className="eg-visually-hidden" htmlFor="eg-editor-text">
            Текст файлу {open}
          </label>
          <textarea
            id="eg-editor-text"
            value={draft}
            spellCheck={false}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault()
                onOp({ op: "write", path: open, content: draft })
              }
            }}
          />
          <div className="eg-editor-actions">
            <button type="button" className="eg-small is-main" disabled={draft === saved} onClick={() => onOp({ op: "write", path: open, content: draft })}>
              Зберегти
            </button>
            <button type="button" className="eg-small" onClick={() => setOpen(null)}>
              Закрити
            </button>
            {draft !== saved && <small>Є незбережений текст</small>}
          </div>
        </div>
      )}
      <details className="eg-legend">
        <summary>Що означають позначки?</summary>
        <ul>
          {(["untracked", "modified", "staged", "conflict", "saved"] as const).map((m) => (
            <li key={m}>
              <span className={`eg-mark is-${m}`} aria-hidden="true">
                {MARKS[m].short}
              </span>{" "}
              {MARKS[m].title}
            </li>
          ))}
        </ul>
      </details>
    </section>
  )
}
