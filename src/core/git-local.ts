import { diffLines } from "./diff.ts"
import { changedNames, fileNames, hasConflictMarks, sameFiles, withFile, withoutFile, type FileMap } from "./files.ts"
import { emptyRepo, headId, headTree, historyOf, makeCommit, type Repo } from "./repo.ts"
import { fail, FOLDER, line, type Line, outLines, say, type Step, withRepo, type World } from "./world.ts"

export type ChangeKind = "new" | "changed" | "removed"

export interface Change {
  readonly name: string
  readonly kind: ChangeKind
}

/** What `git status` reports. */
export interface Status {
  /** Changes in the staging area: the next commit saves them. */
  readonly staged: ReadonlyArray<Change>
  /** Changes of tracked files that are not in the staging area. */
  readonly unstaged: ReadonlyArray<Change>
  readonly untracked: ReadonlyArray<string>
  readonly conflicts: ReadonlyArray<string>
}

const changes = (from: FileMap, to: FileMap): ReadonlyArray<Change> =>
  changedNames(from, to).map((name) => ({ name, kind: from[name] === undefined ? "new" : to[name] === undefined ? "removed" : "changed" }))

export const statusOf = (work: FileMap, repo: Repo): Status => {
  const conflicts = repo.merging?.conflicts ?? []
  const tracked = changes(repo.index, work).filter((c) => c.kind !== "new" && !conflicts.includes(c.name))
  return {
    staged: changes(headTree(repo), repo.index).filter((c) => !conflicts.includes(c.name)),
    unstaged: tracked,
    untracked: fileNames(work).filter((n) => repo.index[n] === undefined),
    conflicts
  }
}

export const isClean = (s: Status): boolean => s.staged.length + s.unstaged.length + s.untracked.length + s.conflicts.length === 0

const KIND_WORD: Record<ChangeKind, string> = { new: "новий файл:", changed: "змінено:   ", removed: "видалено:  " }

export const needRepo = (world: World): Step =>
  fail(world, "fatal: тут немає репозиторію git (папки .git).", "Спершу створи репозиторій: git init")

export const gitInit = (world: World): Step => {
  if (world.repo !== null) return say(world, line("out", `Репозиторій у ~/${FOLDER}/.git/ уже є: git init нічого не змінив.`))
  return {
    world: withRepo(world, emptyRepo),
    out: [line("ok", `Створено порожній репозиторій git у ~/${FOLDER}/.git/`), line("tip", "Тепер git стежить за цією папкою. Подивись стан: git status")]
  }
}

export const gitStatus = (world: World, repo: Repo): Step => {
  const s = statusOf(world.work, repo)
  const out: Array<Line> = [line("out", `На гілці ${repo.head}`)]
  if (headId(repo) === undefined) out.push(line("out", ""), line("out", "Ще немає комітів"))
  if (repo.merging !== null) out.push(line("err", `Триває злиття гілки ${repo.merging.branch}. Виправ конфлікти, тоді git add і git commit.`))
  const section = (title: string, tip: string, items: ReadonlyArray<string>, kind: "add" | "del") => {
    if (items.length === 0) return
    out.push(line("out", ""), line("out", title), line("tip", `  (${tip})`), ...items.map((i) => line(kind, `\t${i}`)))
  }
  section("Зміни, готові до коміту:", "git restore --staged <файл>, щоб прибрати зі сцени", s.staged.map((c) => `${KIND_WORD[c.kind]} ${c.name}`), "add")
  section("Конфлікти злиття:", "виправ файл, тоді git add <файл>", s.conflicts.map((n) => `змінено в обох: ${n}`), "del")
  section("Зміни, не додані до коміту:", "git add <файл>, щоб додати; git restore <файл>, щоб скасувати", s.unstaged.map((c) => `${KIND_WORD[c.kind]} ${c.name}`), "del")
  section("Невідстежувані файли:", "git add <файл>, щоб git почав їх відстежувати", s.untracked, "del")
  if (isClean(s)) out.push(line("out", ""), line("out", "Нічого комітити, робоча папка чиста"))
  else if (s.staged.length === 0 && s.conflicts.length === 0) out.push(line("out", ""), line("out", "Нічого не додано до коміту (використай git add)"))
  return say(world, ...out)
}

