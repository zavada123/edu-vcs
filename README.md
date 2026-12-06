<h1 align="center">edu-vcs</h1>

<p align="center">
  <b>A safe git simulator in the browser for teaching commits, branches, merges and teamwork with a server.</b><br>
  Self-checking tasks, a live commit graph and a terminal with Ukrainian output. Built for computer science lessons in grades 8–11.
</p>

<p align="center">
  <a href="https://github.com/zavada123/edu-vcs/actions/workflows/pages.yml"><img alt="Build and deploy" src="https://github.com/zavada123/edu-vcs/actions/workflows/pages.yml/badge.svg?branch=main"></a>
  <a href="https://zavada123.github.io/edu-vcs/"><img alt="Live demo" src="https://img.shields.io/badge/demo-live-2ea44f?logo=githubpages&logoColor=white"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black">
</p>

<p align="center">
  <a href="https://zavada123.github.io/edu-vcs/"><b>Live demo</b></a> ·
  <a href="https://eduprostir.com/git"><b>On EduProstir</b></a> ·
  <a href="#installation">Installation</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#api">API</a>
</p>

<p align="center">
  <a href="https://zavada123.github.io/edu-vcs/"><img src="docs/screenshot.png" alt="edu-vcs: a task card, the project files, the commit graphs of the local repository and the server, and a terminal" width="800"></a>
</p>

## Why

Real git is hard to give to a class: it needs an installed program, a terminal, an account on a server, and one wrong command can break a student's project. The teacher cannot reset the state and cannot see what the student did. `edu-vcs` gives every student the same git in a browser tab: a made-up project folder, a made-up server, tasks like "merge the branch and fix the conflict", and automatic checking.

