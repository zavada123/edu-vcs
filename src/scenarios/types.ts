import type { Goal } from "../core/goals.ts"
import type { Op, SetupOp } from "../core/ops.ts"

/** Topics of the exercises: the page groups the cards by them. */
export const ScenarioTopics = { Start: "start", Branches: "branches", Team: "team" } as const
export type ScenarioTopic = (typeof ScenarioTopics)[keyof typeof ScenarioTopics]

export const TOPIC_TITLES: Readonly<Record<ScenarioTopic, string>> = {
  [ScenarioTopics.Start]: "Перші кроки: репозиторій і коміти",
  [ScenarioTopics.Branches]: "Гілки й злиття",
  [ScenarioTopics.Team]: "Спільна робота: сервер, push і pull"
}

/** One exercise: the start (built by setup steps), the task text and the goals the check looks at. */
export interface Scenario {
  readonly id: string
  readonly grade: number
  readonly topic: ScenarioTopic
  readonly title: string
  /** One line for the exercise card on the page. */
  readonly summary: string
  readonly task: ReadonlyArray<string>
  readonly setup: ReadonlyArray<SetupOp>
  readonly goals: ReadonlyArray<Goal>
}

export const cmd = (line: string): Op => ({ op: "cmd", line })
export const write = (path: string, content: string): Op => ({ op: "write", path, content })
