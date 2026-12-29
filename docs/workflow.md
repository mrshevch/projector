# The workflow of a project

Status: **frozen 2026-12-22, approved by the user** ("Замораживаем"). A change needs the user's word.
Tests by rules and whole scripts in every `check` on their word on 2026-12-29 ("разрешаю изменить замороженный `docs/workflow.md`", then "Да, начинай"; D42 to D48 in `decisions.md`): marked **Now** below.
Opened to every project on their word on 2026-12-25 ("Да", `design-any-project.md`, W1 to W8). Rewritten to four gates on their word on 2026-12-22 ("Утверждаю дизайн", `design-four-gates.md`, where the reasons are). The 21 steps it had before are in the git history.
`*` marks what Claude proposed and the user approved with the whole; everything else comes from the user (`requirements.md`).

**The user decides what counts as done, the model decides how to get there, and a lock asks for the proof.***

| Gate | Opens with | The lock asks for |
|---|---|---|
| 1. Plan | "Утверждаю план" | A complete `plan.md` |
| 2. Commit | `step.js check` passes on exactly these files | Everything in the plan is proven, and the user has accepted this very code: "Принимаю" |
| 3. Merge | The pull request holds the checked files | The same proof, the checked commit |
| 4. Installation, release | "Устанавливай", "Выпускай" | One approval for each; the installation for the user's own check comes in gate 2 |

The gates come in this order. Inside a gate the model chooses the order, the depth and whether agents help.*

## Always

1. A new chat takes one feature. A question gets an answer and no feature.*
2. Every fact has a source: file and line, link, or output from this chat. Without one: "not checked".*
3. Nobody's idea is called somebody else's: "user" or "assumption".*
4. What the user says about behaviour is written down in the same turn.*
5. Nothing outside the plan is added or repaired. Findings elsewhere are listed for the user.*
6. This workflow replaces the S/M/L tiers and the superpowers process skills in this project.*
7. Each stage has a skill of its own, `plan`, `mockup`, `work`, `ship`, always loaded when the stage begins: the lock asks for it. (Decided by the user on 2026-12-23, "4 подскилла".)
8. Until the plan is approved Claude works with the effort Extra (`xhigh`), from then on with Medium. (Decided by the user on 2026-12-29.)

## Connecting, once

A project has git and a profile: main branch, GitHub or not, what is code, checks, documents, trial build, installation, release. Claude prepares and tries it, the user approves it with "Утверждаю профиль". Without this phrase it neither holds nor changes.
Until then the locks are silent. A project without code is connected without checks; its first commit of code waits for a profile that has them.

Before the approval every folder gets its `AGENTS.md` and `CLAUDE.md`, and what files say is brought into English; only the chat is in Russian. (Asked for by the user on 2026-12-26.) The texts of the program and its translations stay.*

## Gate 1. The plan

- One page: goal (was, will be), what was promised before, scenarios, the user's decisions, what Claude decided, what may get worse, what will not be. For a bug also the cause, with proof.*
- **Scenarios** say what somebody does and what they then see, with a number where one is possible.* The main path comes first: every screen, what the user understands, what happens on an error, how to undo it. Then the awkward cases,
  proposed by an agent that did not plan the feature.* **Now:** before the main path stand the rules, what holds whatever somebody does; a script runs through states and inputs. For a bug `S1` stays the bug itself. `projector:test` says how.*
- **The user decides** what can be seen or felt, is hard to undo, adds a dependency, makes something worse or goes against their word. Everything else Claude decides and lists with the reason; the user sees the list before approving.*
- Research with a search on the web before every plan, its sources in the plan. Before a technical choice also for the least use of resources and the best speed, measured or called a forecast.* Prototypes in copies of their own, thrown away.*
- What changes the look goes through a mockup stage before any code: pictures of every changed place, two or three different variants, a question of its own about the look; the same for visible changes after the approval of
  the plan. Drawings come before any prototype; a prototype for the look only where a drawing would lie, such as real blur; technical prototypes after the look is chosen. (Decided by the user on 2026-12-23, "Да, заменить"
  and "Сначала рисунки", in place of "What changes the look is shown as pictures first; the user chooses".)
