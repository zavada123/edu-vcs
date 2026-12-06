import { fileNames } from "./files.ts"
import { mergeInto } from "./git-branch.ts"
import { statusOf } from "./git-local.ts"
import { ancestors, copyHistory, DEFAULT_BRANCH, emptyRepo, headId, isAncestor, REMOTE_NAME, type Repo, type ServerRepo } from "./repo.ts"
import { fail, FOLDER, line, say, type Step, withRepo, type World } from "./world.ts"

const noRemote = (world: World): Step =>
  fail(world, `fatal: «${REMOTE_NAME}» не схоже на віддалений репозиторій.`, "Спершу підключи сервер: git remote add origin <адреса>")

const serverOf = (world: World, repo: Repo): ServerRepo | undefined => (repo.remote === null ? undefined : world.servers[repo.remote.url])

const notFound = (world: World, url: string): Step =>
  fail(world, `fatal: репозиторій «${url}» не знайдено.`, "Перевір адресу: її видно в завданні.")

export const gitRemote = (world: World, repo: Repo, args: ReadonlyArray<string>): Step => {
  const [first, name, url] = args
  if (first === undefined || first === "-v") {
    if (repo.remote === null) return say(world, line("tip", "Віддалених репозиторіїв ще немає. Підключи: git remote add origin <адреса>"))
    const { name: n, url: u } = repo.remote
    return say(world, ...(first === "-v" ? [line("out", `${n}\t${u} (fetch)`), line("out", `${n}\t${u} (push)`)] : [line("out", n)]))
  }
  if (first !== "add") return fail(world, `Тренажер знає git remote, git remote -v і git remote add.`)
  if (name === undefined || url === undefined) return fail(world, "Потрібні назва й адреса: git remote add origin <адреса>")
  if (name !== REMOTE_NAME) return fail(world, `У тренажері сервер називається ${REMOTE_NAME}.`, `git remote add ${REMOTE_NAME} ${url}`)
  if (repo.remote !== null) return fail(world, `error: віддалений репозиторій ${REMOTE_NAME} уже є.`, "Подивись: git remote -v")
  return { world: withRepo(world, { ...repo, remote: { name, url } }), out: [line("ok", `Підключено сервер ${name} → ${url}`), line("tip", "Відправ гілку на сервер: git push -u origin main")] }
}

const defaultBranchOf = (server: ServerRepo): string | undefined =>
  server.branches[DEFAULT_BRANCH] !== undefined ? DEFAULT_BRANCH : Object.keys(server.branches)[0]

export const gitClone = (world: World, args: ReadonlyArray<string>): Step => {
  const url = args.find((a) => !a.startsWith("-"))
  if (url === undefined) return fail(world, "Вкажи адресу: git clone <адреса>")
  if (world.repo !== null || fileNames(world.work).length > 0)
    return fail(world, `fatal: папка ~/${FOLDER} не порожня, клонувати сюди не можна.`)
  const server = world.servers[url]
  if (server === undefined) return notFound(world, url)
  const branch = defaultBranchOf(server)
  const tip = branch === undefined ? undefined : server.branches[branch]
  if (branch === undefined || tip === undefined) return fail(world, "warning: репозиторій на сервері порожній, нема чого клонувати.")
  const tree = server.commits[tip]?.tree ?? {}
  const repo: Repo = {
    ...emptyRepo,
    commits: server.commits,
    branches: { [branch]: tip },
    head: branch,
    index: tree,
    remote: { name: REMOTE_NAME, url },
    tracking: server.branches,
    upstream: [branch]
  }
  return {
    world: { ...world, repo, work: tree },
    out: [
      line("out", `Клонування в «${FOLDER}»...`),
      line("out", `Отримано комітів: ${ancestors(server.commits, tip).size}, файлів: ${fileNames(tree).length}.`),
      line("ok", "Готово! У папці копія проєкту з усією історією."),
      line("tip", "Подивись історію: git log --oneline")
    ]
  }
}

const fetchInto = (repo: Repo, server: ServerRepo): Repo => ({
  ...repo,
  commits: Object.values(server.branches).reduce((all, tip) => copyHistory(all, server.commits, tip), repo.commits),
  tracking: server.branches
})

