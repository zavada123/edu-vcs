import { describe, expect, it } from "vitest"
import { allMet, checkGoals } from "../core/goals.ts"
import { buildWorld, replay } from "../core/ops.ts"
import { scenarios } from "./index.ts"
import { referenceOps } from "./solutions.ts"

describe("scenarios", () => {
  it("have unique ids in the format of the site", () => {
    const ids = scenarios.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9][a-z0-9_-]{0,79}$/)
  })

  for (const s of scenarios) {
    describe(s.id, () => {
      const start = buildWorld(s.setup)
      it("has no goal met at the start, so the checklist starts empty", () => {
        expect(checkGoals(start, s.goals).filter((r) => r.ok).map((r) => r.text)).toEqual([])
        expect(allMet(checkGoals(start, s.goals))).toBe(false)
      })
      it("is solved by the reference steps", () => {
        const ops = referenceOps[s.id]
        expect(ops).toBeDefined()
        const done = replay(start, ops ?? [])
        const results = checkGoals(done.world, s.goals)
        expect(results.filter((r) => !r.ok).map((r) => r.text)).toEqual([])
        expect(done.out.filter((l) => l.kind === "err").map((l) => l.text)).toEqual(s.id === "g10-git-pull-push" || s.id === "g9-git-conflict" ? expect.any(Array) : [])
      })
    })
  }
})
