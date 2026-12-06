// src/core/files.ts
/** A file name the trainer accepts: Latin letters, digits, dot, dash and underscore; not `.git`. */
var FILE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,39}$|^\.gitignore$/;
var isFileName = (name) => FILE_NAME.test(name) && name !== ".git";
var MAX_FILE_LENGTH = 4e3;
var MAX_FILES = 30;
var withFile = (files, path, content) => ({
	...files,
	[path]: content
});
var withoutFile = (files, path) => {
	const { [path]: _gone, ...rest } = files;
	return rest;
};
var fileNames = (files) => Object.keys(files).sort((a, b) => a.localeCompare(b));
var sameFiles = (a, b) => {
	const names = fileNames(a);
	return names.length === fileNames(b).length && names.every((n) => b[n] === a[n]);
};
/** Names that differ between two snapshots: added, changed or removed. */
var changedNames = (from, to) => [.../* @__PURE__ */ new Set([...Object.keys(from), ...Object.keys(to)])].filter((n) => from[n] !== to[n]).sort((a, b) => a.localeCompare(b));
var CONFLICT_START = "<<<<<<<";
var CONFLICT_MIDDLE = "=======";
var CONFLICT_END = ">>>>>>>";
var hasConflictMarks = (text) => text.split("\n").some((line) => line.startsWith("<<<<<<<") || line.startsWith(">>>>>>>") || line === "=======");
// src/core/diff.ts
var lines = (text) => text === void 0 || text === "" ? [] : text.split("\n");
/** Line diff by the longest common subsequence. Files in the trainer are short, so the simple table is enough. */
var diffLines = (before, after) => {
	const a = lines(before);
	const b = lines(after);
	const table = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
	for (let i = a.length - 1; i >= 0; i--) {
		const row = table[i];
		const below = table[i + 1];
		if (row === void 0 || below === void 0) continue;
		for (let j = b.length - 1; j >= 0; j--) row[j] = a[i] === b[j] ? (below[j + 1] ?? 0) + 1 : Math.max(below[j] ?? 0, row[j + 1] ?? 0);
	}
	const out = [];
	let i = 0;
	let j = 0;
	while (i < a.length || j < b.length) {
		const x = a[i];
		const y = b[j];
		if (x !== void 0 && y !== void 0 && x === y) {
			out.push({
				kind: "same",
				text: x
			});
			i++;
			j++;
		} else if (x !== void 0 && (y === void 0 || (table[i + 1]?.[j] ?? 0) >= (table[i]?.[j + 1] ?? 0))) {
			out.push({
				kind: "del",
				text: x
			});
			i++;
		} else if (y !== void 0) {
			out.push({
				kind: "add",
				text: y
			});
			j++;
		}
	}
	return out;
};
// src/core/repo.ts
var DEFAULT_BRANCH = "main";
var REMOTE_NAME = "origin";
var emptyRepo = {
	commits: {},
	branches: {},
	head: DEFAULT_BRANCH,
	index: {},
	merging: null,
	remote: null,
	tracking: {},
	upstream: []
};
/** FNV-1a: a short, stable hex id for a commit. */
var shortHash = (text) => {
	let h = 2166136261;
	for (const ch of text) {
		h ^= ch.codePointAt(0) ?? 0;
		h = Math.imul(h, 16777619) >>> 0;
	}
	return h.toString(16).padStart(8, "0").slice(0, 7);
};
var makeCommit = (seq, parents, message, author, tree) => ({
	id: shortHash(`${seq}|${parents.join(",")}|${author}|${message}`),
	parents,
	message,
	author,
	tree,
	seq
});
var headId = (repo) => repo.branches[repo.head];
var headTree = (repo) => {
	const id = headId(repo);
	return id === void 0 ? {} : repo.commits[id]?.tree ?? {};
};
/** The commit and every commit before it. */
var ancestors = (commits, id) => {
	const seen = /* @__PURE__ */ new Set();
	const todo = [id];
	while (todo.length > 0) {
		const next = todo.pop();
		if (next === void 0 || seen.has(next)) continue;
		const commit = commits[next];
		if (commit === void 0) continue;
		seen.add(next);
		todo.push(...commit.parents);
	}
	return seen;
};
/** True when `a` is `b` or comes before it. */
var isAncestor = (commits, a, b) => ancestors(commits, b).has(a);
/** The newest commit that both histories share. */
var mergeBase = (commits, a, b) => {
	const ofB = ancestors(commits, b);
	return [...ancestors(commits, a)].filter((id) => ofB.has(id)).sort((x, y) => (commits[y]?.seq ?? 0) - (commits[x]?.seq ?? 0))[0];
};
/** Commits of a history, newest first. */
var historyOf = (commits, tips) => {
	return [...new Set(tips.flatMap((t) => [...ancestors(commits, t)]))].flatMap((id) => commits[id] ?? []).sort((a, b) => b.seq - a.seq);
};
/** Commits of `from` and all before it, added to `into`. */
var copyHistory = (into, from, tip) => {
	const added = [...ancestors(from, tip)].flatMap((id) => from[id] ?? []);
	return {
		...into,
		...Object.fromEntries(added.map((c) => [c.id, c]))
	};
};
var conflictText = (ours, theirs, branch) => [
	`${CONFLICT_START} HEAD`,
	ours,
	CONFLICT_MIDDLE,
	theirs,
	`${CONFLICT_END} ${branch}`
].join("\n");
/**
* Three-way merge of whole files: a file changed on one side takes that change; a file changed on both sides in
* different ways is a conflict with both texts between the marks. Real git merges by lines; for the trainer a whole
* file is enough and easy to read.
*/
var mergeTrees = (base, ours, theirs, branch) => {
	const names = [.../* @__PURE__ */ new Set([
		...Object.keys(base),
		...Object.keys(ours),
		...Object.keys(theirs)
	])].sort((a, b) => a.localeCompare(b));
	const entries = [];
	const conflicts = [];
	for (const name of names) {
		const b = base[name];
		const o = ours[name];
		const t = theirs[name];
		if (o === t || t === b) {
			if (o !== void 0) entries.push([name, o]);
		} else if (o === b) {
			if (t !== void 0) entries.push([name, t]);
		} else {
			conflicts.push(name);
			entries.push([name, conflictText(o ?? "", t ?? "", branch)]);
		}
	}
	return {
		tree: Object.fromEntries(entries),
		conflicts
	};
};
// src/core/world.ts
var DEFAULT_AUTHOR = "Учень";
var FOLDER = "proekt";
var emptyWorld = {
	work: {},
	repo: null,
	servers: {},
	seq: 0,
	author: DEFAULT_AUTHOR,
	history: []
};
var line = (kind, text) => ({
	kind,
	text
});
var outLines = (...texts) => texts.map((t) => line("out", t));
/** The world did not change; the terminal shows lines. */
var say = (world, ...lines) => ({
	world,
	out: lines
});
var fail = (world, text, tip) => ({
	world,
	out: tip === void 0 ? [line("err", text)] : [line("err", text), line("tip", tip)]
});
var withRepo = (world, repo) => ({
	...world,
	repo
});
// src/core/git-local.ts
var changes = (from, to) => changedNames(from, to).map((name) => ({
	name,
	kind: from[name] === void 0 ? "new" : to[name] === void 0 ? "removed" : "changed"
}));
var statusOf = (work, repo) => {
	const conflicts = repo.merging?.conflicts ?? [];
	const tracked = changes(repo.index, work).filter((c) => c.kind !== "new" && !conflicts.includes(c.name));
	return {
		staged: changes(headTree(repo), repo.index).filter((c) => !conflicts.includes(c.name)),
		unstaged: tracked,
		untracked: fileNames(work).filter((n) => repo.index[n] === void 0),
		conflicts
	};
};
var isClean = (s) => s.staged.length + s.unstaged.length + s.untracked.length + s.conflicts.length === 0;
var KIND_WORD = {
	new: "новий файл:",
	changed: "змінено:   ",
	removed: "видалено:  "
};
var needRepo = (world) => fail(world, "fatal: тут немає репозиторію git (папки .git).", "Спершу створи репозиторій: git init");
var gitInit = (world) => {
	if (world.repo !== null) return say(world, line("out", `Репозиторій у ~/${FOLDER}/.git/ уже є: git init нічого не змінив.`));
	return {
		world: withRepo(world, emptyRepo),
		out: [line("ok", `Створено порожній репозиторій git у ~/${FOLDER}/.git/`), line("tip", "Тепер git стежить за цією папкою. Подивись стан: git status")]
	};
};
var gitStatus = (world, repo) => {
	const s = statusOf(world.work, repo);
	const out = [line("out", `На гілці ${repo.head}`)];
	if (headId(repo) === void 0) out.push(line("out", ""), line("out", "Ще немає комітів"));
	if (repo.merging !== null) out.push(line("err", `Триває злиття гілки ${repo.merging.branch}. Виправ конфлікти, тоді git add і git commit.`));
	const section = (title, tip, items, kind) => {
		if (items.length === 0) return;
		out.push(line("out", ""), line("out", title), line("tip", `  (${tip})`), ...items.map((i) => line(kind, `\t${i}`)));
	};
	section("Зміни, готові до коміту:", "git restore --staged <файл>, щоб прибрати зі сцени", s.staged.map((c) => `${KIND_WORD[c.kind]} ${c.name}`), "add");
	section("Конфлікти злиття:", "виправ файл, тоді git add <файл>", s.conflicts.map((n) => `змінено в обох: ${n}`), "del");
	section("Зміни, не додані до коміту:", "git add <файл>, щоб додати; git restore <файл>, щоб скасувати", s.unstaged.map((c) => `${KIND_WORD[c.kind]} ${c.name}`), "del");
	section("Невідстежувані файли:", "git add <файл>, щоб git почав їх відстежувати", s.untracked, "del");
	if (isClean(s)) out.push(line("out", ""), line("out", "Нічого комітити, робоча папка чиста"));
	else if (s.staged.length === 0 && s.conflicts.length === 0) out.push(line("out", ""), line("out", "Нічого не додано до коміту (використай git add)"));
	return say(world, ...out);
};
var addOne = (world, repo, name) => {
	const text = world.work[name];
	if (text === void 0 && repo.index[name] === void 0) return `fatal: файл «${name}» не знайдено`;
	const conflicts = repo.merging?.conflicts ?? [];
	if (conflicts.includes(name) && text !== void 0 && hasConflictMarks(text)) return `У файлі «${name}» ще є позначки конфлікту (<<<<<<<, =======, >>>>>>>). Відкрий файл, залиш потрібний текст і прибери позначки.`;
	const index = text === void 0 ? withoutFile(repo.index, name) : withFile(repo.index, name, text);
	const merging = repo.merging === null ? null : {
		...repo.merging,
		conflicts: conflicts.filter((c) => c !== name)
	};
	return {
		...repo,
		index,
		merging
	};
};
var gitAdd = (world, repo, args) => {
	if (args.length === 0) return fail(world, "Нічого не вказано, нічого не додано.", "Напиши, що додати: git add <файл> або git add . (усі файли)");
	const names = args.some((a) => a === "." || a === "-A" || a === "--all" || a === "*") ? [.../* @__PURE__ */ new Set([...Object.keys(world.work), ...Object.keys(repo.index)])].sort((a, b) => a.localeCompare(b)) : args;
	let next = repo;
	for (const name of names) {
		const added = addOne(world, next, name);
		if (typeof added === "string") return fail(world, added);
		next = added;
	}
	const staged = statusOf(world.work, next).staged.length;
	return {
		world: withRepo(world, next),
		out: staged > 0 ? [line("tip", `На сцені (готово до коміту): ${staged}. Збережи: git commit -m "що змінилося"`)] : []
	};
};
var MESSAGE_FLAGS = [
	"-m",
	"-am",
	"-a"
];
var gitCommit = (world, repo, args) => {
	const unknown = args.find((a) => a.startsWith("-") && !MESSAGE_FLAGS.includes(a));
	if (unknown !== void 0) return fail(world, `Тренажер не знає параметра ${unknown}.`, "Збережи так: git commit -m \"що змінилося\"");
	const at = args.findIndex((a) => a === "-m" || a === "-am");
	const message = at === -1 ? void 0 : args[at + 1];
	if (message === void 0 || message.trim() === "") return fail(world, "Потрібне повідомлення коміту.", "Напиши, що змінилося: git commit -m \"Додав вірш\"");
	const withAll = args.includes("-a") || args.includes("-am");
	const tracked = Object.keys(repo.index);
	const index = withAll ? Object.fromEntries(tracked.flatMap((n) => world.work[n] === void 0 ? [] : [[n, world.work[n]]])) : repo.index;
	const merging = repo.merging;
	if (merging !== null && merging.conflicts.length > 0) return fail(world, `Ще є конфлікти: ${merging.conflicts.join(", ")}.`, "Виправ кожен файл і додай його: git add <файл>");
	if (merging === null && sameFiles(index, headTree(repo))) {
		const s = statusOf(world.work, repo);
		const tip = s.untracked.length + s.unstaged.length > 0 ? "Спершу поклади зміни на сцену: git add <файл>" : "Зміни файл, а тоді комітни.";
		return fail(world, `На гілці ${repo.head}: нічого комітити.`, tip);
	}
	const parent = headId(repo);
	const parents = [...parent === void 0 ? [] : [parent], ...merging === null ? [] : [merging.theirs]];
	const commit = makeCommit(world.seq + 1, parents, message.trim(), world.author, index);
	const changed = changedNames(headTree(repo), index).length;
	return {
		world: {
			...withRepo(world, {
				...repo,
				index,
				merging: null,
				commits: {
					...repo.commits,
					[commit.id]: commit
				},
				branches: {
					...repo.branches,
					[repo.head]: commit.id
				}
			}),
			seq: world.seq + 1
		},
		out: [line("ok", `[${repo.head}${parent === void 0 ? " (перший коміт)" : ""} ${commit.id}] ${commit.message}`), line("out", ` змінено файлів: ${changed}`)]
	};
};
var refsAt = (repo, id) => {
	const names = [...Object.entries(repo.branches).filter(([, at]) => at === id).map(([b]) => b === repo.head ? `HEAD -> ${b}` : b), ...Object.entries(repo.tracking).filter(([, at]) => at === id).map(([b]) => `${repo.remote?.name ?? "origin"}/${b}`)];
	return names.length === 0 ? "" : ` (${names.join(", ")})`;
};
var gitLog = (world, repo, args) => {
	const tip = headId(repo);
	if (tip === void 0) return fail(world, `fatal: на гілці ${repo.head} ще немає комітів`, "Зроби перший коміт: git add . і git commit -m \"...\"");
	const tips = args.includes("--all") ? [...Object.values(repo.branches), ...Object.values(repo.tracking)] : [tip];
	const list = historyOf(repo.commits, tips);
	if (args.includes("--oneline")) return say(world, ...list.map((c) => line("out", `${c.id}${refsAt(repo, c.id)} ${c.message}`)));
	return say(world, ...list.flatMap((c) => [
		line("ok", `commit ${c.id}${refsAt(repo, c.id)}`),
		...c.parents.length > 1 ? [line("out", `Злиття: ${c.parents.join(" ")}`)] : [],
		line("out", `Автор: ${c.author}`),
		line("out", ""),
		line("out", `    ${c.message}`),
		line("out", "")
	]));
};
var fileDiff = (name, before, after) => [
	line("out", `diff --git a/${name} b/${name}`),
	line("del", before === void 0 ? "--- /dev/null" : `--- a/${name}`),
	line("add", after === void 0 ? "+++ /dev/null" : `+++ b/${name}`),
	...diffLines(before, after).map((d) => line(d.kind === "same" ? "out" : d.kind, `${d.kind === "add" ? "+" : d.kind === "del" ? "-" : " "}${d.text}`))
];
var gitDiff = (world, repo, args) => {
	const staged = args.includes("--staged") || args.includes("--cached");
	const only = args.filter((a) => !a.startsWith("-"));
	const [from, to] = staged ? [headTree(repo), repo.index] : [repo.index, Object.fromEntries(Object.keys(repo.index).flatMap((n) => world.work[n] === void 0 ? [] : [[n, world.work[n]]]))];
	const names = changedNames(from, to).filter((n) => only.length === 0 || only.includes(n));
	if (names.length === 0) return say(world, line("tip", staged ? "На сцені немає змін." : "Відстежувані файли не змінено (або зміни вже на сцені: git diff --staged)."));
	return say(world, ...names.flatMap((n) => fileDiff(n, from[n], to[n])));
};
var gitRestore = (world, repo, args) => {
	const staged = args.includes("--staged");
	const names = args.filter((a) => !a.startsWith("-") && a !== "--");
	if (names.length === 0) return fail(world, "Вкажи файл: git restore <файл>");
	let work = world.work;
	let index = repo.index;
	for (const name of names) if (staged) {
		const before = headTree(repo)[name];
		if (before === void 0 && index[name] === void 0) return fail(world, `fatal: файл «${name}» не відомий git`);
		index = before === void 0 ? withoutFile(index, name) : withFile(index, name, before);
	} else {
		const saved = index[name];
		if (saved === void 0) return fail(world, `fatal: файл «${name}» git не відстежує, його нема з чого відновити`);
		work = withFile(work, name, saved);
	}
	return {
		world: {
			...world,
			work,
			repo: {
				...repo,
				index
			}
		},
		out: [line("ok", staged ? "Файли знято зі сцени, зміни лишилися в папці." : "Зміни скасовано: файли такі, як у збереженій версії.")]
	};
};
var gitConfig = (world, args) => {
	const [key, value] = args.filter((a) => a !== "--global");
	if (key === "user.name" && value === void 0) return say(world, ...outLines(world.author));
	if (key === "user.name" && value !== void 0 && value.trim() !== "") return {
		world: {
			...world,
			author: value.trim().slice(0, 40)
		},
		out: []
	};
	if (key === "user.email") return say(world);
	return fail(world, "Тренажер знає лише git config user.name \"Твоє ім'я\".");
};
// src/core/git-branch.ts
var BRANCH_NAME = /^[a-z0-9][a-z0-9._/-]{0,29}$/i;
var noCommits = (world, repo) => fail(world, `fatal: на гілці ${repo.head} ще немає комітів.`, "Гілка починається від коміту. Спершу зроби перший коміт: git add . і git commit -m \"...\"");
var createBranch = (world, repo, name) => {
	const at = headId(repo);
	if (at === void 0) return noCommits(world, repo);
	if (!BRANCH_NAME.test(name) || name.includes("..") || name.endsWith("/")) return fail(world, `fatal: «${name}» — недопустима назва гілки.`, "Назва гілки — латинські літери, цифри, дефіс: git branch nova-ideia");
	if (repo.branches[name] !== void 0) return fail(world, `fatal: гілка «${name}» уже існує.`);
	return {
		...repo,
		branches: {
			...repo.branches,
			[name]: at
		}
	};
};
var isStep = (value) => "out" in value;
var listBranches = (world, repo, all) => {
	const names = Object.keys(repo.branches).sort((a, b) => a.localeCompare(b));
	if (names.length === 0) return say(world, line("tip", "Гілок ще немає: гілка main з'явиться після першого коміту."));
	const remote = all ? Object.keys(repo.tracking).map((b) => line("err", `  remotes/${repo.remote?.name ?? "origin"}/${b}`)) : [];
	return say(world, ...names.map((n) => n === repo.head ? line("ok", `* ${n}`) : line("out", `  ${n}`)), ...remote);
};
var deleteBranch = (world, repo, name, force) => {
	const at = repo.branches[name];
	if (at === void 0) return fail(world, `error: гілку «${name}» не знайдено.`);
	if (name === repo.head) return fail(world, `error: не можна видалити гілку «${name}», на якій ти зараз.`, "Спершу перейди на іншу: git switch main");
	const head = headId(repo);
	if (!force && (head === void 0 || !isAncestor(repo.commits, at, head))) return fail(world, `error: гілка «${name}» ще не злита.`, `Її коміти загубляться. Спершу злий її (git merge ${name}) або видали примусово: git branch -D ${name}`);
	const { [name]: _gone, ...branches } = repo.branches;
	return {
		world: withRepo(world, {
			...repo,
			branches
		}),
		out: [line("ok", `Видалено гілку ${name} (була ${at}).`)]
	};
};
var gitBranch = (world, repo, args) => {
	const [first, second] = args;
	if (first === void 0 || first === "--list") return listBranches(world, repo, false);
	if (first === "-a" || first === "--all") return listBranches(world, repo, true);
	if (first === "-d" || first === "-D" || first === "--delete") {
		if (second === void 0) return fail(world, "Вкажи гілку: git branch -d <назва>");
		return deleteBranch(world, repo, second, first === "-D");
	}
	if (first.startsWith("-")) return fail(world, `Тренажер не знає параметра ${first}.`);
	const made = createBranch(world, repo, first);
	if (isStep(made)) return made;
	return {
		world: withRepo(world, made),
		out: [line("tip", `Гілку ${first} створено. Перейди на неї: git switch ${first}`)]
	};
};
/** Changes in the folder go with the student to the other branch only when the other branch has the same files there. */
var moveTo = (world, repo, name) => {
	if (repo.merging !== null) return fail(world, "Спершу заверши злиття: виправ конфлікти, git add і git commit.");
	const target = repo.branches[name];
	if (target === void 0) {
		const tracked = repo.tracking[name];
		if (tracked === void 0) return fail(world, `fatal: гілку «${name}» не знайдено.`, `Подивись список: git branch. Нова гілка: git switch -c ${name}`);
		return moveTo(world, {
			...repo,
			branches: {
				...repo.branches,
				[name]: tracked
			},
			upstream: [...repo.upstream, name]
		}, name);
	}
	if (name === repo.head) return say(world, line("out", `Ти вже на гілці ${name}.`));
	const from = headTree(repo);
	const to = repo.commits[target]?.tree ?? {};
	const s = statusOf(world.work, repo);
	const dirty = [...s.staged.map((c) => c.name), ...s.unstaged.map((c) => c.name)];
	const blocked = dirty.filter((n) => from[n] !== to[n]);
	if (blocked.length > 0) return fail(world, `error: незбережені зміни в ${blocked.join(", ")} загубилися б під час переходу.`, "Спершу збережи їх комітом (git add і git commit -m \"...\") або скасуй: git restore <файл>");
	const keep = (n) => dirty.includes(n) || s.untracked.includes(n);
	const work = Object.fromEntries([...Object.entries(to).filter(([n]) => !keep(n)), ...Object.entries(world.work).filter(([n]) => keep(n))]);
	const index = Object.fromEntries([...Object.entries(to).filter(([n]) => !dirty.includes(n)), ...Object.entries(repo.index).filter(([n]) => dirty.includes(n))]);
	const changed = changedNames(from, to).length;
	const out = [line("ok", `Перейшов на гілку «${name}»`)];
	if (changed > 0) out.push(line("tip", `Файли в папці тепер такі, як на гілці ${name} (різних файлів: ${changed}).`));
	return {
		world: {
			...world,
			work,
			repo: {
				...repo,
				head: name,
				index
			}
		},
		out
	};
};
var gitSwitch = (world, repo, args) => {
	const create = args.find((a) => a === "-c" || a === "-b" || a === "--create");
	const name = args.find((a) => !a.startsWith("-"));
	if (name === void 0) return fail(world, "Вкажи гілку: git switch <назва>");
	if (create === void 0) return moveTo(world, repo, name);
	const made = createBranch(world, repo, name);
	if (isStep(made)) return made;
	return moveTo(world, made, name);
};
var abortMerge = (world, repo) => {
	if (repo.merging === null) return fail(world, "fatal: зараз немає злиття, яке можна скасувати.");
	const tree = headTree(repo);
	return {
		world: {
			...world,
			work: tree,
			repo: {
				...repo,
				index: tree,
				merging: null
			}
		},
		out: [line("ok", "Злиття скасовано: усе як до git merge.")]
	};
};
/** A branch name or a server branch (`origin/main`): the commit id. */
var resolveRef = (repo, ref) => {
	const local = repo.branches[ref];
	if (local !== void 0) return local;
	const prefix = `${repo.remote?.name ?? "origin"}/`;
	return ref.startsWith(prefix) ? repo.tracking[ref.slice(prefix.length)] : void 0;
};
/** Merge a commit into the current branch: fast-forward, a merge commit, or a stop on a conflict. */
var mergeInto = (world, repo, theirs, label) => {
	const ours = headId(repo);
	if (ours === void 0) return noCommits(world, repo);
	if (isAncestor(repo.commits, theirs, ours)) return say(world, line("out", "Уже актуально: усі коміти цієї гілки вже є тут."));
	if (isAncestor(repo.commits, ours, theirs)) {
		const tree = repo.commits[theirs]?.tree ?? {};
		return {
			world: {
				...world,
				work: tree,
				repo: {
					...repo,
					index: tree,
					branches: {
						...repo.branches,
						[repo.head]: theirs
					}
				}
			},
			out: [
				line("out", `Оновлення ${ours}..${theirs}`),
				line("ok", "Перемотування вперед (fast-forward)"),
				line("tip", `Гілка ${repo.head} просто «доїхала» до останнього коміту ${label}.`)
			]
		};
	}
	const base = mergeBase(repo.commits, ours, theirs);
	const merged = mergeTrees(base === void 0 ? {} : repo.commits[base]?.tree ?? {}, headTree(repo), repo.commits[theirs]?.tree ?? {}, label);
	if (merged.conflicts.length > 0) {
		const clean = Object.fromEntries(Object.entries(merged.tree).filter(([n]) => !merged.conflicts.includes(n)));
		return {
			world: {
				...world,
				work: merged.tree,
				repo: {
					...repo,
					index: {
						...headTree(repo),
						...clean
					},
					merging: {
						branch: label,
						theirs,
						conflicts: merged.conflicts
					}
				}
			},
			out: [
				...merged.conflicts.map((n) => line("err", `КОНФЛІКТ: файл ${n} змінено в обох гілках.`)),
				line("err", "Автоматичне злиття не вдалося. Виправ конфлікти й комітни результат."),
				line("tip", "Відкрий файл: між <<<<<<< і ======= — твоя версія, між ======= і >>>>>>> — інша. Залиш потрібне, прибери позначки, тоді git add <файл> і git commit -m \"...\"")
			]
		};
	}
	const commit = makeCommit(world.seq + 1, [ours, theirs], `Злиття ${label}`, world.author, merged.tree);
	return {
		world: {
			...world,
			seq: world.seq + 1,
			work: merged.tree,
			repo: {
				...repo,
				index: merged.tree,
				commits: {
					...repo.commits,
					[commit.id]: commit
				},
				branches: {
					...repo.branches,
					[repo.head]: commit.id
				}
			}
		},
		out: [line("ok", `Злиття зроблено: новий коміт ${commit.id} «${commit.message}» має двох батьків.`)]
	};
};
var gitMerge = (world, repo, args) => {
	if (args.includes("--abort")) return abortMerge(world, repo);
	const ref = args.find((a) => !a.startsWith("-"));
	if (ref === void 0) return fail(world, "Вкажи гілку, яку зливаєш: git merge <назва>");
	if (repo.merging !== null) return fail(world, "Попереднє злиття ще не завершене.", "Виправ конфлікти, git add і git commit, або скасуй: git merge --abort");
	const theirs = resolveRef(repo, ref);
	if (theirs === void 0) return fail(world, `merge: «${ref}» — такої гілки немає.`, "Подивись список гілок: git branch");
	if (ref === repo.head) return say(world, line("out", "Уже актуально: гілку не зливають саму з собою."));
	if (!isClean({
		...statusOf(world.work, repo),
		untracked: []
	})) return fail(world, "error: є незбережені зміни, злиття їх зіпсувало б.", "Спершу комітни зміни або скасуй їх: git restore <файл>");
	return mergeInto(world, repo, theirs, ref);
};
// src/core/git-remote.ts
var noRemote = (world) => fail(world, `fatal: «${REMOTE_NAME}» не схоже на віддалений репозиторій.`, "Спершу підключи сервер: git remote add origin <адреса>");
var serverOf = (world, repo) => repo.remote === null ? void 0 : world.servers[repo.remote.url];
var notFound = (world, url) => fail(world, `fatal: репозиторій «${url}» не знайдено.`, "Перевір адресу: її видно в завданні.");
var gitRemote = (world, repo, args) => {
	const [first, name, url] = args;
	if (first === void 0 || first === "-v") {
		if (repo.remote === null) return say(world, line("tip", "Віддалених репозиторіїв ще немає. Підключи: git remote add origin <адреса>"));
		const { name: n, url: u } = repo.remote;
		return say(world, ...first === "-v" ? [line("out", `${n}\t${u} (fetch)`), line("out", `${n}\t${u} (push)`)] : [line("out", n)]);
	}
	if (first !== "add") return fail(world, `Тренажер знає git remote, git remote -v і git remote add.`);
	if (name === void 0 || url === void 0) return fail(world, "Потрібні назва й адреса: git remote add origin <адреса>");
	if (name !== "origin") return fail(world, `У тренажері сервер називається ${REMOTE_NAME}.`, `git remote add ${REMOTE_NAME} ${url}`);
	if (repo.remote !== null) return fail(world, `error: віддалений репозиторій ${REMOTE_NAME} уже є.`, "Подивись: git remote -v");
	return {
		world: withRepo(world, {
			...repo,
			remote: {
				name,
				url
			}
		}),
		out: [line("ok", `Підключено сервер ${name} → ${url}`), line("tip", "Відправ гілку на сервер: git push -u origin main")]
	};
};
var defaultBranchOf = (server) => server.branches["main"] !== void 0 ? DEFAULT_BRANCH : Object.keys(server.branches)[0];
var gitClone = (world, args) => {
	const url = args.find((a) => !a.startsWith("-"));
	if (url === void 0) return fail(world, "Вкажи адресу: git clone <адреса>");
	if (world.repo !== null || fileNames(world.work).length > 0) return fail(world, `fatal: папка ~/${FOLDER} не порожня, клонувати сюди не можна.`);
	const server = world.servers[url];
	if (server === void 0) return notFound(world, url);
	const branch = defaultBranchOf(server);
	const tip = branch === void 0 ? void 0 : server.branches[branch];
	if (branch === void 0 || tip === void 0) return fail(world, "warning: репозиторій на сервері порожній, нема чого клонувати.");
	const tree = server.commits[tip]?.tree ?? {};
	const repo = {
		...emptyRepo,
		commits: server.commits,
		branches: { [branch]: tip },
		head: branch,
		index: tree,
		remote: {
			name: REMOTE_NAME,
			url
		},
		tracking: server.branches,
		upstream: [branch]
	};
	return {
		world: {
			...world,
			repo,
			work: tree
		},
		out: [
			line("out", `Клонування в «${FOLDER}»...`),
			line("out", `Отримано комітів: ${ancestors(server.commits, tip).size}, файлів: ${fileNames(tree).length}.`),
			line("ok", "Готово! У папці копія проєкту з усією історією."),
			line("tip", "Подивись історію: git log --oneline")
		]
	};
};
var fetchInto = (repo, server) => ({
	...repo,
	commits: Object.values(server.branches).reduce((all, tip) => copyHistory(all, server.commits, tip), repo.commits),
	tracking: server.branches
});
var gitFetch = (world, repo) => {
	const server = serverOf(world, repo);
	if (repo.remote === null) return noRemote(world);
	if (server === void 0) return notFound(world, repo.remote.url);
	const next = fetchInto(repo, server);
	const fresh = Object.entries(server.branches).filter(([b, id]) => repo.tracking[b] !== id);
	if (fresh.length === 0) return {
		world: withRepo(world, next),
		out: [line("out", "Нових змін на сервері немає.")]
	};
	return {
		world: withRepo(world, next),
		out: [...fresh.map(([b, id]) => line("out", ` ${repo.tracking[b] ?? "(нова)"}..${id}  ${b} -> ${REMOTE_NAME}/${b}`)), line("tip", `Коміти отримано, але твоя гілка ще стара. Злий їх: git merge ${REMOTE_NAME}/${repo.head} (або одразу git pull)`)]
	};
};
var gitPull = (world, repo) => {
	const server = serverOf(world, repo);
	if (repo.remote === null) return noRemote(world);
	if (server === void 0) return notFound(world, repo.remote.url);
	if (!repo.upstream.includes(repo.head)) return fail(world, `Гілка ${repo.head} ще не пов'язана з гілкою на сервері.`, `Спершу відправ її: git push -u ${REMOTE_NAME} ${repo.head}`);
	const s = statusOf(world.work, repo);
	if (s.staged.length + s.unstaged.length > 0) return fail(world, "error: є незбережені зміни, pull їх зіпсував би.", "Спершу комітни або скасуй зміни.");
	const fetched = fetchInto(repo, server);
	const theirs = server.branches[repo.head];
	if (theirs === void 0) return fail(world, `На сервері немає гілки ${repo.head}.`);
	const merged = mergeInto(world, fetched, theirs, `${REMOTE_NAME}/${repo.head}`);
	return merged.world === world ? {
		world: withRepo(world, fetched),
		out: merged.out
	} : merged;
};
var pushTarget = (repo, args) => {
	const setUpstream = args.includes("-u") || args.includes("--set-upstream");
	const [remote, branch] = args.filter((a) => !a.startsWith("-"));
	if (remote !== void 0 && remote !== "origin") return `fatal: «${remote}» не схоже на віддалений репозиторій. Сервер називається ${REMOTE_NAME}.`;
	if (branch !== void 0) return {
		branch,
		setUpstream
	};
	if (remote === void 0 && !setUpstream && !repo.upstream.includes(repo.head)) return `fatal: гілка ${repo.head} не має гілки на сервері. Відправ її вперше так: git push -u ${REMOTE_NAME} ${repo.head}`;
	return {
		branch: repo.head,
		setUpstream
	};
};
var gitPush = (world, repo, args) => {
	const server = serverOf(world, repo);
	if (repo.remote === null) return noRemote(world);
	if (server === void 0) return notFound(world, repo.remote.url);
	const target = pushTarget(repo, args);
	if (typeof target === "string") return fail(world, target);
	const { branch, setUpstream } = target;
	const local = repo.branches[branch];
	if (local === void 0) return fail(world, `error: гілки ${branch} немає${headId(repo) === void 0 ? ": спершу зроби коміт" : ""}.`);
	const upstream = setUpstream && !repo.upstream.includes(branch) ? [...repo.upstream, branch] : repo.upstream;
	const there = server.branches[branch];
	if (there === local) return {
		world: withRepo(world, {
			...repo,
			upstream
		}),
		out: [line("out", "Усе актуально: сервер уже має ці коміти.")]
	};
	if (there !== void 0 && !isAncestor(repo.commits, there, local)) return fail(world, `! [відхилено]  ${branch} -> ${branch} (на сервері є коміти, яких у тебе немає)`, "Хтось уже відправив свої зміни. Спершу забери їх: git pull, а тоді знову git push");
	const nextServer = {
		...server,
		commits: copyHistory(server.commits, repo.commits, local),
		branches: {
			...server.branches,
			[branch]: local
		}
	};
	return {
		world: {
			...world,
			repo: {
				...repo,
				upstream,
				tracking: {
					...repo.tracking,
					[branch]: local
				}
			},
			servers: {
				...world.servers,
				[server.url]: nextServer
			}
		},
		out: [
			line("out", `До ${server.url}`),
			line("ok", there === void 0 ? ` * [нова гілка]  ${branch} -> ${branch}` : `   ${there}..${local}  ${branch} -> ${branch}`),
			...setUpstream ? [line("tip", `Гілку ${branch} пов'язано з ${REMOTE_NAME}/${branch}: далі досить git push і git pull.`)] : []
		]
	};
};
// src/core/commands.ts
var MAX_COMMAND_LENGTH = 300;
/** Splits a command line into words. Text in "…", '…' or «…» is one word; `>` and `>>` are words of their own. */
var tokenize = (input) => {
	const words = [];
	let word = "";
	let quote = null;
	let quoted = false;
	const flush = () => {
		if (word !== "" || quoted) words.push(word);
		word = "";
		quoted = false;
	};
	const closing = {
		"\"": "\"",
		"'": "'",
		"«": "»",
		"“": "”"
	};
	for (let i = 0; i < input.length; i++) {
		const ch = input.charAt(i);
		if (quote !== null) {
			if (ch === quote) quote = null;
			else word += ch;
		} else if (closing[ch] !== void 0) {
			quote = closing[ch] ?? null;
			quoted = true;
		} else if (ch === " " || ch === "	") flush();
		else if (ch === ">") {
			flush();
			if (input.charAt(i + 1) === ">") {
				words.push(">>");
				i++;
			} else words.push(">");
		} else word += ch;
	}
	flush();
	return words;
};
var HELP = [
	["git init", "створити репозиторій у папці"],
	["git status", "що змінилося і що готово до коміту"],
	["git add <файл>", "покласти зміни на сцену (git add . — усі)"],
	["git commit -m \"текст\"", "зберегти знімок проєкту"],
	["git log --oneline", "історія комітів"],
	["git diff", "що саме змінилося в рядках"],
	["git restore <файл>", "скасувати незбережені зміни файлу"],
	["git branch <назва>", "створити гілку (git branch — список)"],
	["git switch <назва>", "перейти на гілку (-c — створити й перейти)"],
	["git merge <назва>", "злити гілку в поточну"],
	["git clone <адреса>", "скопіювати проєкт із сервера"],
	["git remote add origin <адреса>", "підключити сервер"],
	["git push", "відправити коміти на сервер"],
	["git pull", "забрати нові коміти із сервера"],
	["ls · cat <файл>", "файли папки й текст файлу"],
	["echo \"текст\" > <файл>", "записати текст у файл (>> — дописати)"],
	["clear", "очистити термінал"]
];
var help = (world) => say(world, line("tip", "Команди тренажера:"), ...HELP.map(([cmd, what]) => line("out", `  ${cmd.padEnd(32)} ${what}`)));
var writeFile = (world, name, content) => {
	if (!isFileName(name)) return `Назва файлу «${name}» не підходить: латинські літери, цифри, крапка, дефіс.`;
	if (world.work[name] === void 0 && fileNames(world.work).length >= 30) return `У папці вже 30 файлів: це межа тренажера.`;
	if (content.length > 4e3) return "Файл завеликий для тренажера.";
	return {
		...world,
		work: withFile(world.work, name, content)
	};
};
var echo = (world, args) => {
	const at = args.findIndex((a) => a === ">" || a === ">>");
	const text = (at === -1 ? args : args.slice(0, at)).join(" ");
	if (at === -1) return say(world, ...outLines(text));
	const name = args[at + 1];
	if (name === void 0) return fail(world, "Після > потрібна назва файлу: echo \"текст\" > virsh.txt");
	const before = world.work[name];
	const next = writeFile(world, name, args[at] === ">>" && before !== void 0 && before !== "" ? `${before}\n${text}` : text);
	return typeof next === "string" ? fail(world, next) : {
		world: next,
		out: []
	};
};
var shell = (world, cmd, args) => {
	switch (cmd) {
		case "help":
		case "допомога": return help(world);
		case "pwd": return say(world, ...outLines(`/home/uchen/${FOLDER}`));
		case "ls": {
			const names = [...args.includes("-a") && world.repo !== null ? [".git"] : [], ...fileNames(world.work)];
			return say(world, ...names.length === 0 ? [line("tip", "(папка порожня)")] : outLines(names.join("   ")));
		}
		case "cat": {
			const name = args[0];
			if (name === void 0) return fail(world, "Вкажи файл: cat <файл>");
			const text = world.work[name];
			return text === void 0 ? fail(world, `cat: ${name}: немає такого файлу`) : say(world, ...outLines(...text.split("\n")));
		}
		case "echo": return echo(world, args);
		case "touch": {
			const name = args[0];
			if (name === void 0) return fail(world, "Вкажи файл: touch <файл>");
			if (world.work[name] !== void 0) return say(world);
			const next = writeFile(world, name, "");
			return typeof next === "string" ? fail(world, next) : {
				world: next,
				out: []
			};
		}
		case "rm": {
			const name = args.find((a) => !a.startsWith("-"));
			if (name === void 0 || world.work[name] === void 0) return fail(world, `rm: ${name ?? ""}: немає такого файлу`);
			return {
				world: {
					...world,
					work: withoutFile(world.work, name)
				},
				out: []
			};
		}
		default: return;
	}
};
var withRepoOnly = (world, run) => world.repo === null ? needRepo(world) : run(world.repo);
var git = (world, args) => {
	const [sub, ...rest] = args;
	switch (sub) {
		case void 0:
		case "help":
		case "--help": return help(world);
		case "init": return gitInit(world);
		case "clone": return gitClone(world, rest);
		case "config": return gitConfig(world, rest);
		case "status": return withRepoOnly(world, (r) => gitStatus(world, r));
		case "add": return withRepoOnly(world, (r) => gitAdd(world, r, rest));
		case "commit": return withRepoOnly(world, (r) => gitCommit(world, r, rest));
		case "log": return withRepoOnly(world, (r) => gitLog(world, r, rest));
		case "diff": return withRepoOnly(world, (r) => gitDiff(world, r, rest));
		case "restore": return withRepoOnly(world, (r) => gitRestore(world, r, rest));
		case "branch": return withRepoOnly(world, (r) => gitBranch(world, r, rest));
		case "switch": return withRepoOnly(world, (r) => gitSwitch(world, r, rest));
		case "checkout": return withRepoOnly(world, (r) => rest[0] === "--" ? gitRestore(world, r, rest.slice(1)) : gitSwitch(world, r, rest));
		case "merge": return withRepoOnly(world, (r) => gitMerge(world, r, rest));
		case "remote": return withRepoOnly(world, (r) => gitRemote(world, r, rest));
		case "fetch": return withRepoOnly(world, (r) => gitFetch(world, r));
		case "pull": return withRepoOnly(world, (r) => gitPull(world, r));
		case "push": return withRepoOnly(world, (r) => gitPush(world, r, rest));
		default: return fail(world, `git: «${sub}» — цієї команди тренажер не знає.`, "Список команд: help");
	}
};
/** Runs one command line. `clear` is the terminal's own job: here it does nothing. */
var runCommand = (world, input) => {
	const text = input.trim().slice(0, 300);
	if (text === "") return say(world);
	const logged = {
		...world,
		history: [...world.history, text]
	};
	const [cmd, ...args] = tokenize(text);
	if (cmd === void 0 || cmd === "clear") return say(logged);
	if (cmd === "git") return git(logged, args);
	return shell(logged, cmd, args) ?? fail(logged, `${cmd}: команду не знайдено.`, "Команди git починаються зі слова git. Список команд: help");
};
/** The file editor of the trainer saves a file (the same as `echo … > file`). */
var saveFile = (world, name, content) => {
	const next = writeFile(world, name, content);
	return typeof next === "string" ? fail(world, next) : {
		world: next,
		out: []
	};
};
var removeFile = (world, name) => world.work[name] === void 0 ? fail(world, `Файлу «${name}» немає.`) : {
	world: {
		...world,
		work: withoutFile(world.work, name)
	},
	out: []
};
// src/core/goals.ts
var tipTree = (repo, branch) => {
	const id = repo.branches[branch ?? repo.head];
	return id === void 0 ? void 0 : repo.commits[id]?.tree;
};
var sameCommand = (ran, command) => {
	const words = (s) => s.trim().split(/\s+/);
	const want = words(command);
	const got = words(ran);
	return want.every((w, i) => got[i] === w);
};
var checkRepo = (world, repo, goal) => {
	switch (goal.type) {
		case "repo": return true;
		case "ran": return world.history.some((h) => sameCommand(h, goal.command));
		case "committed": {
			const text = tipTree(repo, goal.branch)?.[goal.path];
			return text !== void 0 && (goal.contains === void 0 || text.toLowerCase().includes(goal.contains.toLowerCase()));
		}
		case "notCommitted": {
			const tree = tipTree(repo, goal.branch);
			return tree !== void 0 && tree[goal.path] === void 0;
		}
		case "clean": return headId(repo) !== void 0 && isClean(statusOf(world.work, repo));
		case "commits": {
			const id = repo.branches[goal.branch ?? repo.head];
			return id !== void 0 && ancestors(repo.commits, id).size >= goal.min;
		}
		case "branchExists": return repo.branches[goal.name] !== void 0;
		case "onBranch": return repo.head === goal.name;
		case "ahead": {
			const a = repo.branches[goal.branch];
			const b = repo.branches[goal.base];
			return a !== void 0 && b !== void 0 && !isAncestor(repo.commits, a, b);
		}
		case "merged": {
			const from = repo.branches[goal.from] ?? repo.tracking[goal.from];
			const into = repo.branches[goal.into];
			return from !== void 0 && into !== void 0 && isAncestor(repo.commits, from, into);
		}
		case "mergeCommit": {
			const id = repo.branches[goal.branch];
			return id !== void 0 && (repo.commits[id]?.parents.length ?? 0) > 1;
		}
		case "restored": {
			const saved = headTree(repo)[goal.path];
			return saved !== void 0 && world.work[goal.path] === saved;
		}
		case "uncommitted": {
			const saved = headTree(repo)[goal.path];
			return world.work[goal.path] !== void 0 && world.work[goal.path] !== saved;
		}
		case "lastCommitChanged": {
			const id = headId(repo);
			const commit = id === void 0 ? void 0 : repo.commits[id];
			if (commit === void 0) return false;
			const parent = commit.parents[0];
			const changed = changedNames(parent === void 0 ? {} : repo.commits[parent]?.tree ?? {}, commit.tree);
			return changed.length === goal.paths.length && goal.paths.every((p) => changed.includes(p));
		}
		case "noConflict": {
			const id = headId(repo);
			const commit = id === void 0 ? void 0 : repo.commits[id];
			return repo.merging === null && commit !== void 0 && commit.parents.length > 1 && [...Object.values(world.work), ...Object.values(commit.tree)].every((t) => !hasConflictMarks(t));
		}
		case "serverHas": {
			const server = repo.remote === null ? void 0 : world.servers[repo.remote.url];
			const tip = server?.branches[goal.branch];
			return tip !== void 0 && server?.commits[tip]?.tree[goal.path] !== void 0;
		}
		case "remote": return repo.remote !== null;
		case "pushed": {
			const local = repo.branches[goal.branch];
			const server = repo.remote === null ? void 0 : world.servers[repo.remote.url];
			return local !== void 0 && server?.branches[goal.branch] === local;
		}
		case "hasCommitBy": {
			const id = repo.branches[goal.branch];
			return id !== void 0 && [...ancestors(repo.commits, id)].some((c) => repo.commits[c]?.author === goal.author);
		}
	}
};
var checkGoal = (world, goal) => world.repo === null ? false : checkRepo(world, world.repo, goal);
var checkGoals = (world, goals) => goals.map((g) => ({
	text: g.text,
	hint: g.hint,
	ok: checkGoal(world, g)
}));
var allMet = (results) => results.length > 0 && results.every((r) => r.ok);
// src/core/graph.ts
/** Branch order for rows: the main branch first, then the others by their first own commit. */
var branchOrder = (refs) => {
	const local = Object.entries(refs.branches);
	const remote = Object.entries(refs.remote);
	const seq = (id) => refs.commits[id]?.seq ?? 0;
	return [...local.sort(([a, x], [b, y]) => a === "main" ? -1 : b === "main" ? 1 : seq(x) - seq(y)), ...remote];
};
/** Lays out the commits: columns by time, a row for each branch along its first parents. */
var layoutGraph = (refs) => {
	const list = [...historyOf(refs.commits, [...Object.values(refs.branches), ...Object.values(refs.remote)])].reverse();
	const col = new Map(list.map((c, i) => [c.id, i]));
	const row = /* @__PURE__ */ new Map();
	const rowNames = [];
	const claim = (name, tip) => {
		let id = tip;
		let claimed = false;
		while (id !== void 0 && !row.has(id)) {
			row.set(id, rowNames.length);
			claimed = true;
			id = refs.commits[id]?.parents[0];
		}
		if (claimed) rowNames.push(name);
	};
	for (const [name, tip] of branchOrder(refs)) claim(name, tip);
	for (const c of [...list].reverse()) if (!row.has(c.id)) claim("", c.id);
	const labels = (id) => [...Object.entries(refs.branches).filter(([, at]) => at === id).map(([b]) => ({
		text: b,
		kind: b === refs.head ? "head" : "branch"
	})), ...Object.entries(refs.remote).filter(([, at]) => at === id).map(([b]) => ({
		text: b,
		kind: "remote"
	}))];
	return {
		nodes: list.map((c) => ({
			id: c.id,
			message: c.message,
			author: c.author,
			col: col.get(c.id) ?? 0,
			row: row.get(c.id) ?? 0,
			merge: c.parents.length > 1,
			labels: labels(c.id)
		})),
		edges: list.flatMap((c) => c.parents.filter((p) => col.has(p)).map((p) => ({
			from: p,
			to: c.id
		}))),
		rows: Math.max(1, rowNames.length),
		rowNames
	};
};
// src/core/ops.ts
var applyOp = (world, op) => {
	switch (op.op) {
		case "cmd": return runCommand(world, op.line);
		case "write": return saveFile(world, op.path, op.content);
		case "remove": return removeFile(world, op.path);
	}
};
var classmateCommit = (world, server, author, files, message) => {
	const tip = server.branches[DEFAULT_BRANCH];
	const before = tip === void 0 ? {} : server.commits[tip]?.tree ?? {};
	const tree = Object.entries(files).reduce((t, [name, text]) => withFile(t, name, text), before);
	const commit = makeCommit(world.seq + 1, tip === void 0 ? [] : [tip], message, author, tree);
	const next = {
		...server,
		commits: {
			...server.commits,
			[commit.id]: commit
		},
		branches: {
			...server.branches,
			[DEFAULT_BRANCH]: commit.id
		}
	};
	return {
		...world,
		seq: world.seq + 1,
		servers: {
			...world.servers,
			[server.url]: next
		}
	};
};
var applySetup = (world, op) => {
	switch (op.op) {
		case "server": return {
			...world,
			servers: {
				...world.servers,
				[op.url]: {
					url: op.url,
					commits: {},
					branches: {}
				}
			}
		};
		case "classmate": {
			const server = world.servers[op.url];
			return server === void 0 ? world : classmateCommit(world, server, op.author, op.files, op.message);
		}
		default: return applyOp(world, op).world;
	}
};
/** The start of a scenario: its setup steps from an empty world. The student's command history starts empty. */
var buildWorld = (setup) => ({
	...setup.reduce(applySetup, emptyWorld),
	history: []
});
/** Runs the student's steps; the terminal shows each command and its output. */
var replay = (start, ops) => ops.reduce((acc, op) => {
	const step = applyOp(acc.world, op);
	const echo = op.op === "cmd" ? [{
		kind: "cmd",
		text: op.line
	}] : [];
	return {
		world: step.world,
		out: [
			...acc.out,
			...echo,
			...step.out
		]
	};
}, {
	world: start,
	out: []
});
var MAX_OPS = 500;
var isRecord = (value) => typeof value === "object" && value !== null;
var opOf = (value) => {
	if (!isRecord(value)) return void 0;
	const { op, line, path, content } = value;
	if (op === "cmd" && typeof line === "string") return {
		op,
		line
	};
	if (op === "write" && typeof path === "string" && typeof content === "string") return {
		op,
		path,
		content
	};
	if (op === "remove" && typeof path === "string") return {
		op,
		path
	};
};
/** Reads a saved log of steps; anything that is not a list of steps gives `undefined`. */
var parseOps = (value) => {
	if (!Array.isArray(value) || value.length > 500) return void 0;
	const ops = value.map(opOf);
	return ops.every((o) => o !== void 0) ? ops : void 0;
};
export { MAX_FILE_LENGTH as $, fail as A, headId as B, gitStatus as C, DEFAULT_AUTHOR as D, statusOf as E, DEFAULT_BRANCH as F, mergeBase as G, historyOf as H, REMOTE_NAME as I, diffLines as J, mergeTrees as K, ancestors as L, outLines as M, say as N, FOLDER as O, withRepo as P, MAX_FILES as Q, copyHistory as R, gitRestore as S, needRepo as T, isAncestor as U, headTree as V, makeCommit as W, CONFLICT_MIDDLE as X, CONFLICT_END as Y, CONFLICT_START as Z, gitCommit as _, replay as a, withFile as at, gitInit as b, checkGoal as c, MAX_COMMAND_LENGTH as d, changedNames as et, removeFile as f, gitAdd as g, tokenize as h, parseOps as i, sameFiles as it, line as j, emptyWorld as k, checkGoals as l, saveFile as m, applyOp as n, hasConflictMarks as nt, layoutGraph as o, withoutFile as ot, runCommand as p, shortHash as q, buildWorld as r, isFileName as rt, allMet as s, MAX_OPS as t, fileNames as tt, HELP as u, gitConfig as v, isClean as w, gitLog as x, gitDiff as y, emptyRepo as z };
