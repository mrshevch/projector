# locks: guide for coding agents

| File | What it is |
|---|---|
| `core.js` | What both scripts share: paths, event files, the shell parser, the refusals, the checks of the steps |
| `lock.js` | The hook: refuses, and records what the user says and what the coding agent writes |
| `step.js` | The command line, the only way to finish a step |
| `locks.test.js` | The tests: `node --test "locks/*.test.js"` |

What they must do is in [docs/contract.md](../docs/contract.md). Change it together with the code.

- Fail closed: in PreToolUse an error of the lock's own refuses and says so (D7 in `docs/decisions.md`). Never catch an error to let a call
  through.
- Only `lock.js` writes the user's words and approvals, from what Claude Code hands it. `step.js` must have no way to write them.
- The event files are append-only, one line a call, because hooks run in parallel. Never rewrite one.
- `lock.js` answers in under 100 ms. `cargo` and `gh` run only from `step.js`.
- Read the hook's input as UTF-8 bytes, otherwise the Russian phrases arrive broken.
- Compare paths with `toPath` and `inside`, never as text: letter case, `/c/...`, `..` and copies of the project all occur.
- Every refusal has a test, and so has its permitted twin. A lock that refuses too much stops the user's work.
- The tests run in throwaway repositories and never call `cargo` or `gh`; `core.programs` is an object so that they can replace both.
- Node.js only, no packages.
