# test: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`: it is the only file. How tests are described and how many are enough, in one place: the stages and agents load it and do not repeat it.

- It was asked for by the user on 2026-12-29 (D42 to D48 in `docs/decisions.md`; what was measured stands below them). The numbers are where to start, not limits: keep calling them that.
- It serves every kind of project. No number, command or name of one project except as an example that says where it comes from. No library by name: every language has its own.
- It has no lock of its own. A lock sees only that a bug is kept in a file that is not `.md` or `.txt`, or why not (D43). Whether a test is good this skill, the checker and the user judge.
- No `effort` in its head: it is loaded in the middle of a stage and would change the stage's (D39).
- The table and the 17 rules are a choice to pick from, not a list to work off. After a change give the skill alone to a new agent, with tasks from a site, a library and a server: it names tests that fit each, and no pictures for the library. Give it a copy of `SKILL.md` outside this repository, otherwise Claude Code hands it this guide too, with the answer (it happened on 2026-12-29).
- What holds for every skill (length, tone, examples, the frozen workflow) stands in [feature/](../feature/AGENTS.md).
- The name `projector:test` also stands in `skills/plan/`, `skills/work/`, `skills/fix/`, `skills/release/`, `skills/connect/`, both files of `agents/`, `docs/` and `README.md`.
- `user-invocable: false` keeps it out of the user's `/` menu, as the stages. Claude can still load it.
