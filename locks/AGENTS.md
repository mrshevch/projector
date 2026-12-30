# locks: guide for coding agents

| File | What it is |
|---|---|
| `profile.js` | The profile of a project: its form, the record the user approved, the three states, how its paths and commands match |
| `core.js` | What both scripts share: paths, event files, git, what is unfinished, the guides, the shell parser, the refusals, the plan, the proof |
| `lock.js` | The hook: refuses, and records what the user says, which skills were loaded and what the checker reports |
| `step.js` | The command line: `profile`, `start`, `resume`, `work`, `check`, `close`, `status` |
| `locks.test.js` | The tests: `node --test "locks/*.test.js"` |

What they must do is in [docs/contract.md](../docs/contract.md). Change it together with the code.

- The locks ask for proof at four gates, not for an order of steps. A new check needs a reason that a gate does not cover already.
- Fail closed: in PreToolUse an error of the lock's own refuses and says so (D7 in `docs/decisions.md`). Never catch an error to let a call
  through.
- Only `lock.js` writes the user's words, the pictures they were asked about (`shown`), approvals, the approved profile and the checker's report, from what Claude Code hands it. `step.js` must have no way to write them.
- "Not connected" is silent, "broken" refuses. An error while finding out which of the two it is refuses too. Nothing of one project stands in the code, it belongs into the profile. A new field of the profile needs a default, otherwise every connected project is broken at once.
- The event files are append-only, one line a call, because hooks run in parallel. Never rewrite one.
- `lock.js` answers in under 100 ms. `proven` runs in it: it reads files and asks git, once, for their list. The checks and `gh` run only from `step.js`.
- `standing` runs at every message of the user and must not throw on a half-written file.
- Read the hook's input as UTF-8 bytes, otherwise the Russian phrases arrive broken.
- Compare paths with `toPath` and `inside`, never as text: letter case, `/c/...`, `..` and copies of the project all occur.
- Every refusal has a test, and so has its permitted twin. A lock that refuses too much stops the user's work.
- The tests run in throwaway repositories and never call `cargo` or `gh`; their profile is `skills/connect/truestart.json` with other `checks`, and `core.programs` is an object so that they can replace `gh`.
- `leaks` looks for keys and passwords in every commit of a branch. A lock never prints or records one: `hide` stands in `record`, in what `step.js` prints, in `check.log` and in what `lock.js` answers. A new way out needs it too. Cut a text only after `hide`, half a key is not recognised.
- Made-up keys in the tests are put together from parts, otherwise GitHub may stop the push of this repository.
- Node.js only, no packages.