const addOne = (world: World, repo: Repo, name: string): Repo | string => {
  const text = world.work[name]
  if (text === undefined && repo.index[name] === undefined) return `fatal: файл «${name}» не знайдено`
  const conflicts = repo.merging?.conflicts ?? []
  if (conflicts.includes(name) && text !== undefined && hasConflictMarks(text))
    return `У файлі «${name}» ще є позначки конфлікту (<<<<<<<, =======, >>>>>>>). Відкрий файл, залиш потрібний текст і прибери позначки.`
  const index = text === undefined ? withoutFile(repo.index, name) : withFile(repo.index, name, text)
  const merging = repo.merging === null ? null : { ...repo.merging, conflicts: conflicts.filter((c) => c !== name) }
  return { ...repo, index, merging }
}

export const gitAdd = (world: World, repo: Repo, args: ReadonlyArray<string>): Step => {
  if (args.length === 0) return fail(world, "Нічого не вказано, нічого не додано.", "Напиши, що додати: git add <файл> або git add . (усі файли)")
  const all = args.some((a) => a === "." || a === "-A" || a === "--all" || a === "*")
  const names = all ? [...new Set([...Object.keys(world.work), ...Object.keys(repo.index)])].sort((a, b) => a.localeCompare(b)) : args
  let next = repo
  for (const name of names) {
    const added = addOne(world, next, name)
    if (typeof added === "string") return fail(world, added)
    next = added
  }
  const staged = statusOf(world.work, next).staged.length
  return { world: withRepo(world, next), out: staged > 0 ? [line("tip", `На сцені (готово до коміту): ${staged}. Збережи: git commit -m "що змінилося"`)] : [] }
}

const MESSAGE_FLAGS = ["-m", "-am", "-a"]

export const gitCommit = (world: World, repo: Repo, args: ReadonlyArray<string>): Step => {
  const unknown = args.find((a) => a.startsWith("-") && !MESSAGE_FLAGS.includes(a))
  if (unknown !== undefined) return fail(world, `Тренажер не знає параметра ${unknown}.`, 'Збережи так: git commit -m "що змінилося"')
  const at = args.findIndex((a) => a === "-m" || a === "-am")
  const message = at === -1 ? undefined : args[at + 1]
  if (message === undefined || message.trim() === "")
    return fail(world, "Потрібне повідомлення коміту.", 'Напиши, що змінилося: git commit -m "Додав вірш"')
  const withAll = args.includes("-a") || args.includes("-am")
  const tracked = Object.keys(repo.index)
  const index = withAll ? Object.fromEntries(tracked.flatMap((n) => (world.work[n] === undefined ? [] : [[n, world.work[n]] as const]))) : repo.index
  const merging = repo.merging
  if (merging !== null && merging.conflicts.length > 0)
    return fail(world, `Ще є конфлікти: ${merging.conflicts.join(", ")}.`, "Виправ кожен файл і додай його: git add <файл>")
  if (merging === null && sameFiles(index, headTree(repo))) {
    const s = statusOf(world.work, repo)
    const tip = s.untracked.length + s.unstaged.length > 0 ? "Спершу поклади зміни на сцену: git add <файл>" : "Зміни файл, а тоді комітни."
    return fail(world, `На гілці ${repo.head}: нічого комітити.`, tip)
  }
  const parent = headId(repo)
  const parents = [...(parent === undefined ? [] : [parent]), ...(merging === null ? [] : [merging.theirs])]
  const commit = makeCommit(world.seq + 1, parents, message.trim(), world.author, index)
  const changed = changedNames(headTree(repo), index).length
  const next: Repo = { ...repo, index, merging: null, commits: { ...repo.commits, [commit.id]: commit }, branches: { ...repo.branches, [repo.head]: commit.id } }
  return {
    world: { ...withRepo(world, next), seq: world.seq + 1 },
    out: [line("ok", `[${repo.head}${parent === undefined ? " (перший коміт)" : ""} ${commit.id}] ${commit.message}`), line("out", ` змінено файлів: ${changed}`)]
  }
}

