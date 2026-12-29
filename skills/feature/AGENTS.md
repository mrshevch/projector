# feature: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`.

| Path | What it is |
|---|---|
| `SKILL.md` | The base: the four gates, what always holds, how to start. Loaded in every chat |
| `templates/` | The documents of a feature, see [its guide](templates/AGENTS.md) |

- It says what a good result is and why, not in which order to reach it. No quotas, no lists to work off. That is the point of the four gates
  ([docs/design-four-gates.md](../../docs/design-four-gates.md)).
- The stages are skills of their own: [plan/](../plan/AGENTS.md), [mockup/](../mockup/AGENTS.md), [work/](../work/AGENTS.md), [ship/](../ship/AGENTS.md) (D28 in `docs/decisions.md`). What holds in every stage stands here, once.
- A skill holds at most 5,000 tokens, for safety 12,000 characters: after a compaction Claude Code brings back only that much of each. Never drop a rule to save room; a stage that grows too long is split.
- The text follows `docs/workflow.md`, which is frozen. Whatever changes the workflow needs the user's word and starts there.
- The names of the stage skills also stand in `locks/core.js` and `locks/lock.js`. Change both.
- Do not write that a lock holds a rule unless it does: look into [docs/contract.md](../../docs/contract.md).
- `description` in the head of `SKILL.md` decides when Claude loads the skill. Change it with care.
- The bad examples come from TrueStart, say so, and tell why a rule exists. Keep them when you shorten. Everything else speaks of "the project" and its profile, never of the commands of one.
- No manual tests and no scripts for them here: they belong to the project (D10 in `docs/decisions.md`).
