# Projector: guide for coding agents

The workflow of TrueStart (the folder `Opti-windows` beside this one) as a Claude Code plugin: a skill that says what a good result is and locks
that ask for the proof at four gates. Public since 2026-12-22 (D21 in `docs/decisions.md`): https://github.com/mrshevch/projector. Nothing personal in files or commits.

| Path | What it is |
|---|---|
| `README.md` | For the user: installation, use, how to get the best result |
| `docs/workflow.md` | The workflow, **frozen** by the user. A change needs their word, then the skill and the locks follow |
| `docs/requirements.md`, `docs/decisions.md` | What the user asked for and chose |
| `docs/contract.md` | What the scripts check and the formats they read. Keep it true when the code changes |
| `docs/design-four-gates.md` | Why it is built this way |
| `skills/feature/` | The base of the skill, and the templates of a feature's documents |
| `skills/plan/`, `skills/mockup/`, `skills/work/`, `skills/ship/` | Its stages, skills of their own. The locks ask that each was loaded |
| `skills/apple-design/` | The second skill: design rules after Apple, translated to Windows, for TrueStart's panel and site. `feature` applies them at the mockup stage; a lock sees only that they were loaded |
| `skills/release/` | The third skill: audit, every test, repairs and the new version, through the gates of `feature` |
| `skills/fix/` | The fourth skill: a problem the user names, researched before it is repaired, through the gates of `feature` |
| `agents/` | `coder` writes code, `checker` proposes awkward scenarios and runs them all |
| `hooks/`, `locks/` | The locks, `node --test "locks/*.test.js"` |
| `history.git/` | History of TrueStart's `specs/` and `TODOS.md`, written by `step.js`. Never delete it, never publish it |

- Every folder has its own `AGENTS.md` with what is easy to break there; `CLAUDE.md` beside it only loads it. A new folder gets both. Not
  `history.git/`: git alone writes there.
- Work on this folder in its own chat. In a TrueStart chat the locks refuse to change it.
- A format is written down three times: in `docs/contract.md`, in the template and in the check. Change all three.
- The skill, not the lock, says what is good work. A lock only sees that something was proven.
- A new rule needs a reason: something that went wrong without it. A frontier model does better with a goal and the means to see its result than with more steps.
- No installation is needed. A saved change in `locks/` or in a template takes effect at once, also in the chats of TrueStart that are running: look first whether a feature is open. `SKILL.md` counts from the next time it is loaded; a new skill needs a new chat or `/reload-plugins`.
- The tests of TrueStart belong to TrueStart. Here are only the tests of the locks themselves.
- Code is written by an agent in ponytail ultra. Files are in English, the user is spoken to in Russian.
- Local settings of Claude Code are the user's: never install, switch on or switch off the plugin yourself.
