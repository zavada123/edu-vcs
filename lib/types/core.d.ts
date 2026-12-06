/** Entry `edu-vcs/core`: the git simulator, goals and exercises. No React, so a server can use it. */
export * from "./core/commands.ts";
export * from "./core/diff.ts";
export * from "./core/files.ts";
export * from "./core/git-local.ts";
export * from "./core/goals.ts";
export * from "./core/graph.ts";
export * from "./core/ops.ts";
export * from "./core/repo.ts";
export * from "./core/world.ts";
export { CLASS_SITE, PORTFOLIO, scenarios, ScenarioTopics, TOPIC_TITLES } from "./scenarios/index.ts";
export type { Scenario, ScenarioTopic } from "./scenarios/index.ts";
export { referenceOps } from "./scenarios/solutions.ts";
