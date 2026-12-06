/** Files of the project folder: name → text. The trainer has one flat folder, without subfolders. */
export type FileMap = Readonly<Record<string, string>>;
export declare const isFileName: (name: string) => boolean;
export declare const MAX_FILE_LENGTH = 4000;
export declare const MAX_FILES = 30;
export declare const withFile: (files: FileMap, path: string, content: string) => FileMap;
export declare const withoutFile: (files: FileMap, path: string) => FileMap;
export declare const fileNames: (files: FileMap) => ReadonlyArray<string>;
export declare const sameFiles: (a: FileMap, b: FileMap) => boolean;
/** Names that differ between two snapshots: added, changed or removed. */
export declare const changedNames: (from: FileMap, to: FileMap) => ReadonlyArray<string>;
export declare const CONFLICT_START = "<<<<<<<";
export declare const CONFLICT_MIDDLE = "=======";
export declare const CONFLICT_END = ">>>>>>>";
export declare const hasConflictMarks: (text: string) => boolean;
