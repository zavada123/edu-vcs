import type { Goal } from "../core/goals.ts";
import type { Op, SetupOp } from "../core/ops.ts";
/** Topics of the exercises: the page groups the cards by them. */
export declare const ScenarioTopics: {
    readonly Start: "start";
    readonly Branches: "branches";
    readonly Team: "team";
};
export type ScenarioTopic = (typeof ScenarioTopics)[keyof typeof ScenarioTopics];
export declare const TOPIC_TITLES: Readonly<Record<ScenarioTopic, string>>;
/** One exercise: the start (built by setup steps), the task text and the goals the check looks at. */
export interface Scenario {
    readonly id: string;
    readonly grade: number;
    readonly topic: ScenarioTopic;
    readonly title: string;
    /** One line for the exercise card on the page. */
    readonly summary: string;
    readonly task: ReadonlyArray<string>;
    readonly setup: ReadonlyArray<SetupOp>;
    readonly goals: ReadonlyArray<Goal>;
}
export declare const cmd: (line: string) => Op;
export declare const write: (path: string, content: string) => Op;
