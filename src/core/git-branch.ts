import { changedNames } from "./files.ts"
import { isClean, statusOf } from "./git-local.ts"
import { headId, headTree, isAncestor, makeCommit, mergeBase, mergeTrees, type Repo } from "./repo.ts"
import { fail, line, type Line, say, type Step, withRepo, type World } from "./world.ts"

const BRANCH_NAME = /^[a-z0-9][a-z0-9._/-]{0,29}$/i

const noCommits = (world: World, repo: Repo): Step =>
  fail(world, `fatal: на гілці ${repo.head} ще немає комітів.`, 'Гілка починається від коміту. Спершу зроби перший коміт: git add . і git commit -m "..."')

const createBranch = (world: World, repo: Repo, name: string): Repo | Step => {
  const at = headId(repo)
  if (at === undefined) return noCommits(world, repo)
  if (!BRANCH_NAME.test(name) || name.includes("..") || name.endsWith("/"))
    return fail(world, `fatal: «${name}» — недопустима назва гілки.`, "Назва гілки — латинські літери, цифри, дефіс: git branch nova-ideia")
  if (repo.branches[name] !== undefined) return fail(world, `fatal: гілка «${name}» уже існує.`)
  return { ...repo, branches: { ...repo.branches, [name]: at } }
}

const isStep = (value: Repo | Step): value is Step => "out" in value

const listBranches = (world: World, repo: Repo, all: boolean): Step => {
  const names = Object.keys(repo.branches).sort((a, b) => a.localeCompare(b))
  if (names.length === 0) return say(world, line("tip", "Гілок ще немає: гілка main з'явиться після першого коміту."))
  const remote = all ? Object.keys(repo.tracking).map((b) => line("err", `  remotes/${repo.remote?.name ?? "origin"}/${b}`)) : []
  return say(world, ...names.map((n) => (n === repo.head ? line("ok", `* ${n}`) : line("out", `  ${n}`))), ...remote)
}

const deleteBranch = (world: World, repo: Repo, name: string, force: boolean): Step => {
  const at = repo.branches[name]
  if (at === undefined) return fail(world, `error: гілку «${name}» не знайдено.`)
  if (name === repo.head) return fail(world, `error: не можна видалити гілку «${name}», на якій ти зараз.`, "Спершу перейди на іншу: git switch main")
  const head = headId(repo)
  if (!force && (head === undefined || !isAncestor(repo.commits, at, head)))
    return fail(world, `error: гілка «${name}» ще не злита.`, `Її коміти загубляться. Спершу злий її (git merge ${name}) або видали примусово: git branch -D ${name}`)
  const { [name]: _gone, ...branches } = repo.branches
  return { world: withRepo(world, { ...repo, branches }), out: [line("ok", `Видалено гілку ${name} (була ${at}).`)] }
}

export const gitBranch = (world: World, repo: Repo, args: ReadonlyArray<string>): Step => {
  const [first, second] = args
  if (first === undefined || first === "--list") return listBranches(world, repo, false)
  if (first === "-a" || first === "--all") return listBranches(world, repo, true)
  if (first === "-d" || first === "-D" || first === "--delete") {
    if (second === undefined) return fail(world, "Вкажи гілку: git branch -d <назва>")
    return deleteBranch(world, repo, second, first === "-D")
  }
  if (first.startsWith("-")) return fail(world, `Тренажер не знає параметра ${first}.`)
  const made = createBranch(world, repo, first)
  if (isStep(made)) return made
  return { world: withRepo(world, made), out: [line("tip", `Гілку ${first} створено. Перейди на неї: git switch ${first}`)] }
}

/** Changes in the folder go with the student to the other branch only when the other branch has the same files there. */
const moveTo = (world: World, repo: Repo, name: string): Step => {
  if (repo.merging !== null) return fail(world, "Спершу заверши злиття: виправ конфлікти, git add і git commit.")
  const target = repo.branches[name]
  if (target === undefined) {
    const tracked = repo.tracking[name]
    if (tracked === undefined) return fail(world, `fatal: гілку «${name}» не знайдено.`, `Подивись список: git branch. Нова гілка: git switch -c ${name}`)
    return moveTo(world, { ...repo, branches: { ...repo.branches, [name]: tracked }, upstream: [...repo.upstream, name] }, name)
  }
  if (name === repo.head) return say(world, line("out", `Ти вже на гілці ${name}.`))
  const from = headTree(repo)
  const to = repo.commits[target]?.tree ?? {}
  const s = statusOf(world.work, repo)
  const dirty = [...s.staged.map((c) => c.name), ...s.unstaged.map((c) => c.name)]
  const blocked = dirty.filter((n) => from[n] !== to[n])
  if (blocked.length > 0)
    return fail(world, `error: незбережені зміни в ${blocked.join(", ")} загубилися б під час переходу.`, 'Спершу збережи їх комітом (git add і git commit -m "...") або скасуй: git restore <файл>')
  const keep = (n: string) => dirty.includes(n) || s.untracked.includes(n)
  const work = Object.fromEntries([
    ...Object.entries(to).filter(([n]) => !keep(n)),
    ...Object.entries(world.work).filter(([n]) => keep(n))
  ])
  const index = Object.fromEntries([...Object.entries(to).filter(([n]) => !dirty.includes(n)), ...Object.entries(repo.index).filter(([n]) => dirty.includes(n))])
  const changed = changedNames(from, to).length
  const out: Array<Line> = [line("ok", `Перейшов на гілку «${name}»`)]
  if (changed > 0) out.push(line("tip", `Файли в папці тепер такі, як на гілці ${name} (різних файлів: ${changed}).`))
  return { world: { ...world, work, repo: { ...repo, head: name, index } }, out }
}

