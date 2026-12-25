# Decisions about the skill and its locks

All chosen by the user on 2026-12-22, D25 to D30 on 2026-12-23, D31 to D37 on 2026-12-25.

| # | Question | Choice | Rejected |
|---|---|---|---|
| D1 | How to hold Claude to the workflow | A skill with locks (hooks) | Text in AGENTS.md; a skill without locks |
| D2 | Where it lives | Only on the user's PC, outside the public repository | Public text with private locks; all public |
| D3 | Language of the locks | Node.js (29 ms a call, measured) | Python 39 ms; PowerShell 136-220 ms |
| D4 | What counts as an approval | The whole message is the phrase | The phrase anywhere in a message |
| D5 | Ponytail ultra | The lock checks that this very agent has started it | Rules copied into the agent; a request in the task |
| D6 | Form of the skill (replaced by D28) | One skill, chapters read when their step begins | One big file; a skill per step |
| D7 | A broken lock | Refuses and says so | Lets through with a warning |
| D8 | Switching off | "Сними замки", typed by the user, for this chat; pushing to `main` and releasing stay locked | No way in the chat |
| D9 | History of the private files | A separate local git | A private GitHub repository; none |
| D10 | Manual tests | Part of the project, they lie in the project | Tests or their scripts in the skill |
| D11 | A new `shortcut:` in the code | Only with the user's consent, each one | Free, as ponytail has it; never |
| D15 | How tightly the locks hold the model | Four gates: plan, commit, merge, installation and release. They ask for proof, not for an order | Trimming the 21 steps; only bans, as in FreeHand |
| D16 | Which decisions go to the user | Five kinds (B9 in `requirements.md`); the others in a list the user approves | Every one; none |
| D17 | Who writes code | The chat or an agent, each in ponytail ultra. For file tools the lock checks each of them (D5), for code written through the shell only that somebody has started it in this copy | Only the coding agent, only with file tools |
| D18 | Who checks | An agent that did not write the code and runs the program, one round | A reviewer that can only read; nobody |
| D19 | How manual tests lie in the project | One file for each part of the program, `docs/manual-checks/<part>.md`, so that an agent reads only what it touches. The old single file is still read until it is split | One file for all: read whole, and it grows with every feature |
| D20 | Research | Obligatory for every plan: a recorded web search, and findings with links under `## Research` | At Claude's discretion; a line of links alone, which can be written from memory; `None: <reason>`, which would become the usual answer |
| D21 | Where the plugin is published | In a public repository of its own, `mrshevch/projector`. Replaces the "only on the user's PC" of D2; `history.git/` stays on the PC | A private repository |
| D22 | Where Apple's design guidelines go | In a second skill, `projector:apple-design`; `feature` stays one skill with chapters (D6). Proposed by Claude and accepted: in the panel Windows wins over Apple, speed goes before decoration, no lock checks design | A chapter in `feature` |
| D23 | How a release of the whole project is prepared | A third skill, `projector:release`: audit, every test, repairs, the same again, new version. Asked for by the user. Proposed by Claude: it runs as one feature through the four gates and reuses the chapters, templates, checker and locks of `feature`, so neither the workflow nor the locks change | A copy of the steps in the new skill; new locks |
| D24 | Name of a chat in the panel | `<prefix>: <description>` for every command that starts a chat: `feat:` for a feature and `fix:` for a bug, both started with `/feature`, as the user asked. Chosen by Claude: `release: <version>` for `/release`, the description in Russian. The skill asks for it, no lock checks it | A hook |
| D25 | How the user comes to choose the look | A mockup stage before any code, drawings first; a prototype for the look only where a drawing would lie. Chosen by the user on 2026-12-23, after `flyout-style` was approved with a picture nobody had asked them about. Proposed by Claude: the lock takes `Look:` only when the user answered a question that names this very picture (sha256), or with `unchanged, <reason>` | A lock that only sees that the file exists; photos of a running prototype as the mockup |
| D26 | When the design rules apply | At the mockup stage, for everything visible that is new, redesigned or reworked, before the main work. Asked for by the user on 2026-12-23. Proposed by Claude: the lock takes a picture in `Look:` only when `projector:apple-design` was loaded before the question about it, because in `flyout-style` the line "load it first" stood in the skill and was not followed. Whether the picture follows the rules is still judged by the user (D22) | The line in the skill alone; a lock that judges design |
| D27 | What runs again after repairs | Only the scenarios that failed. Asked for by the user on 2026-12-23. Proposed by Claude: `check` keeps running the code tests, linter and build whole, because it proves the very files of the commit and `cargo test` took 0.6 to 3 s in six features; `release` keeps its full second round (D23) | Every scenario again; only the failed code tests in `check` |
| D28 | Form of the skill, in place of D6 | A base, `projector:feature`, and four stage skills it always loads: `plan`, `mockup`, `work`, `ship`. Asked for by the user so that nothing has to be cut to fit 12,000 characters for all together. Proposed by Claude: the lock refuses the approval, a picture in `Look:`, the first change of code, the commit, the push and the merge until the skill of the stage was loaded; that limit now holds for each skill, because Claude Code brings back at most 5,000 tokens of each after a compaction | Three skills, with the mockup inside `plan`: it was skipped once already as a part of a long text |
| D29 | How the drawing becomes exact from the first build | A rule in the base skill, and what follows from it in `plan` (exactness as scenarios), `mockup` (states before and after, every line and arrow named in the question), `work` (pixels measured before anything is shown) and the checker. Asked for by the user on 2026-12-23 after `power-menu`: three flaws and a strip of 3 px were found by them, not by Claude, though the log already held the wrong height. The form is proposed by Claude | A lock: it cannot see whether a picture is exact. The rule only in `apple-design`, which is loaded for the mockup and not for the code |
| D30 | When the user tries the program | Before the documents: the version of the copy is installed, the user checks it by hand, comments or confirms. Asked for by the user on 2026-12-23, after they had to stop `design-consistency` for it by hand. Proposed by Claude: the phrase "Принимаю", and `check` refuses until it was said about the very code of the program that is committed. The lock does not refuse to write documents earlier: it asks for proof, not for an order (D15) | Only after the merge, as before: every comment then cost a new `fix/` branch. A line in the skill alone |
| D31 | How a problem is repaired | A fourth skill, `projector:fix`: the user alone says what is a problem, research outweighs the code, for every kind of bug. Asked for by the user on 2026-12-25: they saw only later that a field each for notes and to-dos is a problem, in a picture they had chosen; of 15 features of TrueStart one was started as a bug. Proposed by Claude: it runs as a `bug` through the four gates, its findings lie in `research.md`, `feature` sends every bug to it, and the locks do not change | Bugs as before, by the plan stage alone: there a bug was only something promised that does not happen. A lock that asks for `research.md`: it cannot see whether research is good |
| D32 | How the plugin serves every project | A profile of each project, `specs/project.json`, approved by the user with "Утверждаю профиль" and kept by the hook in `.git/projector/`. The design is Claude's, approved as a whole | Guessing the commands each time; a copy of the plugin for each project; the record in `specs/features/`, which `git clean -xdf` deletes and with it, unnoticed, the locks |
| D33 | A project with no code yet | It is connected without checks; the commit of the first code waits for a second approval with checks that work | The skeleton before connecting; approving untried commands |
| D34 | "Принимаю" where nothing is installed | It accepts the code the copy holds at that moment | No phrase |
| D35 | How TrueStart moves over | A switch while its chats rest; until its profile is approved it refuses | Its values in the code as a fallback |
| D36 | Merge without GitHub | Local, `git merge --ff-only`, under the lock of `gh pr merge`; every other way to move the main branch is refused. Proposed by Claude and approved with the design | A squashed commit, which no check has seen |
| D37 | Git | Required to connect a project. Said by the user | Projects without git |

D12 to D14 belong to the stopped branch `feat/no-stubs`.

D9 since 2026-12-25: one such git for each project, in `history/`.

D2 and D9 were completed by the user the same day: everything lies in the folder `Projector`, which has its own git.

Facts behind them: a hook's refusal works in every permission mode, but `UserPromptSubmit` also fires on turns that Claude
Code starts by itself (code.claude.com/docs/en/hooks-guide). Hook input must be read as UTF-8, or the Russian phrases arrive
broken (tried 2026-12-22). In auto mode Claude may not write hooks into its own settings: the user switches the locks on.