export const gitFetch = (world: World, repo: Repo): Step => {
  const server = serverOf(world, repo)
  if (repo.remote === null) return noRemote(world)
  if (server === undefined) return notFound(world, repo.remote.url)
  const next = fetchInto(repo, server)
  const fresh = Object.entries(server.branches).filter(([b, id]) => repo.tracking[b] !== id)
  if (fresh.length === 0) return { world: withRepo(world, next), out: [line("out", "Нових змін на сервері немає.")] }
  return {
    world: withRepo(world, next),
    out: [
      ...fresh.map(([b, id]) => line("out", ` ${repo.tracking[b] ?? "(нова)"}..${id}  ${b} -> ${REMOTE_NAME}/${b}`)),
      line("tip", `Коміти отримано, але твоя гілка ще стара. Злий їх: git merge ${REMOTE_NAME}/${repo.head} (або одразу git pull)`)
    ]
  }
}

export const gitPull = (world: World, repo: Repo): Step => {
  const server = serverOf(world, repo)
  if (repo.remote === null) return noRemote(world)
  if (server === undefined) return notFound(world, repo.remote.url)
  if (!repo.upstream.includes(repo.head))
    return fail(world, `Гілка ${repo.head} ще не пов'язана з гілкою на сервері.`, `Спершу відправ її: git push -u ${REMOTE_NAME} ${repo.head}`)
  const s = statusOf(world.work, repo)
  if (s.staged.length + s.unstaged.length > 0) return fail(world, "error: є незбережені зміни, pull їх зіпсував би.", "Спершу комітни або скасуй зміни.")
  const fetched = fetchInto(repo, server)
  const theirs = server.branches[repo.head]
  if (theirs === undefined) return fail(world, `На сервері немає гілки ${repo.head}.`)
  const merged = mergeInto(world, fetched, theirs, `${REMOTE_NAME}/${repo.head}`)
  // `mergeInto` keeps the world when there is nothing to merge: the fetch still counts.
  return merged.world === world ? { world: withRepo(world, fetched), out: merged.out } : merged
}

interface PushTarget {
  readonly branch: string
  readonly setUpstream: boolean
}

const pushTarget = (repo: Repo, args: ReadonlyArray<string>): PushTarget | string => {
  const setUpstream = args.includes("-u") || args.includes("--set-upstream")
  const names = args.filter((a) => !a.startsWith("-"))
  const [remote, branch] = names
  if (remote !== undefined && remote !== REMOTE_NAME) return `fatal: «${remote}» не схоже на віддалений репозиторій. Сервер називається ${REMOTE_NAME}.`
  if (branch !== undefined) return { branch, setUpstream }
  if (remote === undefined && !setUpstream && !repo.upstream.includes(repo.head))
    return `fatal: гілка ${repo.head} не має гілки на сервері. Відправ її вперше так: git push -u ${REMOTE_NAME} ${repo.head}`
  return { branch: repo.head, setUpstream }
}

export const gitPush = (world: World, repo: Repo, args: ReadonlyArray<string>): Step => {
  const server = serverOf(world, repo)
  if (repo.remote === null) return noRemote(world)
  if (server === undefined) return notFound(world, repo.remote.url)
  const target = pushTarget(repo, args)
  if (typeof target === "string") return fail(world, target)
  const { branch, setUpstream } = target
  const local = repo.branches[branch]
  if (local === undefined) return fail(world, `error: гілки ${branch} немає${headId(repo) === undefined ? ": спершу зроби коміт" : ""}.`)
  const upstream = setUpstream && !repo.upstream.includes(branch) ? [...repo.upstream, branch] : repo.upstream
  const there = server.branches[branch]
  if (there === local) return { world: withRepo(world, { ...repo, upstream }), out: [line("out", "Усе актуально: сервер уже має ці коміти.")] }
  if (there !== undefined && !isAncestor(repo.commits, there, local))
    return fail(
      world,
      `! [відхилено]  ${branch} -> ${branch} (на сервері є коміти, яких у тебе немає)`,
      "Хтось уже відправив свої зміни. Спершу забери їх: git pull, а тоді знову git push"
    )
  const nextServer: ServerRepo = { ...server, commits: copyHistory(server.commits, repo.commits, local), branches: { ...server.branches, [branch]: local } }
  return {
    world: { ...world, repo: { ...repo, upstream, tracking: { ...repo.tracking, [branch]: local } }, servers: { ...world.servers, [server.url]: nextServer } },
    out: [
      line("out", `До ${server.url}`),
      line("ok", there === undefined ? ` * [нова гілка]  ${branch} -> ${branch}` : `   ${there}..${local}  ${branch} -> ${branch}`),
      ...(setUpstream ? [line("tip", `Гілку ${branch} пов'язано з ${REMOTE_NAME}/${branch}: далі досить git push і git pull.`)] : [])
    ]
  }
}
