# connect: guide for coding agents

This is about changing the skill. To work by it, read `SKILL.md`.

| Path | What it is |
|---|---|
| `SKILL.md` | How a project gets its profile |
| `truestart.json` | The profile of TrueStart: the example, and what `locks/locks.test.js` loads. Run the tests after a change |

- The fields stand in `docs/contract.md`, in `locks/profile.js` and in the table of `SKILL.md`: change all three. A new field needs a default, otherwise every connected project is broken at once.
- Only the hook writes the approved record, from the user's phrase. Nothing here may tell Claude to write it.
- It names what there is to test by the table of `projector:test` and builds no tools. No field of the profile belongs to that.
- Where the program takes something from outside goes into the project's `AGENTS.md`, not into the profile (D52): the map of `projector:security` begins there.
- What holds for every skill (length, tone, examples, the frozen workflow) stands in [feature/](../feature/AGENTS.md).
- `description` in the head of `SKILL.md` decides when Claude loads the skill. The name `projector:connect` also stands in `skills/feature/`, `locks/`, `docs/` and `README.md`.
