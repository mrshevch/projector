# work: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`: it is the only file. Gate 2.

- The lock wants it loaded in the chat before product code changes, also when an agent writes it, and before the commit.
- "The demo" is the user's wish (D49 in `docs/decisions.md`). `check` asks for "Принимаю" about this code; that there was a demo, and that no document is written before it, only the skill says.
- After repairs the scripts run whole, by hand and by eye only what failed: both are the user's words (C13, C18 in `docs/requirements.md`). How tests are described stands in [test/](../test/AGENTS.md); do not copy it here. How an attack goes stands in [security/](../security/AGENTS.md); it comes before the checker, so that the checker sees what was repaired.
- What holds for every stage skill (length, tone, examples, the frozen workflow) stands in [feature/](../feature/AGENTS.md).
- `user-invocable: false` keeps it out of the user's `/` menu: a skill the user types is not seen by the lock. Claude can still load it.
