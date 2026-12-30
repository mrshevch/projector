# plan: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`: it is the only file. Gate 1.

- The lock wants it loaded in the chat that asks for "Утверждаю план". The form of `plan.md` stands in `docs/contract.md` and in the [templates](../feature/templates/AGENTS.md).
- The rules of a change come from `projector:test`, at the border of the program also from `projector:security`. `S1` of a bug stays the bug itself: `locks/core.js` takes the row by its id.
- What holds for every stage skill (length, tone, examples, the frozen workflow) stands in [feature/](../feature/AGENTS.md).
- `user-invocable: false` keeps it out of the user's `/` menu: a skill the user types is not seen by the lock. Claude can still load it.
