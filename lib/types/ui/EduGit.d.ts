import { type Op } from "../core/ops.ts";
import type { Scenario } from "../scenarios/types.ts";
import { type NextExercise } from "./TaskPanel.tsx";
import "./git.css";
import "./rich-text.css";
interface Props {
    /** To show another scenario, give the component a new `key`, for example the scenario id. */
    readonly scenario: Scenario;
    /** Called with `true` as soon as every goal of the task is met (the checklist ticks them while the student works). */
    readonly onCheck?: (solved: boolean) => void;
    /** Called with the log of all steps each time it changes. */
    readonly onChange?: (ops: ReadonlyArray<Op>) => void;
    /** A log saved earlier: the trainer starts with these steps made. */
    readonly initialOps?: ReadonlyArray<Op>;
    /** `false`: the page checks the answer itself, so the card shows the goals without ticks. */
    readonly selfCheck?: boolean;
    /** The exercise after this one: after a passed check the task card shows «Наступне завдання». */
    readonly next?: NextExercise;
    /** Each new positive value opens the trainer in full screen, on mount too; `0` leaves it as the student set it. */
    readonly openFullScreen?: number;
}
/** The whole trainer for one scenario: files, commit graphs, a terminal and the task card. */
export declare const EduGit: ({ scenario, onCheck, onChange, initialOps, selfCheck, next, openFullScreen }: Props) => import("react").JSX.Element;
export {};
