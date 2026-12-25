# Any project: implementation plan

**Goal:** the locks work in every project that has git and a profile the user approved; elsewhere they are silent.
**Architecture:** a new module `locks/profile.js` knows the draft, the approved record, the state of a project and how paths and commands are matched. `core.js` asks it instead of its own constants. `lock.js` alone approves, `step.js` alone tries.
**Tech stack:** Node.js 24, no packages, `node --test`.
**Spec:** `docs/design-any-project.md`, approved by the user on 2026-12-25 together with W1 to W8. Where plan and spec differ, the spec is right.

## Global constraints

- Code is written by an agent in ponytail ultra. No abstraction or setting nobody asked for.
- Work only in this worktree. Never touch the main folder of Projector, any other project or `history.git/`. No commit, no push: the user has not allowed them.
- PreToolUse fails closed: an error of the lock's own refuses. Only "no `.git` all the way up" means "no git".
- `lock.js` answers in under 100 ms, a push, commit or merge in about 300 ms; `proven` runs no check.
- Every refusal has a test, and so has its permitted twin. Tests use throwaway repositories, never `cargo`, `gh` or the network.
- The 58 old tests stay in meaning. An expectation changes only where the spec says so, and the report names each one.
- Files are in English. The phrases of the user are Russian.

## Decided here

