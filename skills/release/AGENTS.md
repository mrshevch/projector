# release: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`: it is the only file.

- It holds only what a release does differently. The gates, the documents, the work with GitHub, the rule for the number and the publishing stand in [feature/](../feature/AGENTS.md) and its stage skills; never copy them here (D23 in
  `docs/decisions.md`).
- It has no lock of its own: a release is a feature, so the locks for one hold it. The second round is held because it stands in the plan as scenarios.
- It leans on these in `locks/`: `work proto/<x>` needs no approval, a `release/` branch needs no new test and no new report of the checker, a name of a feature has no dots.
- What `check` leaves out runs here: speed and memory against the last release, new seeds, faults put in to try the tests (D46, D47). `projector:test` says how; what the faults show is information, no lock.
- The three attackers and the scanners are held only by the plan, no lock asks for them (D53, D56).
- It names `projector:test`, `projector:security` and the stage skills `projector:work` and `projector:ship`. Rename them here too.
- `description` in the head of `SKILL.md` decides when Claude loads the skill.
