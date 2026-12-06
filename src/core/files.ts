/** Files of the project folder: name → text. The trainer has one flat folder, without subfolders. */
export type FileMap = Readonly<Record<string, string>>

/** A file name the trainer accepts: Latin letters, digits, dot, dash and underscore; not `.git`. */
const FILE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,39}$|^\.gitignore$/

export const isFileName = (name: string): boolean => FILE_NAME.test(name) && name !== ".git"

export const MAX_FILE_LENGTH = 4_000
export const MAX_FILES = 30

export const withFile = (files: FileMap, path: string, content: string): FileMap => ({ ...files, [path]: content })

export const withoutFile = (files: FileMap, path: string): FileMap => {
  const { [path]: _gone, ...rest } = files
  return rest
}

export const fileNames = (files: FileMap): ReadonlyArray<string> => Object.keys(files).sort((a, b) => a.localeCompare(b))

export const sameFiles = (a: FileMap, b: FileMap): boolean => {
  const names = fileNames(a)
  return names.length === fileNames(b).length && names.every((n) => b[n] === a[n])
}

/** Names that differ between two snapshots: added, changed or removed. */
export const changedNames = (from: FileMap, to: FileMap): ReadonlyArray<string> =>
  [...new Set([...Object.keys(from), ...Object.keys(to)])].filter((n) => from[n] !== to[n]).sort((a, b) => a.localeCompare(b))

export const CONFLICT_START = "<<<<<<<"
export const CONFLICT_MIDDLE = "======="
export const CONFLICT_END = ">>>>>>>"

export const hasConflictMarks = (text: string): boolean =>
  text.split("\n").some((line) => line.startsWith(CONFLICT_START) || line.startsWith(CONFLICT_END) || line === CONFLICT_MIDDLE)
