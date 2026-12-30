# Projector

A plugin for Claude Code that takes one change of a project from an idea to a release. You decide what counts as done, Claude decides how to get there, and a lock asks for the proof.

It works in any project that has git: any language, new or old, with GitHub or without. It grew in [TrueStart](https://github.com/MrShevch/TrueStart), a Start menu for Windows, and its examples come from there. Everything in it is in English; Claude speaks Russian to you, and the phrases it waits for are Russian.

## How it works

| Gate | Opens with | What must be true |
|---|---|---|
| 1. Plan | You say **"Утверждаю план"** | The plan is complete: web research with links, scenarios, your decisions, what may get worse |
| 2. Commit | You see a demo and say **"Принимаю"**, then `step.js check` passes | Every scenario has a result with evidence; tests, linter and build pass; nothing is left unfinished; no key or password in any commit |
| 3. Merge | The pull request holds exactly what was checked; without GitHub a local merge of exactly that | The same proof. Never a direct or forced push to the main branch |
| 4. Release | You say **"Выпускай"** | One approval for each release. A project that publishes nothing has no such step |

Between the gates Claude is free: it chooses the order, tries prototypes, writes code itself or with agents. The locks are hooks, so they hold even when Claude forgets a rule.

`/feature` is a base with four parts that Claude loads by itself, you do not see them in the menu: `plan`, `mockup`, `work`, `ship`. A lock makes sure of it: without `plan` no approval, without `work` no change of code, without `ship` no commit, push or merge.

Beside them stands `test`, which Claude loads whenever it plans or writes tests. A usual test says "do A, see B" and finds the mistake somebody thought of. Here the tests begin with rules, "whatever somebody does, X holds", and a script goes through the states, inputs and failures. This is what you will notice:

- **Every check runs all scripts that were kept,** also those for the look, not only what failed. It takes longer. Beyond five minutes Claude tells you the time and how it could be faster.
- **A bug stays repaired by a script.** A line in a list of manual checks no longer passes the lock, unless it says why only a person can see it.
- **Slower than before is a fault,** not only slower than a limit: the old and the new version run in turns, where the plan touches speed or memory, and before every release.
- **One question in each project:** Claude may ask for a library that makes random inputs. "No" is a possible answer.

A second skill, `projector:apple-design`, holds the design rules: Apple's guidelines translated to the platform a thing lives on. It is part of `feature` and plays no role in a project without a visible interface: Claude loads it before it draws the first mockup of anything visible that is new or reworked, and a plan whose picture you were asked about without these rules is not approved. You can also ask for a review: "Проверь дизайн сайта". Whether the design is good no lock checks, you judge it.

A third skill, `projector:release`, gets the whole project ready for a release: "Подготовь релиз". Claude audits all of the code, runs every test, compares speed and memory with the last release, puts mistakes in on purpose to see whether the tests notice, shows you in a plan what it wants to repair, repairs it, runs everything again and raises the version. The gates and phrases are the same.

A fourth skill, `projector:fix`, is for a problem: `/projector:fix` and what bothers you. You alone say what a problem is, also when it was built exactly as you once approved and you only see it now. Most of the time goes into research, not into code: Claude questions the present solution, reads rules, documentation and studies, looks how others do it, then tells you why it is a problem and which solutions there are. A fault in the code goes the same way. Give it time, such a chat may take hours. The gates and phrases are the same.

A fifth skill, `projector:security`, looks for holes before a stranger finds them. Claude loads it by itself when a change touches the border of the program: who sends it data, rights, secrets, calls outward, updates, money. Then rules run through every entrance, a map lists all the program takes from outside, and an agent with the code in hand attacks a copy of your program, before a release three of them. You can also ask: "Проверь безопасность". Then nothing is changed, you get a list, and each hole is repaired in a chat of its own. An open hole is never described in public. Whether an attack was any good no lock sees.

A sixth skill, `projector:connect`, prepares a project for all of this, once: see [Connecting a project](#connecting-a-project).

## Installation

You need, on Windows:

- Claude Code (tried with 2.1.351) and a strong model. The gates leave the way open, and a weaker model may need more guidance than they give.
- Node.js 24 or newer and Git 2.35 or newer with Git Bash.
- For projects on GitHub: GitHub CLI in `C:\Program Files\GitHub CLI\`, signed in.
- What the project itself needs to build and test.

The plugin [ponytail](https://github.com/DietrichGebert/ponytail) by Dietrich Gebert holds the rules for writing code, and the locks wait for its level `ultra`. **You need it too;** the marketplace of Projector offers it. If you have it already, from wherever, skip its command below.

Open PowerShell **in the folder of your project** and put Projector beside it:

```powershell
git clone https://github.com/mrshevch/projector.git ../Projector
```

A clone, not the address of the repository in the next command: the plugin is then read in place and keeps its private history of your plans (`history/`) in that folder, where an update does not touch it.

```powershell
claude plugin marketplace add "../Projector" --scope local
```

```powershell
claude plugin install projector@projector --scope local
```

```powershell
claude plugin install ponytail@projector --scope local
```

At the start of each chat Projector looks whether `ponytail` is there, and Claude tells you if it is not.

**Better `--scope local`,** once in each project. With `user` it would be on everywhere: silent in projects that are not connected, but a mistake in a lock or a missing Node would then stop all of them. `project` would write this plugin into the project's own repository.

Then open a **new** chat in that folder and connect the project.

## Connecting a project

Until a project is connected the locks are silent: you work, commit and push as ever. Connected means that it has a **profile** you have approved, a short list of facts: the main branch, GitHub or not, what is code and what is not, which commands check it, which documents every change updates, how you try a
version, what is installed and what is published. Without it the locks would not know what to guard.

Say **"Подключи проект"**. Claude reads the project, writes the profile, runs its checks and shows you a table. You read it and say **"Утверждаю профиль"**. Without this phrase a profile neither holds nor changes, because it decides what the locks look at.

| Your project | What happens |
|---|---|
| **Has code and git** | As above. Checks that fail today are repaired first, still without locks |
| **Has no git** | Git is required. Claude proposes `git init` and a first commit, and does both after your yes |
| **Is not on GitHub** | The same. The merge is then a local one, under the same lock |
| **Is completely new and empty** | You connect it without checks. The first feature builds the skeleton and the first test; its commit waits until you have approved a profile with working checks. So here the phrase comes twice |

Read two lines of the table with care: what stays **free**, because no lock looks at it, and the **number of tests** that ran, because a command that tests nothing passes too.

A test command, a folder or the main branch changes later? "Измени профиль: ...", then the phrase again.

Ask "Что сейчас в работе?" in a new chat to see that it holds: Claude names the skill `projector:feature` and says whether a feature is unfinished. If it does not, run `claude plugin list` in that folder: `projector@projector` and a `ponytail` have to be `enabled`.

Your own `CLAUDE.md` prescribes a way of working for all projects? Add a line to it: "In a project connected to Projector its workflow replaces the tiers S, M and L."

| You want to | Command, in the folder of the project |
|---|---|
| Get a new version | `git -C ../Projector pull`. It is loaded in place: the locks change at once, also in a running chat; for a new or changed skill open a new chat, or type `/reload-plugins` |
| Switch it off for a while | `claude plugin disable projector@projector --scope local` |
| Switch it on again | `claude plugin enable projector@projector --scope local` |
| Remove it | `claude plugin uninstall projector@projector --scope local`, the same for `ponytail@projector` if you installed it, then `claude plugin marketplace remove projector` |

## Using it

1. **Open a new chat in the folder of the project** and say what you want, in your own words. One chat takes one feature or one bug. A question gets an answer and starts nothing.
2. **Answer the questions.** Usually three to five, about what you will see or feel, what is hard to undo, what gets worse. The rest Claude decides and lists for you.
3. **Read the plan and approve it:** "Утверждаю план". This is also the permission to commit, push and merge this feature. Until then Claude thinks with the effort Extra, afterwards with Medium; the level in the menu of the chat holds only until the skill is loaded.
4. **Let it work.** Mouse and keyboard may move by themselves for a while; Claude says so before. You can write at any time: something new becomes one more scenario.
5. **Watch the demo.** Before anything is documented or merged Claude shows you the new version at work: pictures step by step, a recording, or what it prints. You install nothing. You also see what is "not checked" or not built yet, and what the checker found.
6. **Decide.** Write what you do not like; it is repaired and shown again. **"Принимаю"** lets Claude go on: documents, commit, merge.
7. **"Выпускай"** publishes a release.

### What you can say

A phrase counts only as the whole message, or as a button with exactly this text. "Ок, но ..." is a change, not an approval.

| You say | What happens |
|---|---|
| "Утверждаю профиль" | This project is connected, or its changed profile holds from now on. Counts only in the chat that has just shown it to you |
| "Утверждаю план" | The plan holds from now on. If it is incomplete, you see what is missing and nothing is approved. A changed plan needs it again |
| "Устанавливай" | One installation on this PC. Claude does not ask for it; say so if you want to try the program yourself |
| "Принимаю" | The demo is good, and the code as it is at this moment is accepted: documents, commit and merge follow. If the program changes after that, you are asked again |
| "Выпускай" | One release |
| "Оставить" | Only as the answer to a question: this shortcut, or this bug, may stay, or this line is no key or password |
| "Закрыть" | Only as the answer to a question: this feature is given up |
| "Сними замки" | For emergencies: gates 1 to 3 are open for the rest of this chat. Pushing to the main branch, installing and releasing stay locked. Is the profile itself broken, the lock does not know what installs: then only pushing and GitHub releases do |

### Where things are

Each feature has a folder in the project, `specs/features/<date>-<name>/`, which Git ignores:

| File | What it is |
|---|---|
| `plan.md` | What you approved |
| `proof.md` | Each scenario with its result and evidence |
| `review.md` | The checker's report, word for word |
| `evidence/`, `mockups/` | Pictures, measurements, variants to choose from |
| `check.log` | What the last check printed |

The profile you approved lies in `.git/projector/`, its draft in `specs/project.json`; neither is published.

Claude calls the commands of `step.js` (`profile`, `start`, `resume`, `work`, `check`, `close`, `status`). You do not have to; ask "Где мы сейчас?" instead.

## Getting the best result

**Say what you want to see, not how to build it.** "The list must stay open while I move the pointer to it" beats "add a delay of 400 ms": the first can be checked and leaves room for a better way. If you do insist on a way, say that too.

**Put your attention into the scenarios.** They are the most valuable minutes you spend: only what stands there gets proven. Ask yourself:

- Is everything there that would annoy me if it were missing?
- Does each row say what I will *see*, with a number where speed or size matters?
- What must *always* be true, whatever I do? "Nothing I typed is ever lost" is worth more than ten examples.
- What about twice quickly, cancelled halfway, nothing there, very many, two monitors, another language?

**Say what must not break,** also things that seem obvious. Claude knows what is written down, not what you are used to.

**Read three parts of the plan twice:** `May get worse`, `Will not be` and `Decided by Claude`. Turn any line you do not like into a question. A change costs a minute now and an hour later.

**Choose with your eyes and with numbers.** Anything visible comes to you as two or three pictures at real size before the code is written, with a question about the look alone. "None of them, change this" is a good answer. A plan with a picture you were never asked about is not approved. For anything about speed or memory ask for prototypes measured under the same conditions.

**Leave the checker on** (`Checker: yes`) for everything you can see or that has several paths. It did not write the code, so it looks for what the author did not think of. For a one-line change `no` is right.

**Do not steer every step.** Rules about the way of working hold a strong model back. Give the goal, the limits and the means to see the result, then judge the result. If something goes wrong, add a scenario or a test, not a rule.

**Give it eyes.** The trial build, a separate copy of the program with scripted input and pictures, is what lets Claude see its own work. Your project has none and you can see or time what it does: **make it the first feature.**

**Say "Оставить" rarely.** Each time it leaves something unfinished in the project on purpose.

**Keep a feature small enough to judge in one sitting.** Two wishes that have nothing to do with each other are two chats.

**Take "not checked" seriously.** It is the honest list of what nobody has seen yet. Go through it before "Выпускай".

**Do not lift the locks because one is in the way.** Ask Claude what it refused and why. If the lock is wrong, repair it here, in a chat of this folder.

A good first message, from TrueStart:

> Когда я веду мышь от строки к её списку по диагонали, список закрывается. Он должен оставаться, пока указатель движется к нему, и открываться так же быстро, как сейчас. Настроек не добавляй.

It says what happens, what should happen, what must not get worse and what is not wanted. It does not say how.

## When something is stuck

| What you see | What to do |
|---|---|
| "The plan is NOT approved" | The lines below say what is missing. Claude repairs it and shows the plan again |
| "The plugin ponytail is not installed" or "switched off" | The locks hold, but no code can be changed. Run the command Claude names, then open a new chat |
| "First call the Skill tool ... ponytail" | Claude does this itself. If it cannot, `ponytail` is missing or switched off: see the line above |
| The chat got long or was closed | Open a new one and say "Продолжай <name>". The plan and the results are kept; the approval still holds |
| "The lock is broken" | A mistake of the plugin. Open a chat in this folder and paste the message. If you cannot wait: "Сними замки" |
| "This project is not connected" | Say "Подключи проект", or go on without the workflow |
| The profile is broken, or there are features and no profile | Everything that writes is refused, so that no project loses its locks unnoticed. "Подключи проект" makes a new one. Checks have to be repaired first: "Сними замки" |
| Claude does not follow the workflow at all | The chat was not opened in the folder of the project, the project is not connected, or the plugin is off: `claude plugin list` |

## Limits

- A lock sees that something was proven, not that the proof is good. That is what the checker and your own look are for. It sees that a bug has a name in a test file, not that anybody runs that file.
- That tests by rules find more was measured on one menu and one project in Rust. For sites, servers and phones it is a forecast. A slowdown nobody thought of shows only before a release.
- Keys and passwords are found by their form or by a name such as `password` beside them. A password in a sentence is not seen. Never paste a real one into the chat: the locks keep it out of their records, but not out of the chat itself.
- "No hole was found" is not "there is none". The numbers behind the security skill come from one small service.
- Which rules a project has beside these, such as files that belong to somebody else, no lock knows. Claude reads them when it connects the project.
- Shell commands are read, not run: a script that hides a forbidden command is not seen. The locks stop haste, not bad intent.
- That this way gives better results than the 21 steps before it is a forecast, based on published research. It has not been measured here yet.

## Changing the plugin

Work on this folder in its own chat, never in a chat of another project. A saved change of a lock holds at once in every connected project. Start with [AGENTS.md](AGENTS.md); what the scripts check is in [docs/contract.md](docs/contract.md), and why it is built this way in [docs/design-four-gates.md](docs/design-four-gates.md) and [docs/design-any-project.md](docs/design-any-project.md).

```powershell
node --test "locks/*.test.js"
```

## License

[MIT](LICENSE).
