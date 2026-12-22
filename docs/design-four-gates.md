# Design: four gates

Status: approved by the user on 2026-12-22 ("Утверждаю дизайн"). Not built yet.
**[user]** = the user said it. Everything else is Claude's proposal. The user chose the direction ("Пиши дизайн") after two rounds of research.

## Why

- The plugin must not hold back a frontier model such as Opus 5.6, and the user must keep control. **[user]**
- The model should be able to show what it can do, and the result should be of high quality. **[user]**

One sentence: **the user decides what counts as done, the model decides how to get there, and a lock asks for the proof.**

Goals: fewer stops for the user, each one about something that matters; no forced step that adds nothing; a result that was seen working.

Must not happen: something reaches `main`, the user's PC or the public without the user's word; the model presents its own idea as the
user's; a document is filled in only because a lock wants it.

## What the research says

| Finding | Source | How sure |
|---|---|---|
| Fixed workflows and tools help weaker models and hold back frontier ones. Opus 5.5: 61.9% at $3.38 against 54.9% at $4.91 in Claude Code; Sonnet 5.5 the other way round, 34.9% against 41.6% | [FreeHand](https://arxiv.org/abs/2612.02442) | Measured without a user, not on Opus 5.6 |
| Permissions and budgets belong to the environment, the way of working to the model. A freedom is only real together with the tool for it | FreeHand | The authors' conclusion |
| Skills that force one heavy way with no light one do harm | [SkillsBench](https://arxiv.org/abs/2602.12670) | Measured, 13 of 87 tasks got worse |
| Asking about an unclear task: 54.8% solved without, about 70% with, about three questions a task | [Ask or Assume](https://arxiv.org/abs/2603.26233) | Measured on Sonnet 4.5 with a simulated user |
| Thinking of awkward cases first is worth more than any other single part: 23.7 points | [SolidCoder](https://arxiv.org/abs/2604.19825) | GPT-4o, small tasks |
| An agent that drives the running program finds what the code does not show | [Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | Observed, no numbers |
| A separate checker that uses the program found functions that did nothing, for about 8% of the cost. Not worth it for easy work | [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps) | One project |
| More review rounds add false findings; more tests do not solve more tasks | [2603.16244](https://arxiv.org/abs/2603.16244), [2602.07900](https://arxiv.org/abs/2602.07900) | Measured, other models |

From TrueStart itself: 166 scenarios of the form "an action meets an awkward condition", 123 of them run with scripted input on a trial build, found 15
bugs that the usual checks had missed. That trial build still compiles from today's source (tried on 2026-12-22, 39 s; not started).

For this plugin with Opus 5.6 all of this is a forecast until "Measuring" below is done.

## Today

- 21 steps in one fixed order for every feature, "however small": 20 calls of `step.js`, at least 6 stops, 8 documents.
- Quotas: three research candidates, five decision topics, one test per requirement.
- The chat, which has heard the user, may not write a line of code. The agent that may has heard nothing.
- Code may not be changed through the shell. Any change of `plan.md`, also of a task or a typo, cancels the approval.
- `check` says that a command failed, but not what it printed.
- The plugin has never run in a real chat of TrueStart. There are no features in the old format, so nothing has to be converted.

## Approaches

| Option | What it is | Why (not) |
|---|---|---|
| Trim the steps | The 21 steps stay, quotas go, steps can be skipped | Cheap, but the order and the chat as a mere dispatcher stay |
| **Four gates** | Locks check results at four points. Between them the model is free | **Chosen by the user**, with scenarios, trial build and checker |
| Like FreeHand | Only bans: push, installation, release | The user loses the approved plan and the proof |

## The four gates

| Gate | Opens with | What the lock asks for |
|---|---|---|
| 1. Plan | "Утверждаю план" | A complete `plan.md` |
| 2. Commit | `step.js check` passes on exactly these files | Everything in the plan is proven |
| 3. Merge | The pull request holds the checked files | As today |
| 4. Installation, release | "Устанавливай", "Выпускай" | As today |

There is no order of steps inside a gate. The skill says what a good result is and why, not in which order to reach it.

### Gate 1. The plan

`plan.md` is one page and holds only what the user agrees to. Tasks, research and notes are the model's own files in the feature's folder; no lock
reads them. So the approval is cancelled only when the agreement itself changes.

| Part | What it says | The lock refuses |
|---|---|---|
| `## Goal` | `Was:` and `Will be:`, through the eyes of the person who uses the program | Empty |
| `## Cause` (bug only) | The line or condition, and the evidence that it is this one | Empty |
| `## Promised before` | What must not break, each with its source, or `None: <reason>` | No source |
| `## Scenarios` | `Id \| Do \| See \| From`, see below | No row, an empty cell, an id twice, `From` other than `user` or `assumption` |
| `## Your decisions` | `Id \| Question \| Chosen \| Instead of`, or `None: <reason>` | `Chosen` was never said by the user in this feature |
| `## Decided by Claude` | One line each: what, why, what was rejected; or `None.` | Empty |
| `## May get worse` | Memory, time, size, habits, with numbers | Empty |
| `## Will not be` | What one could expect and does not get | Empty |
| `Look:` | `unchanged`, or the mockup the user chose | The file does not exist |
| `Checker:` | `yes`, or `no, <reason>` | Anything else |

No placeholder and no empty words ("TBD", "handle edge cases") anywhere in the file.

**Questions.** The model asks what would change the result and what neither the project nor the request answers: behaviour, errors, limits. One at a time,
each with options and a recommendation. Usually three to five. No topic is compulsory.

**Scenarios** replace requirements, golden path and the list of tests. One row: what somebody does and what they then see, with a number
wherever one is possible.

| Id | Do | See | From |
|---|---|---|---|
| S1 | Rest on "All apps" until its list is open, move to "Documents" | Its list is on the screen within 100 ms, worst of 20 | user |
| S2 | Press on one row, release on another | Nothing starts | assumption |

- The main path comes first, from the first screen to the last, with the texts word for word, and how to undo it. This is the golden path. **[user]** (B5)
- Then the awkward ones. A new agent proposes them (`projector:checker`, first job), because whoever plans the code thinks of the paths it is
  built for. The chat drops what does not matter. For a small change the chat may write them itself.
- Resources are scenarios too: "Open the menu 20 times" -> "first frame within 50 ms, worst of 20; memory not above today's 1 MB".

**Whose decision.** The user gets a question when a choice

1. can be seen or felt by the people who use the program,
2. is hard to undo: a data format, a public interface, the security model, a name that gets published,
3. adds a dependency or a service,
4. makes something worse, or
5. goes against something the user has said before.

Everything else the model decides and lists under `## Decided by Claude`. The user reads the list before approving and can turn any line into a
question. So no decision is silent, but not every one is a stop.

**Research** goes as deep as the question needs. What stays: a number is measured or called a forecast; "within the limit" is no reason to stop looking;
"do without it" is always considered; if resources matter, the lower bound comes first.

**Prototypes** may be written before the approval, in copies of their own: `step.js work proto/<name>`. For the hardest open question two or three, chosen
by measuring. A prototype is never committed, pushed or merged. What is worth keeping is brought into the feature's copy after the approval.

### Gate 2. The commit

Between the gates the model chooses: order of code and tests, writing itself or giving tasks to agents, several at once or not, tools, shell.

`proof.md` holds three tables, filled in while working:

| Table | Columns | For |
|---|---|---|
| `## Added` | `Id \| Do \| See \| From` | Scenarios that came after the approval. `From`: `user`, `bug` or `assumption`. Ids go on from the plan |
| `## Proof` | `Id \| Result \| Evidence \| Kept as` | One row for each scenario of the plan and of `Added` |
| `## Guides` | `- <folder>: <reason>` | Folders whose guide stays as it is |

- What the user says about behaviour is written into `Added` in the same turn. It needs no new approval, because it only adds. If it contradicts the plan,
  the plan changes and is approved again.
- **A bug is a scenario that fails.** Each one found becomes a row in `Added`, is seen failing before the repair, and is kept as a manual test or a code
  test of the project. **[user]** (G4, C6) So there is no separate bug list.
- `Result`: `pass`, `fail`, `not checked`, `left by user`. `Evidence`: a file in the feature's folder, or the reason for `not checked`.
- `Kept as`: the name of a code test, the id of a manual test, or `-`.
- Two failed attempts at the same bug: start over with a clean context and another approach. After the third stop and show the user.

`step.js check` refuses when

1. tests, clippy or the build fail. **It prints the last 60 lines of the command that failed**, not only its name;
2. a scenario has no row, or its result is `fail`;
3. a `pass` has no evidence file; `left by user` was not said by the user with its id;
4. a scenario from a bug (`From: bug`, and `S1` of a bug's plan, which is the bug itself) has no `Kept as`, or a name in `Kept as` is not found in the
   copy: a code test in `src` or `tests`, a manual one in `docs/manual-checks.md` or `tests/manual/`. If product code has changed, at least one
   scenario is kept, so that no change leaves the project without a new test **[user]** (C2);
5. the plan says `Checker: yes`, and no checker has reported since the last `work`, or a scenario it saw failing has no evidence newer than its report;
6. something unfinished is in the added lines: a TODO, an empty body, a disabled test, or a `shortcut:` to which the user has not said "Оставить". **[user]** (C10, C11)
7. a new folder has no `AGENTS.md` and `CLAUDE.md`, or the guide of a touched folder has neither changed nor a line under `## Guides`. **[user]** (G10,
   said on 2026-12-22; it stands only in the stopped branch and is copied into `requirements.md`)
8. `CHANGELOG.md` has not changed **[user]** (D1), or the branch holds personal data.

It also **tells, without refusing**: evidence that is older than the code, files changed since the checker's report, READMEs that have not changed, scenarios
`not checked` or not kept as a test. The model decides what follows from it. Facts instead of rules, as FreeHand does it.

`git commit` then needs the approved plan and exactly the files `check` has seen.

### The checker

One agent, `projector:checker`, with two jobs, each time a new instance. It never writes the program.

| | First job, before the approval | Second job, before the commit |
|---|---|---|
| Gets | Goal, promises, the draft of the main path | Plan, `Added`, path of the copy, how to start the trial build |
| Does | Looks for what an awkward user, PC or moment would do | Runs the scenarios on the trial build, then `ponytail:ponytail-audit` on the changed files and what is connected **[user]** (C7) |
| Gives | Rows for `## Scenarios`, the likeliest failure first | `Id \| Verdict \| Evidence \| Note` for each scenario: `pass`, `fail`, `not seen`. Below it new findings, each with a concrete case |

- Tools: Skill, Read, Grep, Glob, Bash. It needs Bash to run the program and to save pictures.
- The hook records the second report from the agent's own last message and writes `review.md`; the chat cannot write one. A report that leaves out a scenario is
  sent back once.
- One round. Repairs are proven by their own evidence, not by another review.
- `Checker: no` is for small changes. It stands in the plan, so the user approves it. It also leaves out the audit.

### Gates 3 and 4

As today. The pull request carries the scenarios with their results and says what was not checked. After the merge `step.js close` asks `gh` whether it is
really merged and ends the feature. A bug found after the installation: a new branch, `work fix/<name>`, the same folder, a new row in `Added`.

## Who writes code

- The chat or any agent. Whoever changes product code must have started ponytail ultra; the lock checks it for each of them, as it does today for the coder.
- Product code is changed only in a copy of the feature: in a `proto/` copy at any time, in the feature's own copy after the approval. Never in the main
  checkout.
- Shell tools are allowed (`cargo fix`, `cargo fmt`, scripts). The comparison of every file with what an agent wrote goes away. In its place `check` wants at
  least one start of ponytail ultra since the last `work`, if product code has changed.
- Agents do not commit, push or use `gh`: the chat does. Nor do they start `truestart.exe`; the lock knows it by its name, so the trial build has another one.
- `agents/coder.md` stays for work that is handed out. It gets WebFetch and WebSearch: today it must read current documentation and cannot. It may answer
  `BLOCKED:` or `NEEDS_CONTEXT:` instead of handing in half a job.

## The trial build

The most valuable tool for the model, and it belongs to the project, not to the skill **[user]** (D10). A project offers one command each for: build and start an
isolated copy; act on it; give back a picture, its state and the time something took. Its guide says how.

- TrueStart has the parts in `specs/bug-hunt/scripts`, private and written for one hunt. Turning them into a permanent tool is **the first feature done by the
  new workflow**, and so also its first real test. How (a patch as today, or a build option in the source) is decided there.
- Its limits stay: real input takes the mouse and keyboard, one run at a time, one line of warning before. **[user]** (C4) What only the installed program shows is
  `not checked` until gate 4.
- A project without one, and a change that can be seen or timed: building it is the first task, and the plan says so.

## Locks

**Unchanged, also after "Сними замки":** the user's phrases; the locks' own files; no push to `main`, no forced push; `gh` past the checks; publishing;
installing. The hook still records what the user says and approves, and a broken lock still refuses (D4, D7, D8 in `decisions.md`).

| Lock | Today | New |
|---|---|---|
| Change product code | Approved plan, only the coder, ponytail ultra, the last copy | Ponytail ultra, a copy of this feature; outside `proto/` also the approved plan |
| `git commit` | Step 9, files as checked | Approved plan, files as checked, not in `proto/`, not by an agent |
| `git push`, `gh pr merge` | Step 10, files as checked | A commit that `check` has seen, not from `proto/` |
| Order of steps | 21 steps | None |

`step.js`: `start`, `resume`, `work`, `check`, `close`, `status`. `done` and `skip` go. The line under each message of the user says where things stand: "plan approved;
9 scenarios: 6 pass, 1 fail, 2 open; no checker's report yet". Commands that change something save the private history, as `done` does today.

## The skill

- Three chapters instead of five: the plan, the work, shipping. Three templates instead of eleven: `plan.md`, `plan.bug.md`, `proof.md`.
- It says what a good result looks like and why. The bad examples from TrueStart stay: they are the reasons. Together at most 12,000 characters (22,272 today).
- Rules that stay: every fact has a source or is called not checked; never present an assumption as the user's; write down at once what the user says; nothing
  outside the plan, findings elsewhere are listed; after the approval ask only at a gate, when the plan has to change, about an unfinished line, or after three failed attempts.
- Questions without a change need no feature, as today.

## What changes in what the user has said or chosen

Approving this design is the user's word for these changes and no others.

| Where | Today | New |
|---|---|---|
| Goal, G3 in `requirements.md` | The same strict order every time | The order of the four gates. Inside a gate the model chooses |
| B7 | Research before any technical choice, its result proven, held by a lock | The same rule, but only the skill holds it. Proof is asked for where a scenario names a number |
| B8, B9 | Every technical decision is a question, five fixed topics | Questions by the five criteria above; all others in a list the user approves |
| B10 | The user approves the plan together with its tasks | The user approves the plan. The tasks are the model's own notes |
| C1 | Only agents write code | The chat may write too. Ponytail ultra stays for everybody |
| B5, C6 | The golden path and the bug list are documents of their own | Both are rows in the tables of scenarios |
| C2 | New manual tests and new code tests, one for each requirement (the number is Claude's assumption) | Every bug and at least one scenario of each change is kept as a test, manual or code. The model chooses which others |
| C7 | The audit always runs | It runs with the checker, and not when the plan says `Checker: no` |
| D5 in `decisions.md` | The lock checks that the very agent that writes has started ponytail ultra | The same for file tools. For code written through the shell only that somebody has started it in this copy |
| D12 in the stopped branch `feat/no-stubs` | A reviewer that can only read | A checker that also runs the program |

The user's own `CLAUDE.md` says that ponytail stays at `full` unless they ask. In a project with this plugin the chat would switch to `ultra` before it writes code.
That needs one line there, which the user adds or allows.

`workflow.md` is frozen; it is rewritten to the gates after the approval. Requirements that are Claude's assumptions (three candidates, retelling as a stop of its own, a test
for each requirement, no line of code before the approval) are replaced by what stands here.

## The stopped branch

`feat/no-stubs` is stopped. **[user]** It stays as it is until the user says otherwise. Taken over from its commits: the scanner for unfinished lines with the user's
consent, the refusal of empty words, the name `AGENTS.md`. Taken over as text: the hand-in states. Not taken: `step.js red`, `guard`, `Seam`, weak spots, holding the
coder at hand-in, three review rounds. They prescribe a way of working, or the gate already covers them.

Part 1 of `design-any-project.md` is replaced by this design. Part 2, the profile of a project, comes after it, with two changes: `topics` goes, the command
of the trial build comes.

## Measuring

Three tasks TrueStart has already solved, each started from the commit before its solution: one wish about speed, one bug, one small feature. Three ways: without the plugin,
with today's (`fecaed8`), with the new one. The same model and effort, the same answers written beforehand.

- Counted: scenarios fulfilled out of a list written beforehand and not shown; stops for the user; cost; time; refusals of the locks.
- Three tasks show only large differences. A smaller one is not a result.
- The new one stays if it fulfils no fewer scenarios than today's and needs fewer stops. If it misses something today's catches, exactly that check comes back.
- Needs the user to sign in to `claude` in a terminal; it is signed out. Repeat it when a new model becomes the default.

## What gets worse

- The model may decide something the user would have wanted to be asked about. The list in the plan is the only net.
- With a weaker model the freedom probably does harm. The plugin is for Opus and above; chat, coder and checker use the same model.
- The locks see file tools, not what a shell command writes. Until now `check` found such changes. From now on code written through the shell can miss the
  ponytail lock and the plan lock; the commit gate still judges it like all other code.
- Whether a prototype was thrown away or grew into the feature is no longer seen. It has to pass the same gate.
- The checker has Bash, so nothing but its instructions keeps it from changing a file. `check` names files that changed since its report.
- Scenarios, trial build and checker cost time, tokens and, for real input, the mouse. The trial build has to be kept working.
- No lock sees whether a scenario is a good one, or whether the evidence shows what it claims.

## Not part of it

Other projects (part 2). The thirteen old shortcuts. Fixed effort levels for the agents: measure first. A lighter mode for small work: the plan is then simply short. Skipping
tests when only a text changed after `check`: a run takes one to two minutes.

## Order

1. Locks and `step.js`, with their tests; then `contract.md`.
2. Skill, templates, `coder.md`, `checker.md`; then `workflow.md`, `requirements.md`, `decisions.md` and the guides.
3. The trial build of TrueStart, as the first feature.
4. Measuring.

After 1 and 2 the plugin can be switched on. Code is written by an agent in ponytail ultra in a copy of this folder, because TrueStart loads the plugin from here.

## Left to the builder

- The exact form of the messages, as long as each says what is missing and what to do.
- "Newer than the report" compares the time of the evidence file with the time of the report's event.
- "Said by the user in this feature" means a recorded answer or message since `start`, as `decisions.md` is checked today.
- "Since the last `work`" does not count `proto/` and `release/` copies: a release needs no new report.
- Not tried: whether the question dialog works in a run without a window, which "Measuring" needs. If not, the answers are given as messages.
