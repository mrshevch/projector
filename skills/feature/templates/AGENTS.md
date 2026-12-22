# templates: guide for coding agents

The documents of a feature. `step.js start` copies them into `specs/features/<date>-<name>/` of TrueStart.

| File | Goes to |
|---|---|
| `<name>.md` | A feature, and a bug if there is no `<name>.bug.md` |
| `<name>.bug.md` | A bug, under the name `<name>.md`. Without a `<name>.md` beside it, it is never copied |

- Every other `.md` here lands in every new feature. Only the guides (`AGENTS.md`, `CLAUDE.md`) are left out, by name.
- Headings, labels (`Was:`) and table headers are read by the checks in `locks/core.js`. Change the template, the check and
  [docs/contract.md](../../../docs/contract.md) together.
- `{{...}}` marks what has to be filled in: a step is refused while one is left in the part it checks. Do not use it for anything else.
- `locks/locks.test.js` fills the templates by the exact words of some placeholders. Run the tests after a change of wording too.
