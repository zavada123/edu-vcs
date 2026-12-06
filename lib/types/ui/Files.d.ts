import type { Op } from "../core/ops.ts";
import type { World } from "../core/world.ts";
interface Props {
    readonly world: World;
    readonly resets: number;
    readonly onOp: (op: Op) => void;
}
/** The project folder: files with their git state, and a small editor for one file. */
export declare const Files: ({ world, resets, onOp }: Props) => import("react").JSX.Element;
export {};
