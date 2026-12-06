import { type Goal, type GoalResult } from "../core/goals.ts";
import { type Op } from "../core/ops.ts";
import type { Line, World } from "../core/world.ts";
export interface UiState {
    readonly start: World;
    readonly world: World;
    readonly ops: ReadonlyArray<Op>;
    readonly lines: ReadonlyArray<Line>;
    readonly results: ReadonlyArray<GoalResult> | null;
    /** Counts «Почати спочатку», so the editor drops its draft. */
    readonly resets: number;
}
export type UiAction = {
    readonly type: "op";
    readonly op: Op;
} | {
    readonly type: "check";
    readonly goals: ReadonlyArray<Goal>;
} | {
    readonly type: "reset";
} | {
    readonly type: "clear";
};
export declare const initialUi: (start: World, ops: ReadonlyArray<Op>) => UiState;
export declare const reducer: (state: UiState, action: UiAction) => UiState;
