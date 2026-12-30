# security: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`: it is the only file. How holes are found: rules, a map of the border, an attack.

- Penetration testing, by hand and from the code, is the user's wish of 2026-12-30 (C27 in `docs/requirements.md`). The form was proposed by Claude and accepted (C28 to C39, D50 to D61; what was measured stands below the table of `docs/decisions.md`). The numbers are where to start, not limits.
- It is loaded only when a change touches the border, before a release, or when the user calls it. So it is no part of `projector:test`, and it points there instead of repeating it.
- It serves every kind of project. No command and no name of one project except as an example that says where it comes from, no scanner or library by name.
- No lock asks for the attack: it is a scenario, and the lock only sees that its file exists. The lock for keys in every commit is `leaks` in `locks/core.js`.
- The attack belongs to `projector:attacker` and never to the checker: the hook reads the checker's last message as verdicts, so a report of an attack would be lost, or would wipe out a `fail`.
- No `effort` in its head: it is loaded in the middle of a stage and would change the stage's (D39).
- The rules are a choice to pick from. After a change give `SKILL.md` alone, a copy outside this repository, to a new agent with four tasks: a site with sign-in and uploads, a library that reads files, a desktop program with updates, the colour of a button. The library gets no rules about sign-in or foreign pages, the button does not need the skill.
- The user can call it: it names the chat `security:` (D24).
- What holds for every skill (length, tone, examples, the frozen workflow) stands in [feature/](../feature/AGENTS.md).
- The name `projector:security` also stands in `skills/plan/`, `skills/work/`, `skills/fix/`, `skills/ship/`, `skills/release/`, `skills/connect/`, `agents/`, `docs/` and `README.md`.
