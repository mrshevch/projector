---
name: work
effort: medium
description: Gate 2 of projector:feature, from the approved plan through the demo for the user to a passed check. Load it before the first change of code, and again when a repair begins. Not on its own.
user-invocable: false
---

# Gate 2. The commit

`node "<step.js>" work` makes the branch and its copy. All code is changed there.

**Then start ponytail ultra yourself** (Skill tool, `ponytail:ponytail`, args `ultra`) before you write code, again after a compaction or in a reopened chat; typed by the user it does not count. Every
agent that writes code does the same.

## Code

You or `projector:coder` write it. An agent knows nothing of this chat: give it the copy, the scenarios word for word, decisions and promises. Several at once only on different
files. "Done" is a claim: read it. The output in which its new tests were red goes into `evidence/`, you put it there: the checker looks for it. After `BLOCKED:` or `NEEDS_CONTEXT:` change the task.

A new entrance, a field that is read from outside, a secret or a call outward goes into the map of the border at once, with who may use it (`projector:security`).

## See it work

Use the trial build early and often: a copy of the program with scripted input, pictures and times. `trial` in the profile says how, `status` prints it. None yet? Build it first if the change can be seen or timed.

- Mouse and keyboard are taken without a question, after one line: what will move, how long.
- **Input only into your own windows.** The one function that sends it first checks the window in front, for a click the one under the pointer: the trial build's or the script's own, else it
  stops with an error. "Outside" is a window the script opened. No blind Esc. (It happened in TrueStart: one hit Claude's window and stopped the chat like the user.)
- Log each input and result at once, with its time. After "interrupted by user" compare: if the script did it, say so and ask whether to go on.
- What only the real program or its host shows (in TrueStart the real Win key, in a plugin the editor it runs in) is `not checked`, and the demo says so.
- Numbers: the build of the main branch and the new one in turns, as `projector:test` says; median and worst also against the limit of the scenario. `step.js work proto/before` gives a copy of the main branch to build; has that moved on since your branch began, merge it into yours first, otherwise you see other people's changes.
- A script that measured or compared something and caught a fault stays in the project's tests, not in `evidence/`: there nobody runs it again.

## Exact to the pixel

Before you show something visible or call it done, measure it on the trial build's own pictures. The rules for it stand in `projector:test`, the project's own list beside its tests:

- Pixel rows across every edge and joint, corners enlarged, the state before laid over the state after, the pointer on the outermost pixels; at each scaling and in each look of the plan. A small picture of the whole
  hides all of this, and the rectangle of a window says nothing about what is drawn in it.
- The script compares and fails; it does not only print. (It happened in TrueStart: the log showed a last row of 61 px over a button of 64, every time, and ended with "fails: []". The user found those 3 px.)
- A number that does not fit is a bug, also when no scenario asks for it. "Windows does that" needs a measurement too.
- Never move the measuring point or widen the tolerance until it passes. (It happened in TrueStart: 1 px from the edge failed, so the test went to 4 px. The checker then found 3 dead pixels around the whole list.)
- One such bug found: look for its like on every other edge, state and look before you report.

## `proof.md`

One row for each scenario: `Result`, `Evidence` (a file in the feature's folder; look at each picture), `Kept as` (the test, or `-`). Keep what somebody could break later; at least one is new. Load `projector:test` before you write one.
A bug needs one that a script runs; a line in a `.md` or `.txt` passes only with the reason why a script cannot see it: `MT-7 (by hand: <reason>)`. Tests lie in the project, never here, where `tests` in the profile says. Manual ones, unless the project has a place of its own: `docs/manual-checks/<part>.md`; read only what you touch. Expected values come from the scenario, not the code.

- **The user says something new:** a row in `Added`, no new approval. It contradicts the plan: change the plan and ask again.
- **Something visible is new or changes:** first `projector:mockup`, a picture and a question, then its code.
- **A bug is a scenario that fails:** a row in `Added` with `bug`. See it fail, find the cause with proof, repair it, look for the same cause elsewhere. It stays as a test, with the rule that catches its like.
- **Two attempts failed:** a fresh agent and another approach. After the third stop and show the user what was tried. Only the user leaves a bug open: a question with its id, answered exactly "Оставить"; a script for it would keep `check` red, so `Kept as` says `MT-7 (by hand: left open by the user)`.
- **An unfinished line** (TODO, empty body, disabled test, `shortcut:`) does not pass. If one should stay, ask in the question dialog: the line letter for letter, whom it hits, what finishing costs; options exactly "Оставить"
  and "Доделать". A TODO never stays.

## The checker

**An attack in the plan comes first:** start a new `projector:attacker` with the card of that row, its finds become rows in `Added` with `bug` and are repaired. So the checker sees the version that holds.

`Checker: yes`: when done, start a new `projector:checker`, second job, with `plan.md`, `proof.md`, the copy, how to start the trial build, and for something visible or timed the build of the main branch. Do not tell it what you think. Each of its findings becomes a row in `Added`, or you tell the user why not.

**After repairs the scripts run whole:** they need nobody, and a repair can break its neighbours. By hand, with real input and by eye only what failed, not every scenario again, and no new checker: the user waits too long. The other rows keep their evidence. After `work fix/<name>` a new checker is due: name the failed and new scenarios, the rest it reports as `not seen`, "passed before".

## The demo

Before any document is written the user sees the new version at work and decides whether they accept it. (Asked for by the user in place of an installation: while a program is not whole, there is little to try by hand.) Skip it only when the program itself has not changed.

1. First make it worth their time: code tests, linter and the checker are done, its findings repaired.
2. Show it in the chat: the main path from its first step to its last, then what else is new, with an error among it. For each step what was done and what is then seen, taken from the program in the copy as it is now: pictures in order, a recording,
   or what it prints. Never a drawing, never a picture older than the code. Beneath it by name: every `not checked` scenario and what is not built yet. What only their own machine can show: say how to open it (`trial`).
3. Stop and wait, with the button "Принимаю". Nothing in the copy changes until they have answered: the phrase accepts the code the copy holds at that moment, and no lock sees which code the demo showed.
4. **Comments:** each one a row in `Added`, repaired as above. When all are in, show what has changed in a new demo. As many rounds as they want.
5. **"Принимаю"** holds for that code: a later change of the program, also from the main branch, needs a demo and the phrase again. A new test, or a file the profile calls `generated` or `beside`, does not. What they tried themselves and confirmed becomes `pass`, with their words in a file of `evidence/`;
   what the demo did not show stays `not checked`.

Offer no installation. The user asks for one: `projector:ship`, "Installation".

## Documents, then `check`

What `documents` in the profile names, always; in a changelog: what the user notices. READMEs and site for something new or a better number. The project's description of its architecture, an ADR for what is hard to reverse. The guide of each folder you touched, or a line under
`Guides` why it stays true. A folder without one gets it now, `AGENTS.md` and `CLAUDE.md`, in English.

`node "<step.js>" check` runs everything, in the background, every kept script too that needs no mouse, keyboard, foreign window or network. What it noticed without refusing: decide. It takes longer than 5 minutes: tell the user the time and what would make it faster. Switch nothing off yourself.
