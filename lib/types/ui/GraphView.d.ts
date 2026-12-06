import { type GraphRefs } from "../core/graph.ts";
interface Props {
    readonly title: string;
    readonly refs: GraphRefs | null;
    readonly empty: string;
}
/** The commit graph of one repository: circles are commits, labels are branches. */
export declare const GraphView: ({ title, refs, empty }: Props) => import("react").JSX.Element;
export {};