const refsAt = (repo: Repo, id: string): string => {
  const names = [
    ...Object.entries(repo.branches)
      .filter(([, at]) => at === id)
      .map(([b]) => (b === repo.head ? `HEAD -> ${b}` : b)),
    ...Object.entries(repo.tracking)
      .filter(([, at]) => at === id)
      .map(([b]) => `${repo.remote?.name ?? "origin"}/${b}`)
  ]
  return names.length === 0 ? "" : ` (${names.join(", ")})`
}

export const gitLog = (world: World, repo: Repo, args: ReadonlyArray<string>): Step => {
  const tip = headId(repo)
  if (tip === undefined) return fail(world, `fatal: на гілці ${repo.head} ще немає комітів`, 'Зроби перший коміт: git add . і git commit -m "..."')
  const tips = args.includes("--all") ? [...Object.values(repo.branches), ...Object.values(repo.tracking)] : [tip]
  const list = historyOf(repo.commits, tips)
  if (args.includes("--oneline")) return say(world, ...list.map((c) => line("out", `${c.id}${refsAt(repo, c.id)} ${c.message}`)))
  return say(
    world,
    ...list.flatMap((c) => [
      line("ok", `commit ${c.id}${refsAt(repo, c.id)}`),
      ...(c.parents.length > 1 ? [line("out", `Злиття: ${c.parents.join(" ")}`)] : []),
      line("out", `Автор: ${c.author}`),
      line("out", ""),
      line("out", `    ${c.message}`),
      line("out", "")
    ])
  )
}

const fileDiff = (name: string, before: string | undefined, after: string | undefined): ReadonlyArray<Line> => [
  line("out", `diff --git a/${name} b/${name}`),
  line("del", before === undefined ? "--- /dev/null" : `--- a/${name}`),
  line("add", after === undefined ? "+++ /dev/null" : `+++ b/${name}`),
  ...diffLines(before, after).map((d) => line(d.kind === "same" ? "out" : d.kind, `${d.kind === "add" ? "+" : d.kind === "del" ? "-" : " "}${d.text}`))
]

export const gitDiff = (world: World, repo: Repo, args: ReadonlyArray<string>): Step => {
  const staged = args.includes("--staged") || args.includes("--cached")
  const only = args.filter((a) => !a.startsWith("-"))
  const [from, to] = staged ? [headTree(repo), repo.index] : [repo.index, Object.fromEntries(Object.keys(repo.index).flatMap((n) => (world.work[n] === undefined ? [] : [[n, world.work[n]] as const])))]
  const names = changedNames(from, to).filter((n) => only.length === 0 || only.includes(n))
  if (names.length === 0) return say(world, line("tip", staged ? "На сцені немає змін." : "Відстежувані файли не змінено (або зміни вже на сцені: git diff --staged)."))
  return say(world, ...names.flatMap((n) => fileDiff(n, from[n], to[n])))
}

export const gitRestore = (world: World, repo: Repo, args: ReadonlyArray<string>): Step => {
  const staged = args.includes("--staged")
  const names = args.filter((a) => !a.startsWith("-") && a !== "--")
  if (names.length === 0) return fail(world, "Вкажи файл: git restore <файл>")
  let work = world.work
  let index = repo.index
  for (const name of names) {
    if (staged) {
      const before = headTree(repo)[name]
      if (before === undefined && index[name] === undefined) return fail(world, `fatal: файл «${name}» не відомий git`)
      index = before === undefined ? withoutFile(index, name) : withFile(index, name, before)
    } else {
      const saved = index[name]
      if (saved === undefined) return fail(world, `fatal: файл «${name}» git не відстежує, його нема з чого відновити`)
      work = withFile(work, name, saved)
    }
  }
  return { world: { ...world, work, repo: { ...repo, index } }, out: [line("ok", staged ? "Файли знято зі сцени, зміни лишилися в папці." : "Зміни скасовано: файли такі, як у збереженій версії.")] }
}

export const gitConfig = (world: World, args: ReadonlyArray<string>): Step => {
  const rest = args.filter((a) => a !== "--global")
  const [key, value] = rest
  if (key === "user.name" && value === undefined) return say(world, ...outLines(world.author))
  if (key === "user.name" && value !== undefined && value.trim() !== "") return { world: { ...world, author: value.trim().slice(0, 40) }, out: [] }
  if (key === "user.email") return say(world)
  return fail(world, "Тренажер знає лише git config user.name \"Твоє ім'я\".")
}
