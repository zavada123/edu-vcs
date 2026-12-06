import { type Commits } from "./repo.ts";
/** A label on a commit in the picture: a local branch, the current branch (HEAD) or a server branch. */
export interface GraphLabel {
    readonly text: string;
    readonly kind: "branch" | "head" | "remote";
}
export interface GraphNode {
    readonly id: string;
    readonly message: string;
    readonly author: string;
    /** Column from the left, by the order of creation. */
    readonly col: number;
    /** Row: one row for each branch that has commits of its own. */
    readonly row: number;
    readonly merge: boolean;
    readonly labels: ReadonlyArray<GraphLabel>;
}
export interface GraphEdge {
    readonly from: string;
    readonly to: string;
}
export interface Graph {
    readonly nodes: ReadonlyArray<GraphNode>;
    readonly edges: ReadonlyArray<GraphEdge>;
    readonly rows: number;
    /** Branch name of each row, for the row titles. */
    readonly rowNames: ReadonlyArray<string>;
}
export interface GraphRefs {
    readonly commits: Commits;
    readonly branches: Readonly<Record<string, string>>;
    /** The current branch; `undefined` for a server repository. */
    readonly head: string | undefined;
    /** Server branches as the local repository saw them, with the prefix, e.g. `origin/main`. */
    readonly remote: Readonly<Record<string, string>>;
}
/** Lays out the commits: columns by time, a row for each branch along its first parents. */
export declare const layoutGraph: (refs: GraphRefs) => Graph;
