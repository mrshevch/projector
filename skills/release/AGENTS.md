# release: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`: it is the only file.

- It holds only what a release does differently. The gates, the documents, the work with GitHub, the rule for the number and the publishing stand in [feature/](../feature/AGENTS.md) and its stage skills; never copy them here (D23 in
  `docs/decisions.md`).
- It has no lock of its own: a release is a feature, so the locks for one hold it. The second round is held because it stands in the plan as scenarios.
- It leans on these in `locks/`: `work proto/<x>` needs no approval, a `release/` branch needs no new test and no new report of the checker, a name of a feature has no dots.
- It names the stage skills `projector:work` and `projector:ship`. Rename both.
- `description` in the head of `SKILL.md` decides when Claude loads the skill.