- `projector:apple-design` is part of the mockup stage: whenever something visible is new, redesigned or reworked, it is loaded before the first picture and the pictures follow it, before the main work. (Asked for by the user on
  2026-12-23, in place of "The look changes: load `projector:apple-design`".)
- No code of the feature before the approval.* A changed plan is approved again.*
- What the user calls a problem in something that exists is a bug, also when it was built as planned or is a matter of taste. Every bug is researched before it is repaired, with more time and care than the code gets: why it is so,
  what rules, documentation and numbers say, which solutions there are. The questions go to the present solution, not to the user. `projector:fix` says how. (Asked for by the user on 2026-12-25.)

## Gate 2. The commit

- A branch in its own copy of the project. The chat or agents write the code, always in ponytail ultra.
- Every scenario has a result with evidence from this feature: `pass`, `not checked` with the reason, or `left by user`.* A `fail` does not pass.
- The model runs a trial build: an isolated copy of the program with scripted input and pictures.* It belongs to the project. Mouse and keyboard are taken without a question, after one line of warning.*
- What is visible is exact to the pixel from the first build on, measured before the user sees it. (Asked for by the user on 2026-12-23: "Точность отрисовки элементов должна быть хирургическая", and that the design is built exactly
  from the first minutes.) How it is measured is for the skill to say.*
- A bug is a scenario that fails. It is seen failing before the repair and kept as a test. **Now:** as one that a script runs, with the rule that catches its like; as text alone only with the reason why nobody but a person can check it.* After three failed attempts Claude stops and asks.* Only the user leaves a bug open.*
- A checker that did not write the code runs the scenarios and the audit (`ponytail-audit`). Not when the approved plan says `Checker: no`.*
- After repairs only what failed runs again, not every scenario. (Asked for by the user on 2026-12-23: the whole takes too long.) `check` still runs the code tests, linter and build whole.*
  **Now:** every `check` also runs all kept scripts for what is visible, not only those that failed. (Asked for by the user on 2026-12-29.) By hand, with real input and by eye still only what is new or failed. Speed and memory are measured where the plan touches them and before each release, never in `check`.*
- The user tries the program before the documents are written: the new version is installed on their PC from the copy, they check it by hand and either leave comments, which are repaired, or confirm that the work goes on.
  (Asked for by the user on 2026-12-23.) They get the version the checker has seen. After repairs it is installed and tried again. The confirmation is the phrase "Принимаю"; a later change of the program's code needs it again. A change
  that does not touch the program, and a release branch, need none.* Where the profile names no installation, Claude starts the program or shows its output, and "Принимаю" accepts the code of the copy at that moment.
- New tests stay in the project, manual ones and code tests: every bug and at least one scenario of each change.*
- No TODO, no stub, no disabled test. A `shortcut:` stays only with the user's consent, each one.
- The documents the profile names always, others when needed. Every new or touched folder has a guide (`AGENTS.md`, and a `CLAUDE.md` that loads it), and it is true. (Touched folders without one: asked for by the user on 2026-12-26.)
- Tests, linter and build pass on this very state. With GitHub no personal data.*

## Gate 3. The merge

- Only through `gh`: branch, pull request with the scenarios and their results, green checks, one commit with the noreply address.* The approved plan is the permission.*
- Without GitHub: a local fast-forward merge of exactly the checked commit, under the same lock.
- Never: a push to `main`, a forced push, a check bypassed.*

## Gate 4. Installation and release

- The accepted version is already on the user's PC, from gate 2. Claude offers another installation only when `main` or the release holds more than that.* A bug found after the merge gets a new `fix/` branch.*
- Claude proposes a release: version, changes, everything not checked. Second number: a new feature; third: fixes only; first: only on the user's word.
- What the profile does not name is not asked for: no installation, no release.
- One approval is one installation or one release. An approval is the whole message with exactly this phrase, written down by a script that sees the user's message, never by Claude.*

## Where Claude stops and waits

At the profile, when it is approved or has to change, at its questions while planning, at the four gates' phrases, while the user tries the program, when the plan has to change, about the look of a visible change, about an unfinished line somebody wants to keep, after three failed attempts, and where the project's `AGENTS.md` demands a yes. Nowhere else.*

Limit: a lock sees that something was proven, not that the proof is good.
