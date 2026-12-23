---
name: work
description: Gate 2 of projector:feature, from the approved plan to a passed check. Load it before the first change of code, and again when a repair begins. Not on its own.
user-invocable: false
---

# Gate 2. The commit

`node "<step.js>" work` makes the branch and its copy. All code is changed there.

**Then start ponytail ultra yourself** (Skill tool, `ponytail:ponytail`, args `ultra`) before you write code, again after a compaction or in a reopened chat; typed by the user it does not count. Every
agent that writes code does the same.

## Code

You or `projector:coder` write it. An agent knows nothing of this chat: give it the copy, the scenarios word for word, decisions and promises. Several at once only on different
files. "Done" is a claim: read it. After `BLOCKED:` or `NEEDS_CONTEXT:` change the task.

## See it work

Use the trial build early and often: a copy of the program with scripted input, pictures and times. The project's guide says how. None yet? Build it first if the change can be seen or timed.

- Mouse and keyboard are taken without a question, after one line: what will move, how long.
- **Input only into your own windows.** The one function that sends it first checks the window in front, for a click the one under the pointer: the trial build's or the script's own, else it
  stops with an error. "Outside" is a window the script opened. No blind Esc. (It happened here: one hit Claude's window and stopped the chat like the user.)
- Log each input and result at once, with its time. After "interrupted by user" compare: if the script did it, say so and ask whether to go on.
- What only the installed program shows (the real Win key) is `not checked` until gate 4.
- Numbers: several runs, median and worst, against the scenario and the time before.

## `proof.md`

One row for each scenario: `Result`, `Evidence` (a file in the feature's folder; look at each picture), `Kept as` (the test, or `-`). Keep what somebody could break later; at least one is new.
Tests lie in the project, never here. Manual ones: `docs/manual-checks/<part>.md`; read only what you touch. Expected values come from the scenario, not the code.

- **The user says something new:** a row in `Added`, no new approval. It contradicts the plan: change the plan and ask again.
- **Something visible is new or changes:** first `projector:mockup`, a picture and a question, then its code.
- **A bug is a scenario that fails:** a row in `Added` with `bug`. See it fail, find the cause with proof, repair it, look for the same cause elsewhere. It stays as a test.
- **Two attempts failed:** a fresh agent and another approach. After the third stop and show the user what was tried. Only the user leaves a bug open: a question with its id, answered exactly "Оставить".
- **An unfinished line** (TODO, empty body, disabled test, `shortcut:`) does not pass. If one should stay, ask in the question dialog: the line letter for letter, whom it hits, what finishing costs; options exactly "Оставить"
  and "Доделать". A TODO never stays.

## The checker

`Checker: yes`: when done, start a new `projector:checker`, second job, with `plan.md`, `proof.md`, the copy and how to start the trial build. Do not tell it what you think. Each of its findings becomes a row in `Added`, or you tell the user why not.

**After repairs run only what failed**, not every scenario again, and no new checker: the user waits too long. The other rows keep their evidence. After `work fix/<name>` a new checker is due: name the failed and new scenarios, the rest it reports as `not seen`, "passed before".

## Documents, then `check`

`CHANGELOG.md` always: what the user notices. READMEs and site for something new or a better number. `docs/architecture.md`, an ADR for what is hard to reverse. The guide of each folder you touched, or a line under
`Guides` why it stays true.

`node "<step.js>" check` runs everything, in the background. What it noticed without refusing: decide.
