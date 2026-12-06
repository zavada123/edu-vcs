/** One line of a diff: the same in both texts, removed, or added. */
export interface DiffLine {
    readonly kind: "same" | "del" | "add";
    readonly text: string;
}
/** Line diff by the longest common subsequence. Files in the trainer are short, so the simple table is enough. */
export declare const diffLines: (before: string | undefined, after: string | undefined) => ReadonlyArray<DiffLine>;