| What | Decision |
|---|---|
| `locks/profile.js` exports | `lacks(draft) -> string[]`, `profileOf(root) -> {t, hash, ...fields}` (throws when absent or damaged), `connected(root) -> boolean` (throws when broken, `false` for `root === null`), `matches(patterns, rel) -> boolean`, `hits(patterns, {name, args}) -> boolean`, `draftOf(root) -> {file, hash, draft}`, `recordFile(root, name) -> path`, `writeWhole(file, value)` |
| Record | `<root>/.git/projector/tried.json` `{t, hash, chat}`; `profile.json` `{t, hash, profile}`. `hash` is the sha256 of the bytes of the draft. A byte order mark in the draft is accepted |
| How functions get the profile | `profileOf(f.root)`, or `profileOf(findRoot(copy))` where only a copy is known. No global variable, no change of signatures without need |
| `findRoot` | Returns `null` when no `.git` is found up to the drive; every other error is thrown |
| Phrase | "утверждаю профиль" -> `profile`, in `PHRASES`. It is not an `approve` event of a chat: the hook writes `profile.json` |
| `step.js profile --chat <id>` | Needs no feature and no connection. Prints the table, the last 15 lines of each check, `Noticed:` lines, and what the user has to say |
| `step.js` without a connection | Every command but `profile` refuses and names `projector:connect`; `status` tells the reason of a broken record |
| `approve result` | Gets `code` when `install` is empty. `accepted(f)` takes it, otherwise the last `install` before it, as today |
| Base of a branch | `github`: `origin/<main>`. `none`: `<main>` |
| Private history | `<plugin>/history/<name>.git`, name: the root with each of `:`, `\`, `/` as `-` |
| Checks | `spawnSync(line, { shell: true })` in the copy. `programs.checks`, `programs.tests` and `unitTests` go; `programs.gh` stays |
| Example | `skills/connect/truestart.json`, the values of the spec's table; the tests load it as the profile of their "True Start" and replace only `checks` |

## Review focus

- The draft was written by PowerShell with a byte order mark: it is read, not refused.
- The main branch is called `master`, or has a slash (`release/main`): the push to it, `work`, `check` and `close` follow the name.
- A check leaves files that git does not ignore (`bin/`, `obj/`): `profile` names them, because `check` could never pass.
- The copy of a removed worktree: asking git what it ignores fails, and the refusal stays.
- A project whose path has spaces and Cyrillic letters: record, history and commands work.

### Task 1: profile, states, no constants of TrueStart

**Files:** create `locks/profile.js`, `skills/connect/truestart.json`; modify `locks/core.js`, `locks/lock.js`, `locks/step.js`, `locks/locks.test.js`, `.gitignore` (`/history/`).

- [x] Tests first, each seen failing:
  - no git: `ls`, `git init`, an edit pass; a new chat gets one line that names git and `projector:connect`; Claude still cannot send "Утверждаю профиль"; a line that writes into the plugin's folder is refused.
  - git without a profile: `web/index.ts`, `src/index.ts`, `git commit`, `git push origin main` pass; `step.js start` refuses and creates nothing; writing `.git/projector/profile.json` by `Write` and by `echo >>` is refused.
  - a chat in the plugin's own folder may edit `locks/core.js`.
  - `profile`: a missing field, an unknown field, a wrong type, `remote: gitlab`, no commit, an unknown main branch are each named; a failing check gives its output and no `tried`; the exclude lines are there once after two runs.
  - "Утверждаю профиль": nothing tried; draft changed since; tried in another chat; all three approve nothing and say why. Then the right one connects, and a later change of the draft changes nothing.
  - damaged: `profile.json` empty, not JSON, without a field; and features without a profile: an edit and `git commit` are refused with the reason, `ls`, `step.js profile` and the draft pass, trying and approving again repairs it. After "Сними замки" an edit passes and every `git push` is refused.
  - paths: everything is code except the free ones; `*.test.ts`, `*_test.go`, folder and file entries, letter case; an ignored file passes in the main checkout and in a copy, a file of a copy that is not ignored does not.
  - commands: `powershell -File .\scripts\install.ps1` hits `powershell scripts/install.ps1`; `node ./src/cli.js` hits `node src/cli.js`; `npm run deploy` hits, `npm run dev` does not; `truestart-setup*`; `Start-Process`.
- [x] Implement, then all tests: `node --test "locks/*.test.js"`, `fail 0`.

### Task 2: the gates with a profile and without GitHub

**Files:** `locks/core.js`, `locks/lock.js`, `locks/step.js`, `locks/locks.test.js`.

- [x] Tests first, each seen failing:
  - `check` runs the profile's commands through the shell, asks for `documents`, looks for new tests under `tests`; with empty `checks` it refuses changed code and passes changed documents; personal data only with `github`.
  - a `check` older than the profile does not open commit or merge.
  - `Kept as` is found in a file git lists, not in an ignored one of the same folder.
  - "Принимаю" with empty `install`: records the code of the copy; a new test beside the code does not void it, a change of the program does; without a copy nothing is accepted.
  - `generated` `*.meta`: no agent needed, no guide, acceptance stays.
  - `remote: none`: `work` from the local main branch without `origin`; the permitted `git merge --ff-only <branch>`; each refusal of the spec's list with its twin, also after `git switch <main>` in the same line and in a copy that has the main branch checked out; `close` before and after the merge, and for a branch without a checked commit.
  - with `github` a local `git merge`, `reset` or `branch -f` in the main checkout is as free as today.
  - two projects: each has its own history, neither records files of the other as gone.
  - an empty new project: connected without checks, skeleton in the copy, `check` refuses, second profile tried in the copy and approved, `check` passes.
  - one C# profile (`*.meta`, `Tests~/`) through `product`, `check` and "Принимаю" with stand-in commands.
- [x] Implement, then all tests: `fail 0`. Time of a commit and of an edit through the real hook: measured, in the report.

### Task 3: texts

`docs/contract.md`, `docs/workflow.md` (W1 to W8 only), `docs/requirements.md` (G9, G14), `docs/decisions.md` (D32 on), the skills, agents, templates, guides, README, plugin description. Checked: no text calls TrueStart the project; every command, field and event in them exists in the code.

### Task 4: proof

Review of the whole diff; the whole way in a temporary Node.js project through the real hook, up to the merge and `close`; TrueStart's profile against a throwaway clone with copies of its event files; the profile of a Unity package against a throwaway copy.
