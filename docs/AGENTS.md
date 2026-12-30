# docs: guide for coding agents

| File | What it is | When it changes |
|---|---|---|
| `workflow.md` | The workflow, frozen | Only on the user's word. Then the skill, the contract and the locks follow |
| `requirements.md` | What the user asked for | When the user asks for something else |
| `decisions.md` | What the user chose, and what was rejected | A new choice is a new row |
| `contract.md` | What the scripts check, and the formats they read | Together with the code |
| `design-any-project.md` | Why there is a profile, the three states of a project, the merge without GitHub, how TrueStart moves over | No longer: `contract.md` says what is built |
| `plan-any-project.md` | How that was built | No longer |
| `plan-no-stubs.md` | The plan of its part 1, stopped by the user on 2026-12-22 | No longer |
| `design-four-gates.md` | Why there are four gates instead of 21 steps, with the research | No longer: `contract.md` says what is built. Its "Measuring" is still to be done |
| `plan-four-gates.md` | How they were built | No longer |
| `plan.md` | How the 21 steps were built | No longer: where it differs, `contract.md` is right |

- **[user]** and **[assumption]** in `requirements.md`, `*` in `workflow.md`: they say whose idea it was. Never present an assumption as the
  user's, and never relax what is the user's silently.
- Ids are permanent. `D1` to `D4` exist twice, in `requirements.md` and in `decisions.md`: name the file with the id.
- The measurements behind `projector:test` and `projector:security` stand below the table of `decisions.md`.
- A format in `contract.md` also stands in the template and in the check. Change all three.