Nothing runs real git and nothing goes to the disk or the network. The student-facing interface is in Ukrainian. It was built for [EduProstir](https://eduprostir.com) (the trainer «Git-лабораторія» on `/git`).

## Features

- **A terminal** with history (↑ ↓) and git output in Ukrainian: `init`, `status`, `add`, `commit` (`-m`, `-am`), `log` (`--oneline`, `--all`), `diff` (`--staged`), `restore` (`--staged`), `branch` (`-d`, `-D`), `switch` / `checkout` (`-c`, `-b`), `merge` (`--abort`), `remote`, `clone`, `fetch`, `pull`, `push` (`-u`), `config user.name`, and the shell commands `ls`, `cat`, `echo … > file`, `touch`, `rm`, `help`, `clear`.
- **Tips after mistakes:** every error says what to do next, for example "Спершу забери їх: git pull, а тоді знову git push" after a rejected push.
- **Files panel** with the git state of each file (U new, M changed, A staged, ! conflict, ✓ committed) and a simple editor (Ctrl+S saves).
- **A live commit graph** of the local repository: circles are commits, a merge commit has two parents, labels show branches, `HEAD → main` and `origin/main`. The same history is also a text list for screen readers.
- **A made-up server** (`https://hub.edu/…`) with its own graph. Classmates «Оля» and «Тарас» push commits to it, so the student meets `pull`, a rejected `push` and a merge of their own and others' work.
- **Real merge cases:** fast-forward, a merge commit, and a conflict with `<<<<<<<`, `=======`, `>>>>>>>` marks. `git add` refuses a file that still has the marks.
- **Safe rules of git:** `switch` refuses to lose uncommitted changes, `branch -d` refuses a branch that is not merged, the first `push` of a branch asks for `-u`.
- **Task card** with numbered steps and a live checklist of the goals: a box gets its tick as soon as the student meets the goal, the first open goal shows a 💡 hint, and «Наступне завдання» appears when every box is ticked. A command cheat sheet is below.
- **Phone layout** and **full screen**.
- **Replayable action log:** the trainer reports every step (a command or a saved file); a page can save the log and start the trainer again from it.

## Built-in tasks

| Grade | Topic | Task |
|---|---|---|
| 8 | Перші кроки: репозиторій і коміти | Свій репозиторій · Перший коміт · Історія змін · Ой, не те! · Не все одразу |
| 9 | Гілки й злиття | Нова гілка · Робота в гілці · Злиття гілок · Дві лінії — одне ціле · Конфлікт! |
| 10 | Спільна робота: сервер, push і pull | Копія з сервера · Відправ на сервер · Зміни однокласниці · Спершу pull, потім push · Свій проєкт на сервері |

Each task has a reference solution in `src/scenarios/solutions.ts`. A test checks that no goal is met at the start (the checklist starts empty) and that every task is solved by its reference steps.

## Installation

```bash
npm install github:zavada123/edu-vcs#<commit>
```

Pin a commit, so that an update never changes the tasks you have already given out. The built package is committed in `lib/`. Peer dependencies: `react` and `react-dom` 19 or newer.

## Usage

```tsx
import { EduGit } from "edu-vcs/react"
import "edu-vcs/style.css"
import { scenarios } from "edu-vcs/core"

<EduGit
  key={scenario.id}
  scenario={scenario}
  onCheck={(solved) => solved && markSolved(scenario.id)}
  next={{ title: nextScenario.title, go: () => open(nextScenario.id) }}
/>
```

Give the component a new `key` for another task. The trainer fills its parent: give the parent a height.

## API

### `edu-vcs/react`

| Prop | Type | |
|---|---|---|
| `scenario` | `Scenario` | The task. |
| `onCheck` | `(solved: boolean) => void` | Called with `true` as soon as every goal is met. |
| `onChange` | `(ops: ReadonlyArray<Op>) => void` | The log of the student's steps, after each step. |
| `initialOps` | `ReadonlyArray<Op>` | A saved log: the trainer starts with these steps made. |
| `selfCheck` | `boolean` | `false`: the page checks the answer itself, so the checklist shows the goals without ticks and hints. Default `true`. |
| `next` | `{ title, go }` | The next task: the task card offers it after a passed check. |
| `openFullScreen` | `number` | Each new positive value opens the trainer in full screen. |

### `edu-vcs/core`

No React, so a server can use it.

- `scenarios`, `TOPIC_TITLES`, `ScenarioTopics`: the built-in tasks and their topics.
- `buildWorld(setup)`, `replay(world, ops)`, `applyOp(world, op)`, `runCommand(world, line)`: the simulator.
- `checkGoals(world, goals)`, `allMet(results)`: the check.
- `parseOps(value)`: reads a saved log; anything else gives `undefined`.
- `layoutGraph(refs)`: the commit graph layout.

A task is data:

```ts
import type { Scenario } from "edu-vcs/core"

const task: Scenario = {
  id: "g9-git-branch",
  grade: 9,
  topic: "branches",
  title: "Нова гілка",
  summary: "git branch і git switch: окрема лінія роботи",
  task: ["Створи гілку «sport»: `git branch sport`.", "Перейди на неї: `git switch sport`."],
  setup: [
    { op: "cmd", line: "git init" },
    { op: "write", path: "gazeta.txt", content: "Шкільна газета" },
    { op: "cmd", line: "git add ." },
    { op: "cmd", line: 'git commit -m "Перший випуск"' }
  ],
  goals: [
    { type: "branchExists", name: "sport", text: "Є гілка «sport»", hint: "Надрукуй `git branch sport`." },
    { type: "onBranch", name: "sport", text: "Ти на гілці «sport»", hint: "Надрукуй `git switch sport`." }
  ]
}
```

`setup` can also make a repository on the server (`{ op: "server", url }`) and a classmate's commit there (`{ op: "classmate", url, author, files, message }`). Goals: `repo`, `ran`, `committed`, `notCommitted`, `clean`, `commits`, `branchExists`, `onBranch`, `ahead`, `merged`, `mergeCommit`, `restored`, `uncommitted`, `lastCommitChanged`, `noConflict`, `remote`, `serverHas`, `pushed`, `hasCommitBy` (see `src/core/goals.ts`).

## Simplifications

- One flat project folder without subfolders; file names in Latin letters.
- A merge compares whole files, not lines: when both branches change the same file in different ways, it is a conflict.
- No detached HEAD, `rebase`, `stash`, `reset` or tags.
- `git clone` puts the project straight into the folder `proekt`.

## Development

```bash
npm install
npm run dev        # the demo page
npm test           # tests of the simulator and of every task
npm run build:lib  # the package in lib/
```

## License

[MIT](LICENSE) © 2026 zavada123
