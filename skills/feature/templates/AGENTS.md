# templates: guide for coding agents

The documents of a feature. `step.js start` copies them into `specs/features/<date>-<name>/` of the project.

| File | What it is |
|---|---|
| `plan.md` | What the user approves. Any change of it cancels the approval, so nothing else belongs in it |
| `plan.bug.md` | The same for a bug, copied as `plan.md`: with the cause, and `S1` is the bug itself |
| `proof.md` | Filled in while working: later scenarios, one row of proof for each, reasons for guides that stay |

- Every other `.md` here lands in every new feature. Only the guides (`AGENTS.md`, `CLAUDE.md`) are left out, by name.
- Headings, labels (`Was:`) and table headers are read by the checks in `locks/core.js`. Change the template, the check and
  [docs/contract.md](../../../docs/contract.md) together.
- `{{...}}` marks what has to be filled in: nothing is approved while one is left. Do not use it for anything else.
- `locks/locks.test.js` fills the templates by the exact words of some placeholders. Run the tests after a change of wording too.
