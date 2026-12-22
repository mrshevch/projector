# Projector: guide for coding agents

The workflow of TrueStart (the folder `Opti-windows` beside this one) as a Claude Code plugin: a skill that says what to do and locks
that refuse what is out of order. Private: it is never published and has no remote.

| Path | What it is |
|---|---|
| `docs/workflow.md` | The workflow, **frozen** by the user. A change needs their word, then the skill and the locks follow |
| `docs/requirements.md`, `docs/decisions.md` | What the user asked for and chose |
| `docs/contract.md` | What the scripts check and the formats they read. Keep it true when the code changes |
| `docs/plan.md` | How this was built |
| `skills/feature/` | The skill, one chapter per part, and the templates of a feature's documents |
| `agents/coder.md` | The only agent that may write TrueStart's code |
| `hooks/`, `locks/` | The locks, `node --test "locks/*.test.js"` |
| `history.git/` | History of TrueStart's `specs/` and `TODOS.md`, written by `step.js`. Never delete it |

- Every folder has its own `AGENTS.md` with what is easy to break there; `CLAUDE.md` beside it only loads it. A new folder gets both. Not
  `history.git/`: git alone writes there.
- Work on this folder in its own chat. In a TrueStart chat the locks refuse to change it.
- A format is written down three times: in `docs/contract.md`, in the template and in the check. Change all three.
- The skill, not the lock, says what is good work. A lock only sees that a step was done.
- A change takes effect in the next chat of TrueStart, no installation is needed.
- The tests of TrueStart belong to TrueStart. Here are only the tests of the locks themselves.
- Code is written by an agent in ponytail ultra. Files are in English, the user is spoken to in Russian.
- Local settings of Claude Code are the user's: never install, switch on or switch off the plugin yourself.
