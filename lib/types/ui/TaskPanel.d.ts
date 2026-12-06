import { type GoalResult } from "../core/goals.ts";
import type { Scenario } from "../scenarios/types.ts";
import type { UiAction } from "./store.ts";
/** The exercise the page opens after this one. */
export interface NextExercise {
    readonly title: string;
    readonly go: () => void;
}
interface Props {
    readonly scenario: Scenario;
    /** The goals as they are now: the checklist ticks a goal as soon as the student meets it. */
    readonly results: ReadonlyArray<GoalResult>;
    /** `false`: the page checks the answer itself, so the card shows the goals without ticks and hints. */
    readonly selfCheck: boolean;
    readonly open: boolean;
    readonly onToggle: () => void;
    readonly dispatch: (action: UiAction) => void;
    readonly next: NextExercise | undefined;
    readonly onNext: () => void;
}
/** The task card: what to do, a live checklist of the goals with a hint for the next one, and the cheat sheet. */
export declare const TaskPanel: ({ scenario, results, selfCheck, open, onToggle, dispatch, next, onNext }: Props) => import("react").JSX.Element;
export {};
