import type { Scenario } from "../scenarios/types.ts";
import type { UiAction, UiState } from "./store.ts";
/** The exercise the page opens after this one. */
export interface NextExercise {
    readonly title: string;
    readonly go: () => void;
}
interface Props {
    readonly scenario: Scenario;
    readonly state: UiState;
    readonly open: boolean;
    readonly onToggle: () => void;
    readonly dispatch: (action: UiAction) => void;
    readonly selfCheck: boolean;
    readonly next: NextExercise | undefined;
    readonly onNext: () => void;
}
/** The task card: what to do, «Перевірити», the result of each condition and the command cheat sheet. */
export declare const TaskPanel: ({ scenario, state, open, onToggle, dispatch, selfCheck, next, onNext }: Props) => import("react").JSX.Element;
export {};
