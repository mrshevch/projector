# feature: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`.

| Path | What it is |
|---|---|
| `SKILL.md` | The rules for every step, the list of steps, where to stop. Loaded whole in every chat: keep it under 200 lines |
| `1-brainstorm.md` to `5-release.md` | One chapter per part, read when its step begins |
| `templates/` | The documents of a feature, see [its guide](templates/AGENTS.md) |

- The text follows `docs/workflow.md`, which is frozen. Whatever changes the workflow needs the user's word and starts there.
- The names of the chapters, the ids and the names of the steps also stand in `STEPS` in `locks/core.js`: the hook prints from there which
  chapter to read. Change both.
- Do not write that a lock holds a rule unless it does: look into [docs/contract.md](../../docs/contract.md).
- `description` in the head of `SKILL.md` decides when Claude loads the skill. Change it with care.
- The bad examples come from TrueStart and say why a rule exists. Keep them when you shorten.
- No manual tests and no scripts for them here: they belong to TrueStart (D10 in `docs/decisions.md`).
