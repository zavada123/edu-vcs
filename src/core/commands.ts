import { fileNames, isFileName, MAX_FILE_LENGTH, MAX_FILES, withFile, withoutFile } from "./files.ts"
import { gitBranch, gitMerge, gitSwitch } from "./git-branch.ts"
import { gitAdd, gitCommit, gitConfig, gitDiff, gitInit, gitLog, gitRestore, gitStatus, needRepo } from "./git-local.ts"
import { gitClone, gitFetch, gitPull, gitPush, gitRemote } from "./git-remote.ts"
import type { Repo } from "./repo.ts"
import { fail, FOLDER, line, outLines, say, type Step, type World } from "./world.ts"

export const MAX_COMMAND_LENGTH = 300

/** Splits a command line into words. Text in "…", '…' or «…» is one word; `>` and `>>` are words of their own. */
export const tokenize = (input: string): ReadonlyArray<string> => {
  const words: Array<string> = []
  let word = ""
  let quote: string | null = null
  let quoted = false
  const flush = () => {
    if (word !== "" || quoted) words.push(word)
    word = ""
    quoted = false
  }
  const closing: Record<string, string> = { '"': '"', "'": "'", "«": "»", "“": "”" }
  for (let i = 0; i < input.length; i++) {
    const ch = input.charAt(i)
    if (quote !== null) {
      if (ch === quote) quote = null
      else word += ch
    } else if (closing[ch] !== undefined) {
      quote = closing[ch] ?? null
      quoted = true
    } else if (ch === " " || ch === "\t") flush()
    else if (ch === ">") {
      flush()
      if (input.charAt(i + 1) === ">") {
        words.push(">>")
        i++
      } else words.push(">")
    } else word += ch
  }
  flush()
  return words
}

export const HELP: ReadonlyArray<readonly [string, string]> = [
  ["git init", "створити репозиторій у папці"],
  ["git status", "що змінилося і що готово до коміту"],
  ["git add <файл>", "покласти зміни на сцену (git add . — усі)"],
  ['git commit -m "текст"', "зберегти знімок проєкту"],
  ["git log --oneline", "історія комітів"],
  ["git diff", "що саме змінилося в рядках"],
  ["git restore <файл>", "скасувати незбережені зміни файлу"],
  ["git branch <назва>", "створити гілку (git branch — список)"],
  ["git switch <назва>", "перейти на гілку (-c — створити й перейти)"],
  ["git merge <назва>", "злити гілку в поточну"],
  ["git clone <адреса>", "скопіювати проєкт із сервера"],
  ["git remote add origin <адреса>", "підключити сервер"],
  ["git push", "відправити коміти на сервер"],
  ["git pull", "забрати нові коміти із сервера"],
  ["ls · cat <файл>", "файли папки й текст файлу"],
  ['echo "текст" > <файл>', "записати текст у файл (>> — дописати)"],
  ["clear", "очистити термінал"]
]

const help = (world: World): Step =>
  say(world, line("tip", "Команди тренажера:"), ...HELP.map(([cmd, what]) => line("out", `  ${cmd.padEnd(32)} ${what}`)))

const writeFile = (world: World, name: string, content: string): World | string => {
  if (!isFileName(name)) return `Назва файлу «${name}» не підходить: латинські літери, цифри, крапка, дефіс.`
  if (world.work[name] === undefined && fileNames(world.work).length >= MAX_FILES) return `У папці вже ${MAX_FILES} файлів: це межа тренажера.`
  if (content.length > MAX_FILE_LENGTH) return "Файл завеликий для тренажера."
  return { ...world, work: withFile(world.work, name, content) }
}

const echo = (world: World, args: ReadonlyArray<string>): Step => {
  const at = args.findIndex((a) => a === ">" || a === ">>")
  const text = (at === -1 ? args : args.slice(0, at)).join(" ")
  if (at === -1) return say(world, ...outLines(text))
  const name = args[at + 1]
  if (name === undefined) return fail(world, "Після > потрібна назва файлу: echo \"текст\" > virsh.txt")
  const before = world.work[name]
  const content = args[at] === ">>" && before !== undefined && before !== "" ? `${before}\n${text}` : text
  const next = writeFile(world, name, content)
  return typeof next === "string" ? fail(world, next) : { world: next, out: [] }
}

