import { $ as MAX_FILE_LENGTH, A as fail, B as headId, C as gitStatus, D as DEFAULT_AUTHOR, E as statusOf, F as DEFAULT_BRANCH, G as mergeBase, H as historyOf, I as REMOTE_NAME, J as diffLines, K as mergeTrees, L as ancestors, M as outLines, N as say, O as FOLDER, P as withRepo, Q as MAX_FILES, R as copyHistory, S as gitRestore, T as needRepo, U as isAncestor, V as headTree, W as makeCommit, X as CONFLICT_MIDDLE, Y as CONFLICT_END, Z as CONFLICT_START, _ as gitCommit, a as replay, at as withFile, b as gitInit, c as checkGoal, d as MAX_COMMAND_LENGTH, et as changedNames, f as removeFile, g as gitAdd, h as tokenize, i as parseOps, it as sameFiles, j as line, k as emptyWorld, l as checkGoals, m as saveFile, n as applyOp, nt as hasConflictMarks, o as layoutGraph, ot as withoutFile, p as runCommand, q as shortHash, r as buildWorld, rt as isFileName, s as allMet, t as MAX_OPS, tt as fileNames, u as HELP, v as gitConfig, w as isClean, x as gitLog, y as gitDiff, z as emptyRepo } from "./ops-CMWsGxyL.js";
// src/scenarios/types.ts
/** Topics of the exercises: the page groups the cards by them. */
var ScenarioTopics = {
	Start: "start",
	Branches: "branches",
	Team: "team"
};
var TOPIC_TITLES = {
	[ScenarioTopics.Start]: "Перші кроки: репозиторій і коміти",
	[ScenarioTopics.Branches]: "Гілки й злиття",
	[ScenarioTopics.Team]: "Спільна робота: сервер, push і pull"
};
var cmd = (line) => ({
	op: "cmd",
	line
});
var write = (path, content) => ({
	op: "write",
	path,
	content
});
// src/scenarios/index.ts
var POEM = "Сонце сходить над рікою,\nПтах співає за горою.";
var POEM_MORE = `${POEM}\nВітер грає у траві,\nКвіти й досі ще живі.`;
var committedPoem = [
	cmd("git init"),
	write("virsh.txt", POEM),
	cmd("git add virsh.txt"),
	cmd("git commit -m \"Перша строфа\"")
];
var init = {
	id: "g8-git-init",
	grade: 8,
	topic: ScenarioTopics.Start,
	title: "Свій репозиторій",
	summary: "git init і git status: git починає стежити за папкою",
	task: [
		"У папці «proekt» лежить твій вірш, але git про нього ще не знає.",
		"Створи репозиторій: надрукуй у терміналі `git init` і натисни [k]Enter[/k].",
		"Подивись стан командою `git status`: git бачить файл, але ще не відстежує його."
	],
	setup: [write("virsh.txt", POEM)],
	goals: [{
		type: "repo",
		text: "Створено репозиторій (папку .git)",
		hint: "Надрукуй `git init` і натисни [k]Enter[/k]."
	}, {
		type: "ran",
		command: "git status",
		text: "Ти подивився стан командою `git status`",
		hint: "Надрукуй `git status` після `git init`."
	}]
};
var firstCommit = {
	id: "g8-git-first-commit",
	grade: 8,
	topic: ScenarioTopics.Start,
	title: "Перший коміт",
	summary: "git add і git commit: перший знімок проєкту",
	task: [
		"Коміт — це знімок проєкту, до якого завжди можна повернутися. Спершу файли кладуть на «сцену», потім фотографують.",
		"Поклади обидва файли на сцену: `git add .` (крапка — усі файли).",
		"Збережи знімок: `git commit -m \"Перший вірш\"`. У лапках — коротко, що змінилося.",
		"Перевір `git status`: робоча папка має бути чиста."
	],
	setup: [
		cmd("git init"),
		write("virsh.txt", POEM),
		write("avtor.txt", "Автор: учень 8 класу")
	],
	goals: [
		{
			type: "committed",
			path: "virsh.txt",
			text: "«virsh.txt» є в коміті",
			hint: "Спершу `git add .`, потім `git commit -m \"Перший вірш\"`."
		},
		{
			type: "committed",
			path: "avtor.txt",
			text: "«avtor.txt» є в коміті",
			hint: "`git add .` додає всі файли папки."
		},
		{
			type: "clean",
			text: "Усі зміни збережено: нічого комітити",
			hint: "`git status` підкаже, що ще не збережено."
		}
	]
};
var history = {
	id: "g8-git-history",
	grade: 8,
	topic: ScenarioTopics.Start,
	title: "Історія змін",
	summary: "Кілька комітів поспіль і git log",
	task: [
		"Відкрий «virsh.txt» у панелі **Файли** (клацни на назву), допиши рядок і натисни **Зберегти**.",
		"Збережи зміну комітом: `git add virsh.txt`, тоді `git commit -m \"Друга строфа\"`.",
		"Допиши ще один рядок і зроби ще один коміт.",
		"Подивись історію: `git log --oneline`. Кожен коміт має свій номер (хеш)."
	],
	setup: committedPoem,
	goals: [
		{
			type: "commits",
			min: 3,
			text: "В історії щонайменше 3 коміти",
			hint: "Зміни файл, збережи його, тоді `git add` і `git commit` — і так двічі."
		},
		{
			type: "clean",
			text: "Усі зміни закомічено",
			hint: "Перевір `git status`: чи все додано й закомічено?"
		},
		{
			type: "ran",
			command: "git log",
			text: "Ти подивився історію `git log`",
			hint: "Надрукуй `git log --oneline`."
		}
	]
};
var restore = {
	id: "g8-git-restore",
	grade: 8,
	topic: ScenarioTopics.Start,
	title: "Ой, не те!",
	summary: "git diff і git restore: скасувати незбережену зміну",
	task: [
		"Кіт пробігся по клавіатурі й зіпсував «virsh.txt». Зміну ще не закомічено.",
		"Подивись, що саме змінилося: `git diff`. Рядки з − видалено, рядки з + додано.",
		"Поверни збережену версію: `git restore virsh.txt`.",
		"Перевір: `git status` має сказати, що папка чиста."
	],
	setup: [...committedPoem, write("virsh.txt", "Сонце сходить над рікою,\nййййййййй мяу ффффф")],
	goals: [
		{
			type: "ran",
			command: "git diff",
			text: "Ти подивився зміни `git diff`",
			hint: "Надрукуй `git diff`."
		},
		{
			type: "restored",
			path: "virsh.txt",
			text: "Вірш знову такий, як у коміті",
			hint: "Надрукуй `git restore virsh.txt`."
		},
		{
			type: "clean",
			text: "Робоча папка чиста",
			hint: "`git status` покаже, що ще змінено."
		}
	]
};
var staging = {
	id: "g8-git-staging",
	grade: 8,
	topic: ScenarioTopics.Start,
	title: "Не все одразу",
	summary: "Сцена: у коміт іде лише те, що додано",
	task: [
		"Ти змінив два файли: дописав вірш у «virsh.txt» і почав чернетку в «plan.txt».",
		"Вірш готовий, а чернетка — ні. Поклади на сцену лише вірш: `git add virsh.txt`.",
		"Подивись `git status`: зелене піде в коміт, червоне лишиться в папці.",
		"Збережи коміт лише з віршем: `git commit -m \"Нова строфа\"`."
	],
	setup: [
		...committedPoem,
		write("plan.txt", "План: написати 3 вірші"),
		cmd("git add plan.txt"),
		cmd("git commit -m \"План\""),
		write("virsh.txt", POEM_MORE),
		write("plan.txt", "План: написати 3 вірші\nчернетка: ще думаю...")
	],
	goals: [
		{
			type: "committed",
			path: "virsh.txt",
			contains: "Вітер грає",
			text: "Нова строфа вірша є в коміті",
			hint: "`git add virsh.txt`, тоді `git commit -m \"Нова строфа\"`."
		},
		{
			type: "lastCommitChanged",
			paths: ["virsh.txt"],
			text: "Останній коміт змінив лише «virsh.txt»",
			hint: "Якщо в коміт потрапила чернетка, почни спочатку й додай лише вірш."
		},
		{
			type: "uncommitted",
			path: "plan.txt",
			text: "Чернетка «plan.txt» лишилася незбереженою",
			hint: "Не додавай «plan.txt» командою `git add`."
		}
	]
};
var PAPER = "Шкільна газета\n\nНовини тижня: у школі відкрили новий спортзал.";
var paper = [
	cmd("git init"),
	write("gazeta.txt", PAPER),
	cmd("git add ."),
	cmd("git commit -m \"Перший випуск газети\"")
];
var branch = {
	id: "g9-git-branch",
	grade: 9,
	topic: ScenarioTopics.Branches,
	title: "Нова гілка",
	summary: "git branch і git switch: окрема лінія роботи",
	task: [
		"Гілка — окрема лінія роботи. На ній пробують ідеї, не чіпаючи головну гілку «main».",
		"Створи гілку «sport»: `git branch sport`.",
		"Подивись список гілок: `git branch`. Зірочка * показує, де ти зараз.",
		"Перейди на нову гілку: `git switch sport`."
	],
	setup: paper,
	goals: [{
		type: "branchExists",
		name: "sport",
		text: "Є гілка «sport»",
		hint: "Надрукуй `git branch sport`."
	}, {
		type: "onBranch",
		name: "sport",
		text: "Ти на гілці «sport»",
		hint: "Надрукуй `git switch sport`."
	}]
};
var branchCommit = {
	id: "g9-git-branch-commit",
	grade: 9,
	topic: ScenarioTopics.Branches,
	title: "Робота в гілці",
	summary: "Коміт на гілці не змінює main",
	task: [
		"Ти на гілці «sport». Створи файл «sport.txt» (кнопка **＋ Файл**) і напиши новину про футбольний матч.",
		"Збережи файл комітом на цій гілці: `git add sport.txt` і `git commit -m \"...\"`.",
		"Повернися на головну гілку: `git switch main`.",
		"Подивись у панель **Файли**: «sport.txt» зник! Він живе на гілці «sport», а «main» його ще не має."
	],
	setup: [...paper, cmd("git switch -c sport")],
	goals: [
		{
			type: "committed",
			path: "sport.txt",
			branch: "sport",
			text: "На гілці «sport» є коміт із «sport.txt»",
			hint: "Перейди на «sport», створи файл, тоді `git add` і `git commit`."
		},
		{
			type: "notCommitted",
			path: "sport.txt",
			branch: "main",
			text: "Гілка «main» не змінилася",
			hint: "Комітити треба на гілці «sport», а не на «main»."
		},
		{
			type: "onBranch",
			name: "main",
			text: "Ти повернувся на «main»",
			hint: "Надрукуй `git switch main`."
		}
	]
};
var mergeFastForward = {
	id: "g9-git-merge",
	grade: 9,
	topic: ScenarioTopics.Branches,
	title: "Злиття гілок",
	summary: "git merge: перемотування вперед",
	task: [
		"На гілці «pogoda» готовий прогноз погоди. Час додати його в головну гілку.",
		"Переконайся, що ти на «main»: `git branch`.",
		"Злий гілку в поточну: `git merge pogoda`.",
		"Подивись на граф: мітка «main» «доїхала» до коміту гілки «pogoda». Це перемотування вперед (fast-forward)."
	],
	setup: [
		...paper,
		cmd("git switch -c pogoda"),
		write("pogoda.txt", "Прогноз: у п'ятницю сонячно, +18°"),
		cmd("git add ."),
		cmd("git commit -m \"Прогноз погоди\""),
		cmd("git switch main")
	],
	goals: [
		{
			type: "merged",
			from: "pogoda",
			into: "main",
			text: "Гілку «pogoda» злито в «main»",
			hint: "На гілці «main» надрукуй `git merge pogoda`."
		},
		{
			type: "committed",
			path: "pogoda.txt",
			branch: "main",
			text: "На «main» є прогноз погоди",
			hint: "Після злиття «pogoda.txt» з'явиться на «main»."
		},
		{
			type: "onBranch",
			name: "main",
			text: "Ти на гілці «main»",
			hint: "Зливають у поточну гілку: спершу `git switch main`."
		}
	]
};
var mergeTwo = {
	id: "g9-git-merge-commit",
	grade: 9,
	topic: ScenarioTopics.Branches,
	title: "Дві лінії — одне ціле",
	summary: "Коміт злиття з двома батьками",
	task: [
		"Гілки «main» і «anekdoty» розійшлися: на кожній є свій новий коміт. Подивись на граф.",
		"Будучи на «main», злий гілку: `git merge anekdoty`.",
		"Git сам зробить коміт злиття з двома батьками. Знайди його на графі: від нього йдуть дві лінії."
	],
	setup: [
		...paper,
		cmd("git switch -c anekdoty"),
		write("anekdoty.txt", "— Вовочко, чому запізнився?\n— Бо знак «Школа — повільно»!"),
		cmd("git add ."),
		cmd("git commit -m \"Рубрика анекдотів\""),
		cmd("git switch main"),
		write("gazeta.txt", `${PAPER}\n\nОголошення: у четвер — шкільний ярмарок.`),
		cmd("git add ."),
		cmd("git commit -m \"Оголошення про ярмарок\"")
	],
	goals: [
		{
			type: "mergeCommit",
			branch: "main",
			text: "На «main» є коміт злиття",
			hint: "На гілці «main» надрукуй `git merge anekdoty`."
		},
		{
			type: "committed",
			path: "anekdoty.txt",
			branch: "main",
			text: "Анекдоти потрапили на «main»",
			hint: "Злий гілку «anekdoty» в «main»."
		},
		{
			type: "committed",
			path: "gazeta.txt",
			branch: "main",
			contains: "ярмарок",
			text: "Оголошення з «main» теж на місці",
			hint: "Злиття зберігає зміни обох гілок."
		}
	]
};
var conflict = {
	id: "g9-git-conflict",
	grade: 9,
	topic: ScenarioTopics.Branches,
	title: "Конфлікт!",
	summary: "Обидві гілки змінили той самий файл",
	task: [
		"Два редактори по-різному змінили назву газети в «zagolovok.txt» — кожен на своїй гілці.",
		"Злий гілку: `git merge dyzain`. Git повідомить про конфлікт.",
		"Відкрий «zagolovok.txt»: залиш одну назву (або поєднай обидві) і прибери рядки з <<<<<<<, ======= і >>>>>>>. Натисни **Зберегти**.",
		"Познач конфлікт вирішеним: `git add zagolovok.txt`, тоді `git commit -m \"Вирішив конфлікт\"`."
	],
	setup: [
		cmd("git init"),
		write("zagolovok.txt", "Шкільна газета"),
		cmd("git add ."),
		cmd("git commit -m \"Назва газети\""),
		cmd("git switch -c dyzain"),
		write("zagolovok.txt", "Газета «Перерва»"),
		cmd("git commit -am \"Нова назва від дизайнера\""),
		cmd("git switch main"),
		write("zagolovok.txt", "Газета 9-А класу"),
		cmd("git commit -am \"Назва від редактора\"")
	],
	goals: [
		{
			type: "merged",
			from: "dyzain",
			into: "main",
			text: "Гілку «dyzain» злито в «main»",
			hint: "Надрукуй `git merge dyzain`, виправ файл, `git add` і `git commit`."
		},
		{
			type: "noConflict",
			text: "У файлах немає позначок конфлікту",
			hint: "Прибери рядки <<<<<<< HEAD, ======= і >>>>>>> dyzain і збережи файл."
		},
		{
			type: "clean",
			text: "Злиття закомічено, папка чиста",
			hint: "Після виправлення: `git add zagolovok.txt` і `git commit -m \"...\"`."
		}
	]
};
/** The made-up server address of the class site. */
var CLASS_SITE = "https://hub.edu/8a/sait.git";
var PORTFOLIO = "https://hub.edu/uchen/portfolio.git";
var classSite = [
	{
		op: "server",
		url: CLASS_SITE
	},
	{
		op: "classmate",
		url: CLASS_SITE,
		author: "Оля",
		message: "Перша сторінка",
		files: { "index.html": "<h1>Сайт 8-А класу</h1>\n<p>Привіт! Це наш клас.</p>" }
	},
	{
		op: "classmate",
		url: CLASS_SITE,
		author: "Тарас",
		message: "Розклад уроків",
		files: { "rozklad.txt": "Понеділок: алгебра, історія, інформатика" }
	}
];
var cloned = [...classSite, cmd(`git clone ${CLASS_SITE}`)];
/** All exercises in the order of the page. */
var scenarios = [
	init,
	firstCommit,
	history,
	restore,
	staging,
	branch,
	branchCommit,
	mergeFastForward,
	mergeTwo,
	conflict,
	{
		id: "g10-git-clone",
		grade: 10,
		topic: ScenarioTopics.Team,
		title: "Копія з сервера",
		summary: "git clone: забрати проєкт з усією історією",
		task: [
			`Однокласники вже почали сайт класу. Він лежить на сервері за адресою \`${CLASS_SITE}\`.`,
			`Склонуй проєкт: \`git clone ${CLASS_SITE}\``,
			"Подивись історію: `git log`. Хто з однокласників що зробив?"
		],
		setup: classSite,
		goals: [
			{
				type: "remote",
				text: "Проєкт склоновано з сервера",
				hint: `Надрукуй \`git clone ${CLASS_SITE}\`.`
			},
			{
				type: "hasCommitBy",
				author: "Тарас",
				branch: "main",
				text: "У тебе вся історія, і коміт Тараса теж",
				hint: "`git clone` забирає всі коміти з сервера."
			},
			{
				type: "ran",
				command: "git log",
				text: "Ти подивився історію `git log`",
				hint: "Надрукуй `git log`."
			}
		]
	},
	{
		id: "g10-git-push",
		grade: 10,
		topic: ScenarioTopics.Team,
		title: "Відправ на сервер",
		summary: "git push: поділитися своїми комітами",
		task: [
			"У тебе копія сайту класу. Створи файл «hurtky.txt» (кнопка **＋ Файл**) зі списком гуртків.",
			"Збережи його комітом: `git add hurtky.txt` і `git commit -m \"Список гуртків\"`.",
			"Твій коміт поки лише на твоєму комп'ютері. Відправ його на сервер: `git push`.",
			"Подивись на граф сервера: там з'явився твій коміт."
		],
		setup: cloned,
		goals: [{
			type: "committed",
			path: "hurtky.txt",
			branch: "main",
			text: "«hurtky.txt» є в коміті",
			hint: "Створи файл, тоді `git add` і `git commit`."
		}, {
			type: "pushed",
			branch: "main",
			text: "Сервер має всі твої коміти",
			hint: "Надрукуй `git push`."
		}]
	},
	{
		id: "g10-git-pull",
		grade: 10,
		topic: ScenarioTopics.Team,
		title: "Зміни однокласниці",
		summary: "git pull: забрати нові коміти з сервера",
		task: [
			"Поки ти відпочивав, Оля відправила на сервер новий коміт. Порівняй граф сервера зі своїм.",
			"Забери зміни: `git pull`.",
			"Перевір: у папці з'явився файл «foto.txt», а в `git log` — новий коміт Олі."
		],
		setup: [...cloned, {
			op: "classmate",
			url: CLASS_SITE,
			author: "Оля",
			message: "Сторінка з фото",
			files: { "foto.txt": "Фото з екскурсії до Карпат" }
		}],
		goals: [{
			type: "committed",
			path: "foto.txt",
			branch: "main",
			text: "Коміт Олі з «foto.txt» тепер у тебе",
			hint: "Надрукуй `git pull`."
		}, {
			type: "clean",
			text: "Папка чиста",
			hint: "`git status` покаже, що не так."
		}]
	},
	{
		id: "g10-git-pull-push",
		grade: 10,
		topic: ScenarioTopics.Team,
		title: "Спершу pull, потім push",
		summary: "Сервер відмовив: як поєднати свої й чужі коміти",
		task: [
			"Ти зробив коміт із новинами, але Тарас встиг першим відправити свій коміт на сервер.",
			"Спробуй `git push`: сервер відмовить, бо в тебе немає коміту Тараса.",
			"Забери його: `git pull`. Git зіллє твій і його коміти в коміт злиття.",
			"Тепер `git push` спрацює. Подивись на обидва графи: вони однакові."
		],
		setup: [
			...cloned,
			write("novyny.txt", "Новини: наш клас переміг у конкурсі читців!"),
			cmd("git add novyny.txt"),
			cmd("git commit -m \"Новини класу\""),
			{
				op: "classmate",
				url: CLASS_SITE,
				author: "Тарас",
				message: "Розклад на вівторок",
				files: { "rozklad.txt": "Понеділок: алгебра, історія, інформатика\nВівторок: фізика, мова, фізкультура" }
			}
		],
		goals: [
			{
				type: "committed",
				path: "rozklad.txt",
				branch: "main",
				contains: "Вівторок",
				text: "Коміт Тараса тепер у тебе",
				hint: "Надрукуй `git pull`."
			},
			{
				type: "committed",
				path: "novyny.txt",
				branch: "main",
				text: "Твої новини на місці",
				hint: "Не скасовуй свій коміт: `git pull` поєднає обидва."
			},
			{
				type: "pushed",
				branch: "main",
				text: "Сервер має твій коміт і коміт злиття",
				hint: "Після `git pull` надрукуй `git push`."
			}
		]
	},
	{
		id: "g10-git-remote",
		grade: 10,
		topic: ScenarioTopics.Team,
		title: "Свій проєкт на сервері",
		summary: "git remote add і git push -u: перша відправка",
		task: [
			`У тебе є проєкт «Портфоліо» з комітами, а на сервері створено порожній репозиторій \`${PORTFOLIO}\`.`,
			`Підключи сервер: \`git remote add origin ${PORTFOLIO}\`. Назва «origin» — звичайне ім'я головного сервера.`,
			"Відправ гілку вперше: `git push -u origin main`. Параметр -u запам'ятовує зв'язок, тож далі досить `git push`."
		],
		setup: [
			{
				op: "server",
				url: PORTFOLIO
			},
			cmd("git init"),
			write("pro-mene.txt", "Привіт! Я вчуся програмувати."),
			cmd("git add ."),
			cmd("git commit -m \"Про мене\""),
			write("proekty.txt", "1. Гра «Лабіринт» на Python"),
			cmd("git add ."),
			cmd("git commit -m \"Мої проєкти\"")
		],
		goals: [{
			type: "remote",
			text: "Сервер «origin» підключено",
			hint: `Надрукуй \`git remote add origin ${PORTFOLIO}\`.`
		}, {
			type: "pushed",
			branch: "main",
			text: "Гілку «main» відправлено на сервер",
			hint: "Надрукуй `git push -u origin main`."
		}]
	}
];
// src/scenarios/solutions.ts
/** A correct way through each exercise: the tests check that it meets every goal. */
var referenceOps = {
	"g8-git-init": [cmd("git init"), cmd("git status")],
	"g8-git-first-commit": [
		cmd("git add ."),
		cmd("git commit -m \"Перший вірш\""),
		cmd("git status")
	],
	"g8-git-history": [
		{
			op: "write",
			path: "virsh.txt",
			content: "Сонце сходить над рікою,\nПтах співає за горою.\nРядок три"
		},
		cmd("git add virsh.txt"),
		cmd("git commit -m \"Друга строфа\""),
		cmd("echo \"Рядок чотири\" >> virsh.txt"),
		cmd("git commit -am \"Третя строфа\""),
		cmd("git log --oneline")
	],
	"g8-git-restore": [
		cmd("git diff"),
		cmd("git restore virsh.txt"),
		cmd("git status")
	],
	"g8-git-staging": [
		cmd("git add virsh.txt"),
		cmd("git status"),
		cmd("git commit -m \"Нова строфа\"")
	],
	"g9-git-branch": [
		cmd("git branch sport"),
		cmd("git branch"),
		cmd("git switch sport")
	],
	"g9-git-branch-commit": [
		write("sport.txt", "Футбол: 9-А переміг 3:1"),
		cmd("git add sport.txt"),
		cmd("git commit -m \"Новина про матч\""),
		cmd("git switch main")
	],
	"g9-git-merge": [cmd("git branch"), cmd("git merge pogoda")],
	"g9-git-merge-commit": [cmd("git merge anekdoty")],
	"g9-git-conflict": [
		cmd("git merge dyzain"),
		write("zagolovok.txt", "Газета «Перерва» 9-А класу"),
		cmd("git add zagolovok.txt"),
		cmd("git commit -m \"Вирішив конфлікт\"")
	],
	"g10-git-clone": [cmd(`git clone ${CLASS_SITE}`), cmd("git log")],
	"g10-git-push": [
		write("hurtky.txt", "Шахи, робототехніка, хор"),
		cmd("git add hurtky.txt"),
		cmd("git commit -m \"Список гуртків\""),
		cmd("git push")
	],
	"g10-git-pull": [cmd("git pull"), cmd("git log --oneline")],
	"g10-git-pull-push": [
		cmd("git push"),
		cmd("git pull"),
		cmd("git push")
	],
	"g10-git-remote": [cmd(`git remote add origin ${PORTFOLIO}`), cmd("git push -u origin main")]
};
export { CLASS_SITE, CONFLICT_END, CONFLICT_MIDDLE, CONFLICT_START, DEFAULT_AUTHOR, DEFAULT_BRANCH, FOLDER, HELP, MAX_COMMAND_LENGTH, MAX_FILES, MAX_FILE_LENGTH, MAX_OPS, PORTFOLIO, REMOTE_NAME, ScenarioTopics, TOPIC_TITLES, allMet, ancestors, applyOp, buildWorld, changedNames, checkGoal, checkGoals, copyHistory, diffLines, emptyRepo, emptyWorld, fail, fileNames, gitAdd, gitCommit, gitConfig, gitDiff, gitInit, gitLog, gitRestore, gitStatus, hasConflictMarks, headId, headTree, historyOf, isAncestor, isClean, isFileName, layoutGraph, line, makeCommit, mergeBase, mergeTrees, needRepo, outLines, parseOps, referenceOps, removeFile, replay, runCommand, sameFiles, saveFile, say, scenarios, shortHash, statusOf, tokenize, withFile, withRepo, withoutFile };
