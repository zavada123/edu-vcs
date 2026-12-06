import { type Line } from "../core/world.ts";
interface Props {
    readonly lines: ReadonlyArray<Line>;
    /** Commands typed earlier: ↑ and ↓ bring them back. */
    readonly typed: ReadonlyArray<string>;
    readonly branch: string | null;
    readonly onRun: (command: string) => void;
}
/** A terminal: the transcript and one input line. */
export declare const Terminal: ({ lines, typed, branch, onRun }: Props) => import("react").JSX.Element;
export {};
