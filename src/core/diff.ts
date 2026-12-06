/** One line of a diff: the same in both texts, removed, or added. */
export interface DiffLine {
  readonly kind: "same" | "del" | "add"
  readonly text: string
}

const lines = (text: string | undefined): ReadonlyArray<string> => (text === undefined || text === "" ? [] : text.split("\n"))

/** Line diff by the longest common subsequence. Files in the trainer are short, so the simple table is enough. */
export const diffLines = (before: string | undefined, after: string | undefined): ReadonlyArray<DiffLine> => {
  const a = lines(before)
  const b = lines(after)
  const table: Array<Array<number>> = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    const row = table[i]
    const below = table[i + 1]
    if (row === undefined || below === undefined) continue
    for (let j = b.length - 1; j >= 0; j--) row[j] = a[i] === b[j] ? (below[j + 1] ?? 0) + 1 : Math.max(below[j] ?? 0, row[j + 1] ?? 0)
  }
  const out: Array<DiffLine> = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    const x = a[i]
    const y = b[j]
    if (x !== undefined && y !== undefined && x === y) {
      out.push({ kind: "same", text: x })
      i++
      j++
    } else if (x !== undefined && (y === undefined || (table[i + 1]?.[j] ?? 0) >= (table[i]?.[j + 1] ?? 0))) {
      out.push({ kind: "del", text: x })
      i++
    } else if (y !== undefined) {
      out.push({ kind: "add", text: y })
      j++
    }
  }
  return out
}
