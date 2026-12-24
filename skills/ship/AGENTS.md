# ship: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`: it is the only file. Gates 3 and 4.

- The lock wants it loaded in the chat before a commit, a push or a merge. `projector:release` leans on it too.
- What holds for every stage skill (length, tone, examples, the frozen workflow) stands in [feature/](../feature/AGENTS.md).
- `user-invocable: false` keeps it out of the user's `/` menu: a skill the user types is not seen by the lock. Claude can still load it.