export const gitSwitch = (world: World, repo: Repo, args: ReadonlyArray<string>): Step => {
  const create = args.find((a) => a === "-c" || a === "-b" || a === "--create")
  const name = args.find((a) => !a.startsWith("-"))
  if (name === undefined) return fail(world, "Вкажи гілку: git switch <назва>")
  if (create === undefined) return moveTo(world, repo, name)
  const made = createBranch(world, repo, name)
  if (isStep(made)) return made
  return moveTo(world, made, name)
}

const abortMerge = (world: World, repo: Repo): Step => {
  if (repo.merging === null) return fail(world, "fatal: зараз немає злиття, яке можна скасувати.")
  const tree = headTree(repo)
  return { world: { ...world, work: tree, repo: { ...repo, index: tree, merging: null } }, out: [line("ok", "Злиття скасовано: усе як до git merge.")] }
}

/** A branch name or a server branch (`origin/main`): the commit id. */
export const resolveRef = (repo: Repo, ref: string): string | undefined => {
  const local = repo.branches[ref]
  if (local !== undefined) return local
  const prefix = `${repo.remote?.name ?? "origin"}/`
  return ref.startsWith(prefix) ? repo.tracking[ref.slice(prefix.length)] : undefined
}

/** Merge a commit into the current branch: fast-forward, a merge commit, or a stop on a conflict. */
export const mergeInto = (world: World, repo: Repo, theirs: string, label: string): Step => {
  const ours = headId(repo)
  if (ours === undefined) return noCommits(world, repo)
  if (isAncestor(repo.commits, theirs, ours)) return say(world, line("out", "Уже актуально: усі коміти цієї гілки вже є тут."))
  if (isAncestor(repo.commits, ours, theirs)) {
    const tree = repo.commits[theirs]?.tree ?? {}
    return {
      world: { ...world, work: tree, repo: { ...repo, index: tree, branches: { ...repo.branches, [repo.head]: theirs } } },
      out: [line("out", `Оновлення ${ours}..${theirs}`), line("ok", "Перемотування вперед (fast-forward)"), line("tip", `Гілка ${repo.head} просто «доїхала» до останнього коміту ${label}.`)]
    }
  }
  const base = mergeBase(repo.commits, ours, theirs)
  const merged = mergeTrees(base === undefined ? {} : (repo.commits[base]?.tree ?? {}), headTree(repo), repo.commits[theirs]?.tree ?? {}, label)
  if (merged.conflicts.length > 0) {
    const clean = Object.fromEntries(Object.entries(merged.tree).filter(([n]) => !merged.conflicts.includes(n)))
    return {
      world: { ...world, work: merged.tree, repo: { ...repo, index: { ...headTree(repo), ...clean }, merging: { branch: label, theirs, conflicts: merged.conflicts } } },
      out: [
        ...merged.conflicts.map((n) => line("err", `КОНФЛІКТ: файл ${n} змінено в обох гілках.`)),
        line("err", "Автоматичне злиття не вдалося. Виправ конфлікти й комітни результат."),
        line("tip", "Відкрий файл: між <<<<<<< і ======= — твоя версія, між ======= і >>>>>>> — інша. Залиш потрібне, прибери позначки, тоді git add <файл> і git commit -m \"...\"")
      ]
    }
  }
  const commit = makeCommit(world.seq + 1, [ours, theirs], `Злиття ${label}`, world.author, merged.tree)
  return {
    world: {
      ...world,
      seq: world.seq + 1,
      work: merged.tree,
      repo: { ...repo, index: merged.tree, commits: { ...repo.commits, [commit.id]: commit }, branches: { ...repo.branches, [repo.head]: commit.id } }
    },
    out: [line("ok", `Злиття зроблено: новий коміт ${commit.id} «${commit.message}» має двох батьків.`)]
  }
}

export const gitMerge = (world: World, repo: Repo, args: ReadonlyArray<string>): Step => {
  if (args.includes("--abort")) return abortMerge(world, repo)
  const ref = args.find((a) => !a.startsWith("-"))
  if (ref === undefined) return fail(world, "Вкажи гілку, яку зливаєш: git merge <назва>")
  if (repo.merging !== null) return fail(world, "Попереднє злиття ще не завершене.", "Виправ конфлікти, git add і git commit, або скасуй: git merge --abort")
  const theirs = resolveRef(repo, ref)
  if (theirs === undefined) return fail(world, `merge: «${ref}» — такої гілки немає.`, "Подивись список гілок: git branch")
  if (ref === repo.head) return say(world, line("out", "Уже актуально: гілку не зливають саму з собою."))
  const s = statusOf(world.work, repo)
  if (!isClean({ ...s, untracked: [] })) return fail(world, "error: є незбережені зміни, злиття їх зіпсувало б.", "Спершу комітни зміни або скасуй їх: git restore <файл>")
  return mergeInto(world, repo, theirs, ref)
}

