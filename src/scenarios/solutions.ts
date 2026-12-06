import type { Op } from "../core/ops.ts"
import { CLASS_SITE, PORTFOLIO } from "./index.ts"
import { cmd, write } from "./types.ts"

/** A correct way through each exercise: the tests check that it meets every goal. */
export const referenceOps: Readonly<Record<string, ReadonlyArray<Op>>> = {
  "g8-git-init": [cmd("git init"), cmd("git status")],
  "g8-git-first-commit": [cmd("git add ."), cmd('git commit -m "Перший вірш"'), cmd("git status")],
  "g8-git-history": [
    { op: "write", path: "virsh.txt", content: "Сонце сходить над рікою,\nПтах співає за горою.\nРядок три" },
    cmd("git add virsh.txt"),
    cmd('git commit -m "Друга строфа"'),
    cmd('echo "Рядок чотири" >> virsh.txt'),
    cmd('git commit -am "Третя строфа"'),
    cmd("git log --oneline")
  ],
  "g8-git-restore": [cmd("git diff"), cmd("git restore virsh.txt"), cmd("git status")],
  "g8-git-staging": [cmd("git add virsh.txt"), cmd("git status"), cmd('git commit -m "Нова строфа"')],
  "g9-git-branch": [cmd("git branch sport"), cmd("git branch"), cmd("git switch sport")],
  "g9-git-branch-commit": [write("sport.txt", "Футбол: 9-А переміг 3:1"), cmd("git add sport.txt"), cmd('git commit -m "Новина про матч"'), cmd("git switch main")],
  "g9-git-merge": [cmd("git branch"), cmd("git merge pogoda")],
  "g9-git-merge-commit": [cmd("git merge anekdoty")],
  "g9-git-conflict": [cmd("git merge dyzain"), write("zagolovok.txt", "Газета «Перерва» 9-А класу"), cmd("git add zagolovok.txt"), cmd('git commit -m "Вирішив конфлікт"')],
  "g10-git-clone": [cmd(`git clone ${CLASS_SITE}`), cmd("git log")],
  "g10-git-push": [write("hurtky.txt", "Шахи, робототехніка, хор"), cmd("git add hurtky.txt"), cmd('git commit -m "Список гуртків"'), cmd("git push")],
  "g10-git-pull": [cmd("git pull"), cmd("git log --oneline")],
  "g10-git-pull-push": [cmd("git push"), cmd("git pull"), cmd("git push")],
  "g10-git-remote": [cmd(`git remote add origin ${PORTFOLIO}`), cmd("git push -u origin main")]
}
