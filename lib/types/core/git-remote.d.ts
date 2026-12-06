import { type Repo } from "./repo.ts";
import { type Step, type World } from "./world.ts";
export declare const gitRemote: (world: World, repo: Repo, args: ReadonlyArray<string>) => Step;
export declare const gitClone: (world: World, args: ReadonlyArray<string>) => Step;
export declare const gitFetch: (world: World, repo: Repo) => Step;
export declare const gitPull: (world: World, repo: Repo) => Step;
export declare const gitPush: (world: World, repo: Repo, args: ReadonlyArray<string>) => Step;
