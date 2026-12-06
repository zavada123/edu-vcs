import { describe, expect, it } from "vitest"
import { tokenize } from "./commands.ts"
import { diffLines } from "./diff.ts"
import { checkGoal } from "./goals.ts"
import { buildWorld, type Op, parseOps, replay } from "./ops.ts"
import { headId, mergeTrees } from "./repo.ts"

const cmd = (line: string): Op => ({ op: "cmd", line })
const run = (...lines: ReadonlyArray<string>) => replay(buildWorld([{ op: "write", path: "a.txt", content: "один" }]), lines.map(cmd))
const errors = (r: ReturnType<typeof run>) => r.out.filter((l) => l.kind === "err").map((l) => l.text)

describe("tokenize", () => {
  it("keeps quoted text as one word and splits redirects", () => {
    expect(tokenize('git commit -m "Мій перший коміт"')).toEqual(["git", "commit", "-m", "Мій перший коміт"])
    expect(tokenize("echo привіт>>a.txt")).toEqual(["echo", "привіт", ">>", "a.txt"])
    expect(tokenize("git commit -m «Так теж можна»")).toEqual(["git", "commit", "-m", "Так теж можна"])
  })
})

describe("commands", () => {
  it("asks for a repository before git status", () => {
    expect(errors(run("git status"))[0]).toContain("немає репозиторію")
  })

  it("commits only what is staged", () => {
    const r = run("git init", 'git commit -m "x"')
    expect(errors(r)[0]).toContain("нічого комітити")
    const ok = run("git init", "git add a.txt", 'git commit -m "x"')
    expect(errors(ok)).toEqual([])
    expect(ok.world.repo && headId(ok.world.repo)).toBeDefined()
    expect(checkGoal(ok.world, { type: "clean" })).toBe(true)
  })

  it("asks for a message", () => {
    expect(errors(run("git init", "git add .", "git commit"))[0]).toContain("повідомлення")
  })

  it("does not switch away from changes that would be lost", () => {
    const r = run("git init", "git add .", 'git commit -m "1"', "git switch -c b", 'echo два > a.txt', 'git commit -am "2"', "git switch main", 'echo три > a.txt', "git switch b")
    expect(errors(r)[0]).toContain("загубилися б")
    expect(r.world.repo?.head).toBe("main")
  })

  it("refuses to delete a branch that is not merged", () => {
    const r = run("git init", "git add .", 'git commit -m "1"', "git switch -c b", "echo x > b.txt", "git add .", 'git commit -m "2"', "git switch main", "git branch -d b")
    expect(errors(r)[0]).toContain("ще не злита")
  })

  it("keeps a conflict until the marks are gone", () => {
    const r = run(
      "git init", "git add .", 'git commit -m "1"', "git switch -c b", "echo два > a.txt", 'git commit -am "2"',
      "git switch main", "echo три > a.txt", 'git commit -am "3"', "git merge b", "git add a.txt"
    )
    expect(r.world.repo?.merging?.conflicts).toEqual(["a.txt"])
    expect(errors(r).at(-1)).toContain("позначки конфлікту")
    expect(r.world.work["a.txt"]).toContain("<<<<<<< HEAD")
  })

  it("aborts a merge", () => {
    const r = run(
      "git init", "git add .", 'git commit -m "1"', "git switch -c b", "echo два > a.txt", 'git commit -am "2"',
      "git switch main", "echo три > a.txt", 'git commit -am "3"', "git merge b", "git merge --abort"
    )
    expect(r.world.repo?.merging).toBeNull()
    expect(r.world.work["a.txt"]).toBe("три")
  })

  it("needs -u for the first push of a branch", () => {
    const start = buildWorld([{ op: "server", url: "https://hub.edu/x.git" }, cmd("git init"), { op: "write", path: "a.txt", content: "1" }, cmd("git add ."), cmd('git commit -m "1"'), cmd("git remote add origin https://hub.edu/x.git")])
    const first = replay(start, [cmd("git push")])
    expect(first.out[1]?.text).toContain("git push -u origin main")
    const ok = replay(start, [cmd("git push -u origin main"), cmd("git push")])
    expect(checkGoal(ok.world, { type: "pushed", branch: "main" })).toBe(true)
  })
})

describe("mergeTrees", () => {
  it("takes one-side changes and marks two-side changes", () => {
    const m = mergeTrees({ a: "1", b: "1" }, { a: "2", b: "1" }, { a: "3", b: "2", c: "new" }, "x")
    expect(m.conflicts).toEqual(["a"])
    expect(m.tree["b"]).toBe("2")
    expect(m.tree["c"]).toBe("new")
  })
})

describe("diffLines", () => {
  it("marks added and removed lines", () => {
    expect(diffLines("a\nb", "a\nc").map((d) => d.kind)).toEqual(["same", "del", "add"])
  })
})

describe("parseOps", () => {
  it("accepts student steps only", () => {
    expect(parseOps([{ op: "cmd", line: "git init" }])).toHaveLength(1)
    expect(parseOps([{ op: "server", url: "x" }])).toBeUndefined()
    expect(parseOps("nope")).toBeUndefined()
  })
})

describe("layoutGraph", () => {
  it("puts a merged commit that no branch names on its own row", async () => {
    const { layoutGraph } = await import("./graph.ts")
    const r = run("git init", "git add .", 'git commit -m "1"', "git switch -c b", "echo x > b.txt", "git add .", 'git commit -m "2"', "git switch main", "echo y > a.txt", 'git commit -am "3"', "git merge b", "git branch -d b")
    const repo = r.world.repo
    if (repo === null) throw new Error("no repo")
    const g = layoutGraph({ commits: repo.commits, branches: repo.branches, head: repo.head, remote: {} })
    expect(new Set(g.nodes.map((n) => n.row)).size).toBe(2)
  })
})
