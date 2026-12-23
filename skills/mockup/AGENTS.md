# mockup: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`: it is the only file. The part of gate 1 that settles the look; `projector:work` uses it too.

- The lock takes a picture in `Look:` only if this skill and `projector:apple-design` were loaded before the question about it (D26, D28 in `docs/decisions.md`).
- The design rules themselves stand in [apple-design/](../apple-design/AGENTS.md); never copy them here.
- What holds for every stage skill (length, tone, examples, the frozen workflow) stands in [feature/](../feature/AGENTS.md).
- `user-invocable: false` keeps it out of the user's `/` menu: a skill the user types is not seen by the lock. Claude can still load it.
