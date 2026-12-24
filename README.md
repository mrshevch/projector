# Projector

A plugin for Claude Code that takes one change of [TrueStart](https://github.com/MrShevch/TrueStart) from an idea to a release. You decide what counts as done, Claude decides how to get there, and a lock asks for the proof.

It is made for this one project. Everything in it is in English; Claude speaks Russian to you, and the phrases it waits for are Russian.

## How it works

| Gate | Opens with | What must be true |
|---|---|---|
| 1. Plan | You say **"Утверждаю план"** | The plan is complete: web research with links, scenarios, your decisions, what may get worse |
| 2. Commit | You try the installed program and say **"Принимаю"**, then `step.js check` passes | Every scenario has a result with evidence; tests, linter and build pass; nothing is left unfinished |
| 3. Merge | The pull request holds exactly what was checked | The same proof. Never a direct or forced push to `main` |
| 4. Installation, release | You say **"Устанавливай"** or **"Выпускай"** | One approval for each installation and each release |

Between the gates Claude is free: it chooses the order, tries prototypes, writes code itself or with agents. The locks are hooks, so they hold even when Claude forgets a rule.

`/feature` is a base with four parts that Claude loads by itself, you do not see them in the menu: `plan`, `mockup`, `work`, `ship`. A lock makes sure of it: without `plan` no approval, without `work` no change of code, without `ship` no commit, push or merge.

A second skill, `projector:apple-design`, holds the design rules: Apple's guidelines translated to Windows, for the panel and the site. It is part of `feature`: Claude loads it before it draws the first mockup of anything visible that is new or reworked, and a plan whose picture you were asked about without these rules is not approved. You can also ask for a review: "Проверь дизайн сайта". Whether the design is good no lock checks, you judge it.

A third skill, `projector:release`, gets the whole project ready for a release: "Подготовь релиз". Claude audits all of the code, runs every test, shows you in a plan what it wants to repair, repairs it, runs everything again and raises the version. The gates and phrases are the same.

## Installation

You need, on Windows:

- Claude Code (tried with 2.1.351) and a strong model. The gates leave the way open, and a weaker model may need more guidance than they give.
- Node.js 24 or newer and Git with Git Bash.
- GitHub CLI in `C:\Program Files\GitHub CLI\`, signed in.
- What TrueStart itself needs to build: Rust with Cargo and Clippy.

The plugin [ponytail](https://github.com/DietrichGebert/ponytail) by Dietrich Gebert holds the rules for writing code, and the locks wait for its level `ultra`. It is a dependency: **it is installed together with Projector**, you do not have to add it.

Open PowerShell **in the folder of TrueStart** and put Projector beside it:

```powershell
git clone https://github.com/mrshevch/projector.git ../Projector
```

A clone, not the address of the repository in the next command: the plugin is then read in place and keeps its private history of your plans (`history.git/`) in that folder, where an update does not touch it.

```powershell
claude plugin marketplace add "../Projector" --scope local
```

```powershell
claude plugin install projector@projector --scope local
```

The answer must end with `(+ 1 dependency: ponytail)`. If you had `ponytail` from its own marketplace before, you now have it twice. Switch the older one off here, in other projects it stays:

```powershell
claude plugin disable ponytail@ponytail --scope local
```

**Always `--scope local`.** With `user` the locks would hold every project on this PC, and `project` would write this plugin into TrueStart's public repository.

Then open a **new** chat in the folder of TrueStart and ask: "Что сейчас в работе?" Claude should name the skill `projector:feature` and say whether a feature is unfinished. If it does not, run `claude plugin list` in that folder: `projector@projector` and `ponytail@projector` have to be `enabled`.

| You want to | Command, in the folder of TrueStart |
|---|---|
| Get a new version | `git -C ../Projector pull`. It is loaded in place: the locks change at once, also in a running chat; for a new or changed skill open a new chat, or type `/reload-plugins` |
| Switch it off for a while | `claude plugin disable projector@projector --scope local` |
| Switch it on again | `claude plugin enable projector@projector --scope local` |
| Remove it | `claude plugin uninstall projector@projector --scope local --prune`, which takes `ponytail@projector` with it, then `claude plugin marketplace remove projector` |

## Using it

1. **Open a new chat in the folder of TrueStart** and say what you want, in your own words. One chat takes one feature or one bug. A question gets an answer and starts nothing.
2. **Answer the questions.** Usually three to five, about what you will see or feel, what is hard to undo, what gets worse. The rest Claude decides and lists for you.
3. **Read the plan and approve it:** "Утверждаю план". This is also the permission to commit, push and merge this feature.
4. **Let it work.** Mouse and keyboard may move by themselves for a while; Claude says so before. You can write at any time: something new becomes one more scenario.
5. **"Устанавливай"** puts the new version on your PC, before anything is documented or merged. You see each scenario with "passed" or "not checked", and what the checker found.
6. **Try it yourself,** first what is marked "not checked": only a person can. Write what you do not like; it is repaired and installed again. **"Принимаю"** lets Claude go on: documents, commit, merge.
7. **"Выпускай"** publishes a release.

### What you can say

A phrase counts only as the whole message, or as a button with exactly this text. "Ок, но ..." is a change, not an approval.

| You say | What happens |
|---|---|
| "Утверждаю план" | The plan holds from now on. If it is incomplete, you see what is missing and nothing is approved. A changed plan needs it again |
| "Устанавливай" | One installation on this PC |
| "Принимаю" | You have tried the installed version and it is good: documents, commit and merge follow. If the program changes after that, you are asked again |
| "Выпускай" | One release |
| "Оставить" | Only as the answer to a question: this shortcut, or this bug, may stay |
| "Закрыть" | Only as the answer to a question: this feature is given up |
| "Сними замки" | For emergencies: gates 1 to 3 are open for the rest of this chat. Pushing to `main`, installing and releasing stay locked |

### Where things are

Each feature has a folder in TrueStart, `specs/features/<date>-<name>/`, which Git ignores:

| File | What it is |
|---|---|
| `plan.md` | What you approved |
| `proof.md` | Each scenario with its result and evidence |
| `review.md` | The checker's report, word for word |
| `evidence/`, `mockups/` | Pictures, measurements, variants to choose from |
| `check.log` | What the last check printed |

Claude calls the commands of `step.js` (`start`, `resume`, `work`, `check`, `close`, `status`). You do not have to; ask "Где мы сейчас?" instead.

## Getting the best result

**Say what you want to see, not how to build it.** "The list must stay open while I move the pointer to it" beats "add a delay of 400 ms": the first can be checked and leaves room for a better way. If you do insist on a way, say that too.

**Put your attention into the scenarios.** They are the most valuable minutes you spend: only what stands there gets proven. Ask yourself:

- Is everything there that would annoy me if it were missing?
- Does each row say what I will *see*, with a number where speed or size matters?
- What about twice quickly, cancelled halfway, nothing there, very many, two monitors, another language?

**Say what must not break,** also things that seem obvious. Claude knows what is written down, not what you are used to.

**Read three parts of the plan twice:** `May get worse`, `Will not be` and `Decided by Claude`. Turn any line you do not like into a question. A change costs a minute now and an hour later.

**Choose with your eyes and with numbers.** Anything visible comes to you as two or three pictures at real size before the code is written, with a question about the look alone. "None of them, change this" is a good answer. A plan with a picture you were never asked about is not approved. For anything about speed or memory ask for prototypes measured under the same conditions.

**Leave the checker on** (`Checker: yes`) for everything you can see or that has several paths. It did not write the code, so it looks for what the author did not think of. For a one-line change `no` is right.

**Do not steer every step.** Rules about the way of working hold a strong model back. Give the goal, the limits and the means to see the result, then judge the result. If something goes wrong, add a scenario or a test, not a rule.

**Give it eyes.** The trial build, a separate copy of TrueStart with scripted input and pictures, is what lets Claude see its own work. TrueStart does not have one as a permanent part yet: **make it the first feature.**

**Say "Оставить" rarely.** Each time it leaves something unfinished in the project on purpose.

**Keep a feature small enough to judge in one sitting.** Two wishes that have nothing to do with each other are two chats.

**Take "not checked" seriously.** It is the honest list of what nobody has seen yet. Go through it before "Выпускай".

**Do not lift the locks because one is in the way.** Ask Claude what it refused and why. If the lock is wrong, repair it here, in a chat of this folder.

A good first message:

> Когда я веду мышь от строки к её списку по диагонали, список закрывается. Он должен оставаться, пока указатель движется к нему, и открываться так же быстро, как сейчас. Настроек не добавляй.

It says what happens, what should happen, what must not get worse and what is not wanted. It does not say how.

## When something is stuck

| What you see | What to do |
|---|---|
| "The plan is NOT approved" | The lines below say what is missing. Claude repairs it and shows the plan again |
| `Dependency "ponytail@projector" is not installed` in `claude plugin list` | Projector is not loaded and **nothing is locked**. It was installed before it had a dependency. In the folder of TrueStart: `claude plugin install ponytail@projector --scope local`, then a new chat |
| "First call the Skill tool ... ponytail" | Claude does this itself. If it cannot, `ponytail` is switched off: `claude plugin enable ponytail@projector --scope local` |
| The chat got long or was closed | Open a new one and say "Продолжай <name>". The plan and the results are kept; the approval still holds |
| "The lock is broken" | A mistake of the plugin. Open a chat in this folder and paste the message. If you cannot wait: "Сними замки" |
| Claude does not follow the workflow at all | The chat was not opened in the folder of TrueStart, or the plugin is off: `claude plugin list` |

## Limits

- A lock sees that something was proven, not that the proof is good. That is what the checker and your own look are for.
- Shell commands are read, not run: a script that hides a forbidden command is not seen. The locks stop haste, not bad intent.
- That this way gives better results than the 21 steps before it is a forecast, based on published research. It has not been measured here yet.

## Changing the plugin

Work on this folder in its own chat, never in a chat of TrueStart. Start with [AGENTS.md](AGENTS.md); what the scripts check is in [docs/contract.md](docs/contract.md), and why it is built this way in [docs/design-four-gates.md](docs/design-four-gates.md).

```powershell
node --test "locks/*.test.js"
```

## License

[MIT](LICENSE).
