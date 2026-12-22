# feature: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`.

| Path | What it is |
|---|---|
| `SKILL.md` | The four gates, what always holds, how to start. Loaded whole in every chat |
| `1-plan.md`, `2-work.md`, `3-ship.md` | One chapter for each stretch of work. The hook prints which one to read |
| `templates/` | The documents of a feature, see [its guide](templates/AGENTS.md) |

- It says what a good result is and why, not in which order to reach it. No quotas, no lists to work off. That is the point of the four gates
  ([docs/design-four-gates.md](../../docs/design-four-gates.md)).
- All four files together hold at most 12,000 characters. Something new needs something old to go.
- The text follows `docs/workflow.md`, which is frozen. Whatever changes the workflow needs the user's word and starts there.
- The names of the chapters also stand in `standing` in `locks/core.js`. Change both.
- Do not write that a lock holds a rule unless it does: look into [docs/contract.md](../../docs/contract.md).
- `description` in the head of `SKILL.md` decides when Claude loads the skill. Change it with care.
- The bad examples come from TrueStart and say why a rule exists. Keep them when you shorten.
- No manual tests and no scripts for them here: they belong to TrueStart (D10 in `docs/decisions.md`).
