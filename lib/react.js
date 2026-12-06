import { E as statusOf, I as REMOTE_NAME, O as FOLDER, a as replay, l as checkGoals, n as applyOp, o as layoutGraph, r as buildWorld, rt as isFileName, s as allMet, tt as fileNames, u as HELP } from "./ops-BChoO6u_.js";
import { Fragment, useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// src/ui/Files.tsx
var MARKS = {
	untracked: {
		short: "U",
		title: "Новий: git ще не відстежує"
	},
	modified: {
		short: "M",
		title: "Змінено, але не на сцені"
	},
	staged: {
		short: "A",
		title: "На сцені: піде в наступний коміт"
	},
	conflict: {
		short: "!",
		title: "Конфлікт злиття"
	},
	deleted: {
		short: "D",
		title: "Видалено з папки"
	},
	saved: {
		short: "✓",
		title: "Збережено в коміті"
	},
	none: {
		short: "",
		title: "Репозиторію ще немає"
	}
};
var marksOf = (world) => {
	const repo = world.repo;
	if (repo === null) return fileNames(world.work).map((n) => [n, "none"]);
	const s = statusOf(world.work, repo);
	const deleted = s.unstaged.filter((c) => c.kind === "removed").map((c) => c.name);
	const markOf = (n) => {
		if (s.conflicts.includes(n)) return "conflict";
		if (s.untracked.includes(n)) return "untracked";
		if (s.unstaged.some((c) => c.name === n)) return "modified";
		if (s.staged.some((c) => c.name === n)) return "staged";
		return "saved";
	};
	return [...fileNames(world.work).map((n) => [n, markOf(n)]), ...deleted.map((n) => [n, "deleted"])];
};
/** The project folder: files with their git state, and a small editor for one file. */
var Files = ({ world, resets, onOp }) => {
	const [open, setOpen] = useState(null);
	const [draft, setDraft] = useState("");
	const [naming, setNaming] = useState(null);
	const saved = open === null ? void 0 : world.work[open];
	useEffect(() => {
		if (open !== null && saved === void 0) setOpen(null);
		else setDraft(saved ?? "");
	}, [saved, open]);
	useEffect(() => {
		setOpen(null);
		setNaming(null);
	}, [resets]);
	const create = () => {
		const name = (naming ?? "").trim();
		if (!isFileName(name)) return;
		if (world.work[name] === void 0) onOp({
			op: "write",
			path: name,
			content: ""
		});
		setNaming(null);
		setOpen(name);
	};
	const nameOk = naming === null || naming.trim() === "" || isFileName(naming.trim());
	return /* @__PURE__ */ jsxs("section", {
		className: "eg-files",
		"aria-labelledby": "eg-files-title",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "eg-panel-head",
				children: [/* @__PURE__ */ jsx("h3", {
					id: "eg-files-title",
					children: "Файли"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "eg-small",
					onClick: () => setNaming(""),
					children: "＋ Файл"
				})]
			}),
			naming !== null && /* @__PURE__ */ jsxs("form", {
				className: "eg-new-file",
				onSubmit: (e) => {
					e.preventDefault();
					create();
				},
				children: [
					/* @__PURE__ */ jsx("input", {
						value: naming,
						onChange: (e) => setNaming(e.target.value),
						placeholder: "nazva.txt",
						"aria-label": "Назва нового файлу",
						"aria-invalid": !nameOk,
						autoFocus: true,
						onKeyDown: (e) => e.key === "Escape" && setNaming(null)
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "eg-small is-main",
						children: "Створити"
					}),
					!nameOk && /* @__PURE__ */ jsx("small", {
						className: "eg-bad-name",
						children: "Латинські літери, цифри, крапка, дефіс: novyna.txt"
					})
				]
			}),
			/* @__PURE__ */ jsxs("ul", {
				className: "eg-file-list",
				children: [marksOf(world).map(([name, mark]) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("button", {
					type: "button",
					className: `eg-file ${open === name ? "is-open" : ""}`,
					disabled: mark === "deleted",
					onClick: () => setOpen(open === name ? null : name),
					"aria-expanded": open === name,
					children: [
						/* @__PURE__ */ jsx("span", {
							"aria-hidden": "true",
							children: "📄"
						}),
						/* @__PURE__ */ jsx("span", {
							className: "eg-file-name",
							children: name
						}),
						mark !== "none" && /* @__PURE__ */ jsxs("span", {
							className: `eg-mark is-${mark}`,
							title: MARKS[mark].title,
							children: [/* @__PURE__ */ jsx("span", {
								"aria-hidden": "true",
								children: MARKS[mark].short
							}), /* @__PURE__ */ jsx("span", {
								className: "eg-visually-hidden",
								children: MARKS[mark].title
							})]
						})
					]
				}) }, name)), fileNames(world.work).length === 0 && /* @__PURE__ */ jsx("li", {
					className: "eg-empty",
					children: "Папка порожня"
				})]
			}),
			open !== null && saved !== void 0 && /* @__PURE__ */ jsxs("div", {
				className: "eg-editor",
				children: [
					/* @__PURE__ */ jsxs("label", {
						className: "eg-visually-hidden",
						htmlFor: "eg-editor-text",
						children: ["Текст файлу ", open]
					}),
					/* @__PURE__ */ jsx("textarea", {
						id: "eg-editor-text",
						value: draft,
						spellCheck: false,
						onChange: (e) => setDraft(e.target.value),
						onKeyDown: (e) => {
							if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
								e.preventDefault();
								onOp({
									op: "write",
									path: open,
									content: draft
								});
							}
						}
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "eg-editor-actions",
						children: [
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "eg-small is-main",
								disabled: draft === saved,
								onClick: () => onOp({
									op: "write",
									path: open,
									content: draft
								}),
								children: "Зберегти"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "eg-small",
								onClick: () => setOpen(null),
								children: "Закрити"
							}),
							draft !== saved && /* @__PURE__ */ jsx("small", { children: "Є незбережений текст" })
						]
					})
				]
			}),
			/* @__PURE__ */ jsxs("details", {
				className: "eg-legend",
				children: [/* @__PURE__ */ jsx("summary", { children: "Що означають позначки?" }), /* @__PURE__ */ jsx("ul", { children: [
					"untracked",
					"modified",
					"staged",
					"conflict",
					"saved"
				].map((m) => /* @__PURE__ */ jsxs("li", { children: [
					/* @__PURE__ */ jsx("span", {
						className: `eg-mark is-${m}`,
						"aria-hidden": "true",
						children: MARKS[m].short
					}),
					" ",
					MARKS[m].title
				] }, m)) })]
			})
		]
	});
};
// src/ui/fullscreen.ts
/** While the trainer covers the page, the page under it does not scroll. */
var PAGE_FULL_CLASS = "eg-page-full";
/**
* Set when «Наступне завдання» leaves a trainer in full screen: the trainer of the next exercise, mounted right
* after it, opens in full screen too, so the student does not drop back to the page between exercises.
*/
var carryFull = false;
/** The browser's own full screen for the page. Browsers allow it only right after a click or a key press. */
var requestPageFullScreen = () => {
	const page = document.documentElement;
	if (typeof page.requestFullscreen === "function" && document.fullscreenEnabled && !document.fullscreenElement) page.requestFullscreen().catch(() => void 0);
};
/**
* Full screen for the trainer. The trainer covers the page (a fixed layer), so it works on an iPhone too, and
* where the browser can, the page goes to the browser's full screen as well. The button leaves it; so does Esc
* where the browser has its own full screen. The trainer keeps Esc for itself otherwise (closing a menu,
* cancelling a rename), so the same key does not also fold the trainer.
*/
var useFullScreen = (request = 0) => {
	const [full, setFull] = useState(() => carryFull || request > 0);
	useEffect(() => {
		carryFull = false;
	}, []);
	const leave = useCallback(() => {
		setFull(false);
		if (document.fullscreenElement) document.exitFullscreen().catch(() => void 0);
	}, []);
	const enter = useCallback(() => {
		setFull(true);
		requestPageFullScreen();
	}, []);
	useEffect(() => {
		if (request > 0) enter();
	}, [request, enter]);
	useEffect(() => {
		if (!full) return void 0;
		const page = document.documentElement;
		page.classList.add(PAGE_FULL_CLASS);
		const onChange = () => {
			if (!document.fullscreenElement) setFull(false);
		};
		document.addEventListener("fullscreenchange", onChange);
		return () => {
			page.classList.remove(PAGE_FULL_CLASS);
			document.removeEventListener("fullscreenchange", onChange);
		};
	}, [full]);
	const isFull = useRef(full);
	isFull.current = full;
	const handedOver = useRef(false);
	useEffect(() => () => {
		if (handedOver.current) return;
		if (isFull.current && document.fullscreenElement) document.exitFullscreen().catch(() => void 0);
	}, []);
	/** Call right before the page swaps this trainer for the next exercise. */
	const handOver = useCallback(() => {
		handedOver.current = isFull.current;
		carryFull = isFull.current;
	}, []);
	return {
		full,
		toggle: full ? leave : enter,
		handOver
	};
};
// src/ui/GraphView.tsx
var COL = 64;
var ROW = 58;
var PAD_X = 28;
var PAD_TOP = 44;
var RADIUS = 11;
var LABEL_H = 18;
var CHAR_W = 7;
var ROW_COLORS = [
	"#2563eb",
	"#9333ea",
	"#ea580c",
	"#0d9488",
	"#db2777",
	"#65a30d"
];
var color = (row) => ROW_COLORS[row % ROW_COLORS.length] ?? "#2563eb";
var x = (col) => PAD_X + col * COL;
var y = (row) => PAD_TOP + row * ROW;
var labelText = (l) => l.kind === "head" ? `HEAD → ${l.text}` : l.text;
var Labels = ({ labels, cx, cy }) => /* @__PURE__ */ jsx(Fragment$1, { children: labels.map((l, i) => {
	const text = labelText(l);
	const w = text.length * CHAR_W + 12;
	const top = cy - RADIUS - 6 - (i + 1) * 20;
	return /* @__PURE__ */ jsxs("g", {
		className: `eg-label is-${l.kind}`,
		children: [/* @__PURE__ */ jsx("rect", {
			x: cx - w / 2,
			y: top,
			width: w,
			height: LABEL_H,
			rx: 5
		}), /* @__PURE__ */ jsx("text", {
			x: cx,
			y: top + 13,
			textAnchor: "middle",
			children: text
		})]
	}, `${l.kind}-${l.text}`);
}) });
var Picture = ({ graph, title }) => {
	const maxLabels = Math.max(0, ...graph.nodes.filter((n) => n.row === 0).map((n) => n.labels.length));
	const shift = Math.max(0, maxLabels - 1) * 20;
	const width = 56 + (Math.max(1, ...graph.nodes.map((n) => n.col + 1)) - 1) * COL + 60;
	const height = PAD_TOP + shift + (graph.rows - 1) * ROW + 30;
	const at = new Map(graph.nodes.map((n) => [n.id, n]));
	return /* @__PURE__ */ jsx("svg", {
		className: "eg-graph-svg",
		width,
		height,
		role: "img",
		"aria-label": title,
		children: /* @__PURE__ */ jsxs("g", {
			transform: `translate(0 ${shift})`,
			children: [graph.edges.map((e) => {
				const a = at.get(e.from);
				const b = at.get(e.to);
				if (a === void 0 || b === void 0) return null;
				const [x1, y1, x2, y2] = [
					x(a.col),
					y(a.row),
					x(b.col),
					y(b.row)
				];
				const d = y1 === y2 ? `M${x1} ${y1} L${x2} ${y2}` : `M${x1} ${y1} C${x1 + COL * .6} ${y1}, ${x2 - COL * .6} ${y2}, ${x2} ${y2}`;
				return /* @__PURE__ */ jsx("path", {
					d,
					className: "eg-edge",
					stroke: color(b.row === a.row ? a.row : Math.max(a.row, b.row))
				}, `${e.from}-${e.to}`);
			}), graph.nodes.map((n) => /* @__PURE__ */ jsxs("g", {
				className: "eg-node",
				children: [
					/* @__PURE__ */ jsx("title", { children: `${n.id} · ${n.message} · ${n.author}` }),
					/* @__PURE__ */ jsx("circle", {
						cx: x(n.col),
						cy: y(n.row),
						r: RADIUS,
						fill: n.merge ? "#fff" : color(n.row),
						stroke: color(n.row),
						strokeWidth: n.merge ? 4 : 2
					}),
					n.labels.some((l) => l.kind === "head") && /* @__PURE__ */ jsx("circle", {
						cx: x(n.col),
						cy: y(n.row),
						r: 15,
						className: "eg-head-ring"
					}),
					/* @__PURE__ */ jsx("text", {
						x: x(n.col),
						y: y(n.row) + RADIUS + 14,
						textAnchor: "middle",
						className: "eg-node-id",
						children: n.id.slice(0, 4)
					}),
					/* @__PURE__ */ jsx(Labels, {
						labels: n.labels,
						cx: x(n.col),
						cy: y(n.row)
					})
				]
			}, n.id))]
		})
	});
};
/** The commit graph of one repository: circles are commits, labels are branches. */
var GraphView = ({ title, refs, empty }) => {
	const graph = refs === null ? null : layoutGraph(refs);
	const list = graph === null ? [] : [...graph.nodes].reverse();
	return /* @__PURE__ */ jsxs("section", {
		className: "eg-graph",
		"aria-label": title,
		children: [/* @__PURE__ */ jsx("h3", { children: title }), graph === null || graph.nodes.length === 0 ? /* @__PURE__ */ jsx("p", {
			className: "eg-empty",
			children: empty
		}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
			className: "eg-graph-scroll",
			children: /* @__PURE__ */ jsx(Picture, {
				graph,
				title: `${title}: комітів ${graph.nodes.length}`
			})
		}), /* @__PURE__ */ jsxs("details", {
			className: "eg-graph-list",
			children: [/* @__PURE__ */ jsx("summary", { children: "Коміти списком" }), /* @__PURE__ */ jsx("ol", { children: list.map((n) => /* @__PURE__ */ jsxs("li", { children: [
				/* @__PURE__ */ jsx("code", { children: n.id }),
				" ",
				n.message,
				" ",
				/* @__PURE__ */ jsxs("span", {
					className: "eg-muted",
					children: ["— ", n.author]
				}),
				n.labels.length > 0 && /* @__PURE__ */ jsxs("span", {
					className: "eg-muted",
					children: [
						" (",
						n.labels.map(labelText).join(", "),
						")"
					]
				})
			] }, n.id)) })]
		})] })]
	});
};
// src/ui/store.ts
/** Most lines the terminal keeps: older lines scroll away. */
var MAX_LINES = 400;
var WELCOME = [{
	kind: "tip",
	text: "Це навчальний термінал. Друкуй команди й натискай Enter. Список команд: help"
}];
var keep = (lines) => lines.length > MAX_LINES ? lines.slice(-400) : lines;
var initialUi = (start, ops) => {
	const done = replay(start, ops);
	return {
		start,
		world: done.world,
		ops,
		lines: keep([...WELCOME, ...done.out]),
		resets: 0
	};
};
var reducer = (state, action) => {
	switch (action.type) {
		case "op": {
			if (action.op.op === "cmd" && action.op.line.trim() === "clear") return {
				...state,
				lines: []
			};
			const step = applyOp(state.world, action.op);
			const echo = action.op.op === "cmd" ? [{
				kind: "cmd",
				text: action.op.line
			}] : [];
			return {
				...state,
				world: step.world,
				ops: [...state.ops, action.op],
				lines: keep([
					...state.lines,
					...echo,
					...step.out
				])
			};
		}
		case "reset": return {
			...initialUi(state.start, []),
			resets: state.resets + 1
		};
		case "clear": return {
			...state,
			lines: []
		};
	}
};
// src/ui/rich-text.ts
/**
* Markup for task and hint texts. The same file is in every eduprostir trainer (edu-* repositories and
* mriya-study). Keep the copies the same; the convention is in mriya-study docs/trainer-text-markup.md.
*
*   **Створити**        name of a button, menu, field, tab or window: bold, in the accent color
*   [k]Ctrl+C[/k]       keys: each key is a keyboard key, «+» between them
*   `=SUM(A1:A3)`       text to type exactly: formula, code, name
*   [red]червоний[/red] a term in its color: red, green, blue, yellow, orange, purple
*   «Тварини»           name of a folder, file, sheet, site or other object: highlighted, the quotes stay
*
* The parser makes plain parts. It never makes HTML from the text, so a text cannot add tags or scripts.
* Markup does not nest. A mark without its end stays as plain text.
*/
var RichColors = {
	Red: "red",
	Green: "green",
	Blue: "blue",
	Yellow: "yellow",
	Orange: "orange",
	Purple: "purple"
};
var MARK = /\*\*(.+?)\*\*|\[k\](.+?)\[\/k\]|`([^`]+)`|\[(red|green|blue|yellow|orange|purple)\](.+?)\[\/\4\]|«([^«»\n]+)»/g;
var isRichColor = (value) => Object.values(RichColors).some((c) => c === value);
/** «Ctrl+Shift+S» → ["Ctrl", "Shift", "S"]; «Ctrl++» → ["Ctrl", "+"]. */
var splitKeys = (keys) => keys.split(/(?<=\S)\s*\+\s*(?=\S)/).map((k) => k.trim()).filter((k) => k !== "");
var markPart = (m) => {
	const [, ui, keys, code, color, colored, name] = m;
	if (ui !== void 0) return {
		kind: "ui",
		text: ui
	};
	if (keys !== void 0) return {
		kind: "keys",
		keys: splitKeys(keys)
	};
	if (code !== void 0) return {
		kind: "code",
		text: code
	};
	if (color !== void 0 && colored !== void 0 && isRichColor(color)) return {
		kind: "color",
		color,
		text: colored
	};
	if (name !== void 0) return {
		kind: "name",
		text: name
	};
	return {
		kind: "text",
		text: m[0]
	};
};
/** Splits a text with markup into parts. Text without markup gives one "text" part. */
var parseRich = (source) => {
	const parts = [];
	let last = 0;
	for (const m of source.matchAll(MARK)) {
		const at = m.index;
		if (at > last) parts.push({
			kind: "text",
			text: source.slice(last, at)
		});
		parts.push(markPart(m));
		last = at + m[0].length;
	}
	if (last < source.length) parts.push({
		kind: "text",
		text: source.slice(last)
	});
	return parts;
};
// src/ui/RichText.tsx
/** One part of a marked text. Class names start with `rt-`; rich-text.css gives the look. */
var Part = ({ part }) => {
	switch (part.kind) {
		case "text": return /* @__PURE__ */ jsx(Fragment$1, { children: part.text });
		case "ui": return /* @__PURE__ */ jsx("strong", {
			className: "rt-ui",
			children: part.text
		});
		case "code": return /* @__PURE__ */ jsx("code", {
			className: "rt-code",
			children: part.text
		});
		case "name": return /* @__PURE__ */ jsxs("span", {
			className: "rt-name",
			children: [
				"«",
				part.text,
				"»"
			]
		});
		case "color": return /* @__PURE__ */ jsx("span", {
			className: `rt-color rt-${part.color}`,
			children: part.text
		});
		case "keys": return /* @__PURE__ */ jsx("span", {
			className: "rt-keys",
			children: part.keys.map((key, i) => /* @__PURE__ */ jsxs(Fragment, { children: [i > 0 && /* @__PURE__ */ jsx("span", {
				className: "rt-plus",
				children: "+"
			}), /* @__PURE__ */ jsx("kbd", {
				className: "rt-key",
				children: key
			})] }, i))
		});
	}
};
/** Shows a task or hint text with its markup (see rich-text.ts). Never sets HTML. */
var RichText = ({ text }) => /* @__PURE__ */ jsx(Fragment$1, { children: parseRich(text).map((part, i) => /* @__PURE__ */ jsx(Part, { part }, i)) });
// src/ui/TaskPanel.tsx
/** The task card: what to do, a live checklist of the goals with a hint for the next one, and the cheat sheet. */
var TaskPanel = ({ scenario, results, selfCheck, open, onToggle, dispatch, next, onNext }) => {
	const solved = selfCheck && allMet(results);
	const done = results.filter((r) => r.ok).length;
	const firstOpen = results.findIndex((r) => !r.ok);
	return /* @__PURE__ */ jsxs("div", {
		className: `eg-task ${open ? "is-open" : ""}`,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "eg-task-head",
				children: [/* @__PURE__ */ jsx("h2", { children: scenario.title }), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "eg-task-hide",
					"aria-label": "Сховати завдання",
					onClick: onToggle,
					children: "✕"
				})]
			}),
			/* @__PURE__ */ jsx("ol", {
				className: "eg-task-steps",
				children: scenario.task.map((step) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(RichText, { text: step }) }, step))
			}),
			/* @__PURE__ */ jsxs("div", {
				className: `eg-goals ${solved ? "is-solved" : ""}`,
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "eg-goals-head",
						role: "status",
						children: solved ? "🎉 Молодець! Усе виконано." : selfCheck ? `Виконано ${done} з ${results.length}` : "Що треба зробити"
					}),
					/* @__PURE__ */ jsx("ul", { children: results.map((r, i) => {
						const ok = selfCheck && r.ok;
						return /* @__PURE__ */ jsxs("li", {
							className: ok ? "is-ok" : "",
							children: [/* @__PURE__ */ jsx("span", {
								className: "eg-box",
								"aria-hidden": "true",
								children: ok ? "✓" : ""
							}), /* @__PURE__ */ jsxs("span", {
								className: "eg-goal-text",
								children: [
									/* @__PURE__ */ jsx(RichText, { text: r.text }),
									/* @__PURE__ */ jsx("span", {
										className: "eg-visually-hidden",
										children: ok ? " — виконано" : " — ще не виконано"
									}),
									selfCheck && i === firstOpen && /* @__PURE__ */ jsxs("small", { children: ["💡 ", /* @__PURE__ */ jsx(RichText, { text: r.hint })] })
								]
							})]
						}, r.text);
					}) }),
					solved && next !== void 0 && /* @__PURE__ */ jsxs("button", {
						type: "button",
						className: "eg-next",
						onClick: onNext,
						children: [/* @__PURE__ */ jsx("span", { children: "Наступне завдання →" }), /* @__PURE__ */ jsx("small", { children: next.title })]
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "eg-task-actions",
				children: /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "eg-reset",
					onClick: () => dispatch({ type: "reset" }),
					children: "Почати спочатку"
				})
			}),
			/* @__PURE__ */ jsxs("details", {
				className: "eg-cheat",
				children: [/* @__PURE__ */ jsx("summary", { children: "Шпаргалка команд" }), /* @__PURE__ */ jsx("dl", { children: HELP.map(([command, what]) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: /* @__PURE__ */ jsx("code", { children: command }) }), /* @__PURE__ */ jsx("dd", { children: what })] }, command)) })]
			})
		]
	});
};
// src/ui/Terminal.tsx
var prompt = (branch) => `~/${FOLDER}${branch === null ? "" : ` (${branch})`} $`;
/** A terminal: the transcript and one input line. */
var Terminal = ({ lines, typed, branch, onRun }) => {
	const [input, setInput] = useState("");
	const [back, setBack] = useState(typed.length);
	const screen = useRef(null);
	const field = useRef(null);
	useEffect(() => {
		setBack(typed.length);
	}, [typed.length]);
	useEffect(() => {
		const el = screen.current;
		if (el !== null) el.scrollTop = el.scrollHeight;
	}, [lines]);
	const onKeyDown = (e) => {
		if (e.key === "Enter") {
			e.preventDefault();
			onRun(input);
			setInput("");
		} else if (e.key === "ArrowUp" && back > 0) {
			e.preventDefault();
			setBack(back - 1);
			setInput(typed[back - 1] ?? "");
		} else if (e.key === "ArrowDown") {
			e.preventDefault();
			const at = Math.min(typed.length, back + 1);
			setBack(at);
			setInput(typed[at] ?? "");
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "eg-term",
		onClick: () => window.getSelection()?.toString() === "" && field.current?.focus(),
		children: [/* @__PURE__ */ jsx("div", {
			className: "eg-term-screen",
			ref: screen,
			role: "log",
			"aria-live": "polite",
			"aria-label": "Вивід термінала",
			children: lines.map((l, i) => l.kind === "cmd" ? /* @__PURE__ */ jsxs("div", {
				className: "eg-line is-cmd",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "eg-prompt",
						children: "$"
					}),
					" ",
					l.text
				]
			}, i) : /* @__PURE__ */ jsx("div", {
				className: `eg-line is-${l.kind}`,
				children: l.text === "" ? " " : l.text
			}, i))
		}), /* @__PURE__ */ jsxs("label", {
			className: "eg-term-input",
			children: [/* @__PURE__ */ jsx("span", {
				className: "eg-prompt",
				children: prompt(branch)
			}), /* @__PURE__ */ jsx("input", {
				ref: field,
				value: input,
				maxLength: 300,
				onChange: (e) => setInput(e.target.value),
				onKeyDown,
				spellCheck: false,
				autoCapitalize: "off",
				autoComplete: "off",
				autoCorrect: "off",
				"aria-label": "Команда",
				placeholder: "наприклад: git status"
			})]
		})]
	});
};
// src/ui/EduGit.tsx
var localRefs = (world) => world.repo === null ? null : {
	commits: world.repo.commits,
	branches: world.repo.branches,
	head: world.repo.head,
	remote: Object.fromEntries(Object.entries(world.repo.tracking).map(([b, id]) => [`${REMOTE_NAME}/${b}`, id]))
};
/** The server the student works with: the one of `origin`, or before `clone` the only one there is. */
var serverOf = (world) => world.repo?.remote != null ? world.servers[world.repo.remote.url] : Object.values(world.servers)[0];
var serverRefs = (server) => ({
	commits: server.commits,
	branches: server.branches,
	head: void 0,
	remote: {}
});
/** The whole trainer for one scenario: files, commit graphs, a terminal and the task card. */
var EduGit = ({ scenario, onCheck, onChange, initialOps = [], selfCheck = true, next, openFullScreen = 0 }) => {
	const start = useMemo(() => buildWorld(scenario.setup), [scenario]);
	const [state, dispatch] = useReducer(reducer, null, () => initialUi(start, initialOps));
	const [taskOpen, setTaskOpen] = useState(true);
	const { full, toggle: toggleFull, handOver } = useFullScreen(openFullScreen);
	const { world } = state;
	const changed = useRef(onChange);
	useEffect(() => {
		changed.current = onChange;
	});
	useEffect(() => {
		changed.current?.(state.ops);
	}, [state.ops]);
	const results = useMemo(() => checkGoals(world, scenario.goals), [world, scenario]);
	const solved = selfCheck && allMet(results);
	const reported = useRef(onCheck);
	useEffect(() => {
		reported.current = onCheck;
	});
	useEffect(() => {
		if (solved) reported.current?.(true);
	}, [solved]);
	const onOp = useCallback((op) => dispatch({
		type: "op",
		op
	}), []);
	const onRun = useCallback((line) => dispatch({
		type: "op",
		op: {
			op: "cmd",
			line
		}
	}), []);
	const typed = useMemo(() => state.ops.flatMap((o) => o.op === "cmd" ? [o.line] : []), [state.ops]);
	const server = serverOf(world);
	return /* @__PURE__ */ jsxs("div", {
		className: `eg-root ${full ? "is-full" : ""} ${taskOpen ? "has-task" : ""}`,
		children: [/* @__PURE__ */ jsx(TaskPanel, {
			scenario,
			results,
			open: taskOpen,
			onToggle: () => setTaskOpen(false),
			dispatch,
			selfCheck,
			next,
			onNext: () => {
				handOver();
				next?.go();
			}
		}), /* @__PURE__ */ jsxs("div", {
			className: "eg-window",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "eg-bar",
				children: [
					/* @__PURE__ */ jsxs("strong", {
						className: "eg-title",
						children: [/* @__PURE__ */ jsx("span", {
							"aria-hidden": "true",
							children: "🌿"
						}), " Git-лабораторія"]
					}),
					world.repo !== null && /* @__PURE__ */ jsxs("span", {
						className: "eg-branch",
						title: "Поточна гілка",
						children: ["гілка: ", /* @__PURE__ */ jsx("b", { children: world.repo.head })]
					}),
					/* @__PURE__ */ jsx("span", { className: "eg-bar-gap" }),
					!taskOpen && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "eg-small",
						onClick: () => setTaskOpen(true),
						children: "📋 Завдання"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "eg-small",
						onClick: toggleFull,
						"aria-pressed": full,
						children: full ? "Згорнути" : "На весь екран"
					})
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "eg-body",
				children: [/* @__PURE__ */ jsx(Files, {
					world,
					resets: state.resets,
					onOp
				}), /* @__PURE__ */ jsxs("div", {
					className: "eg-main",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "eg-graphs",
						children: [/* @__PURE__ */ jsx(GraphView, {
							title: "Мій репозиторій",
							refs: localRefs(world),
							empty: world.repo === null ? "Репозиторію ще немає: git init або git clone" : "Комітів ще немає"
						}), server !== void 0 && /* @__PURE__ */ jsx(GraphView, {
							title: `Сервер: ${server.url.replace(/^https:\/\//, "")}`,
							refs: serverRefs(server),
							empty: "На сервері ще порожньо"
						})]
					}), /* @__PURE__ */ jsx(Terminal, {
						lines: state.lines,
						typed,
						branch: world.repo?.head ?? null,
						onRun
					})]
				})]
			})]
		})]
	});
};
export { EduGit };
