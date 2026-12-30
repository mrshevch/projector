# fix: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`: it is the only file.

- It holds only what a fix does differently: who says what is a problem, and research before code. The gates, the documents and the work with GitHub stand in [feature/](../feature/AGENTS.md) and its stage skills; never copy them here (D31 in
  `docs/decisions.md`).
- That the user alone says what is a problem, that research outweighs the code, for ordinary faults of the code too, that the questions go to the present solution and not to the user, and the five hours are the user's words (G13 in
  `docs/requirements.md`). Do not relax them.
- It has no lock of its own: a fix is a feature of the kind `bug`. That the skill was loaded and that `research.md` exists no lock checks.
- The eight questions are what has to be known, not an order or a quota.
- It names `projector:apple-design`, `projector:test`, `projector:security` and the stage skills `projector:plan`, `projector:mockup`, `projector:work` and `projector:ship`. Rename them here too.
- `description` in the head of `SKILL.md` decides when Claude loads the skill. `projector:feature` sends every bug here too.