const shell = (world: World, cmd: string, args: ReadonlyArray<string>): Step | undefined => {
  switch (cmd) {
    case "help":
    case "допомога":
      return help(world)
    case "pwd":
      return say(world, ...outLines(`/home/uchen/${FOLDER}`))
    case "ls": {
      const names = [...(args.includes("-a") && world.repo !== null ? [".git"] : []), ...fileNames(world.work)]
      return say(world, ...(names.length === 0 ? [line("tip", "(папка порожня)")] : outLines(names.join("   "))))
    }
    case "cat": {
      const name = args[0]
      if (name === undefined) return fail(world, "Вкажи файл: cat <файл>")
      const text = world.work[name]
      return text === undefined ? fail(world, `cat: ${name}: немає такого файлу`) : say(world, ...outLines(...text.split("\n")))
    }
    case "echo":
      return echo(world, args)
    case "touch": {
      const name = args[0]
      if (name === undefined) return fail(world, "Вкажи файл: touch <файл>")
      if (world.work[name] !== undefined) return say(world)
      const next = writeFile(world, name, "")
      return typeof next === "string" ? fail(world, next) : { world: next, out: [] }
    }
    case "rm": {
      const name = args.find((a) => !a.startsWith("-"))
      if (name === undefined || world.work[name] === undefined) return fail(world, `rm: ${name ?? ""}: немає такого файлу`)
      return { world: { ...world, work: withoutFile(world.work, name) }, out: [] }
    }
    default:
      return undefined
  }
}

const withRepoOnly = (world: World, run: (repo: Repo) => Step): Step => (world.repo === null ? needRepo(world) : run(world.repo))

const git = (world: World, args: ReadonlyArray<string>): Step => {
  const [sub, ...rest] = args
  switch (sub) {
    case undefined:
    case "help":
    case "--help":
      return help(world)
    case "init":
      return gitInit(world)
    case "clone":
      return gitClone(world, rest)
    case "config":
      return gitConfig(world, rest)
    case "status":
      return withRepoOnly(world, (r) => gitStatus(world, r))
    case "add":
      return withRepoOnly(world, (r) => gitAdd(world, r, rest))
    case "commit":
      return withRepoOnly(world, (r) => gitCommit(world, r, rest))
    case "log":
      return withRepoOnly(world, (r) => gitLog(world, r, rest))
    case "diff":
      return withRepoOnly(world, (r) => gitDiff(world, r, rest))
    case "restore":
      return withRepoOnly(world, (r) => gitRestore(world, r, rest))
    case "branch":
      return withRepoOnly(world, (r) => gitBranch(world, r, rest))
    case "switch":
      return withRepoOnly(world, (r) => gitSwitch(world, r, rest))
    case "checkout":
      // `git checkout -- file` restores a file; `git checkout name` and `-b name` work as switch.
      return withRepoOnly(world, (r) => (rest[0] === "--" ? gitRestore(world, r, rest.slice(1)) : gitSwitch(world, r, rest)))
    case "merge":
      return withRepoOnly(world, (r) => gitMerge(world, r, rest))
    case "remote":
      return withRepoOnly(world, (r) => gitRemote(world, r, rest))
    case "fetch":
      return withRepoOnly(world, (r) => gitFetch(world, r))
    case "pull":
      return withRepoOnly(world, (r) => gitPull(world, r))
    case "push":
      return withRepoOnly(world, (r) => gitPush(world, r, rest))
    default:
      return fail(world, `git: «${sub}» — цієї команди тренажер не знає.`, "Список команд: help")
  }
}

/** Runs one command line. `clear` is the terminal's own job: here it does nothing. */
export const runCommand = (world: World, input: string): Step => {
  const text = input.trim().slice(0, MAX_COMMAND_LENGTH)
  if (text === "") return say(world)
  const logged = { ...world, history: [...world.history, text] }
  const [cmd, ...args] = tokenize(text)
  if (cmd === undefined || cmd === "clear") return say(logged)
  if (cmd === "git") return git(logged, args)
  return shell(logged, cmd, args) ?? fail(logged, `${cmd}: команду не знайдено.`, "Команди git починаються зі слова git. Список команд: help")
}

/** The file editor of the trainer saves a file (the same as `echo … > file`). */
export const saveFile = (world: World, name: string, content: string): Step => {
  const next = writeFile(world, name, content)
  return typeof next === "string" ? fail(world, next) : { world: next, out: [] }
}

export const removeFile = (world: World, name: string): Step =>
  world.work[name] === undefined ? fail(world, `Файлу «${name}» немає.`) : { world: { ...world, work: withoutFile(world.work, name) }, out: [] }
