# Design: no stubs, any project

Status: approved by the user on 2026-12-22 ("Утверждаю дизайн"). Part 1 was stopped by the user and is replaced by `design-four-gates.md`; what was taken over stands there. Part 2 is not built.
In its profile `topics` goes and the command of the trial build comes.
**[user]** = the user said it. Everything else is what Claude proposed and the user approved with the whole.

## Why

- No TODO and no stub gets through. The most important part. **[user]** (C10)
- The plugin serves every project, not only TrueStart. **[user]** (G9)
- A `shortcut:` stays in the code only with the user's consent. **[user]** (D11 in `decisions.md`)

Must not happen: a lock that stops ordinary work in a folder that has nothing to do with Projector; a ban on TODO that only teaches the
agent to hide what is unfinished.

## Today, tried on 2026-12-22

- The locks let everything through: a plan of "TBD, handle edge cases", a file with `// TODO` and `todo!()`, a test under `#[ignore]` as
  the proof of a requirement. A crate made of stubs passes `cargo test --lib`, clippy with `-D warnings` and the release build.
- `obra/superpowers` 7.1.0 has no lock against stubs, only text: a plan line that decides nothing is a defect, a reviewer looks for
  what is claimed but not built, a test must be seen failing, an agent may say "I cannot".
- The sure patterns of part 1 hit nothing in TrueStart (9593 lines) and two lines in `3proxy-to-rust` (8630 lines). Both are real gaps:
  "not yet implemented". TrueStart holds 13 `shortcut:` comments.
- Outside TrueStart: `server/app.py` or `web/index.ts` does not count as code, and in a folder without git the lock refuses even `ls`.

## Approaches

| Question | Options | Proposed |
|---|---|---|
| Stubs | A. Text only, as in superpowers. B. Refuse a stub when it is written. C. Refuse it when the agent hands in and again in `check`, plus a proof for each test and a reviewer | **C.** A is a promise. B forbids `todo!()` as the first body of a function, and without that a test cannot be seen failing in Rust |
| Any project | A. A profile of each project, approved by the user. B. Guess the commands from the files each time. C. A copy of the plugin for each project | **A.** B guesses wrong in silence. C repairs every bug several times |
| Projects without a profile | A. The locks are silent. B. They refuse | **A.** The plugin can then be switched on once for everything |
| Shortcuts | Free; only with consent; never | **Only with consent [user]** |

## Part 1. No stubs

### 1.1 The plan

- Steps 1.3, 1.4, 1.7, 1.8 and 1.9 refuse a document that holds `TBD`, `TODO:`, "to be decided", "implement later", "handle edge cases",
  "add appropriate / proper error handling / validation", "write tests for the above", "similar to T<n>".
- The task table gets the column `Seam`: the exact names and signatures other tasks take from this one, or `-`. An agent sees only its own
  task; without this it invents a stand-in for its neighbour's part.
- `plan.md` gets `## Weak spots`: up to five inputs or failures the requirements imply and no test covers yet, the likeliest first,
  each with the test that now covers it.

### 1.2 What counts as a stub

Only lines the branch adds, and only in code: a document may speak of a TODO. The patterns stand in one place in `core.js`.

| Kind | Examples | Passes |
|---|---|---|
| Marker in a comment | `TODO`, `FIXME`, `HACK`, `XXX`, `TBD`, in capitals | Never |
| Empty body | `todo!(`, `unimplemented!(`, `raise NotImplementedError`, `NotImplementedException`, "not (yet) implemented" | With consent |
| Disabled test | `#[ignore`, `@skip`, `mark.skip`, `mark.xfail`, `.skip(`, `.only(`, `.todo(`, `xit(`, `t.Skip(`, `@Disabled`, `[Ignore` | With consent |
| Shortcut | `shortcut:` | With consent |
| Suspicious word in a comment | "for now", "placeholder", "stub", "dummy", "temporary", "simplified", "later" | Yes, the reviewer gets the list |

The last row is no lock: of its 11 hits in the user's projects 9 were harmless.

**Consent.** The chat shows the exact line in the question dialog: what is limited, when it hurts, what finishing it costs. The options are
"Оставить" and "Доделать". The hook already records question and answer, so Claude cannot write a consent itself. A line passes when a
recorded question holds its text and the answer is "Оставить". For `shortcut:` the text after the word counts, otherwise the whole line; a
text under 10 characters never passes. A line needs no consent when the same branch removes a line with its text, so moved code asks nothing and the 13 old ones stay.

### 1.3 Where it is refused

1. **Hand-in.** A new hook, SubagentStop: `projector:coder` cannot finish while its files hold a stub without consent. It sees the list and
   goes on. A last message that begins with `BLOCKED:` or `NEEDS_CONTEXT:` always passes: saying "I cannot" must be easier than a stub.
   Claude Code may cap refusals in a row, so this is the early net, not the last one.
2. **`done 2`** and **`check`** scan all code the branch adds, whoever wrote it and in whatever way. `check` guards the commit.

### 1.4 The test proves something

- `step.js red "<test>"`, run by the coder in the copy before the body is written. It runs that one test and records `red` only when the
  output says that this test **failed**. A test that asserts nothing passes at once and is not recorded; a compile error is not
  accepted, so the signature comes first.
- `check` looks for each `code` row of `results.md` in its own output: the test must have **run and passed**. A disabled or misnamed test
  is not there. It must also have a `red`.
- A test of something that already worked cannot fail first. It gets the kind `guard`, and passes only if the approved `plan.md` calls it
  `guard: <test>`.
- The coder may call only `red` of `step.js`.

### 1.5 The reviewer

A stub without a mark, such as a function that always returns an empty list, is found by no pattern. That is the reviewer's work.

- A new agent, `projector:reviewer`, with Read, Grep and Glob only: it cannot change anything.
- `step.js review` writes the diff of the branch and the list of suspicious words to `review.diff`. The chat gives the agent this file, the
  requirements and decisions word for word, and the reports of the coders as unproven claims.
- Its answer is a table `Id | Where | Verdict | Note`, a row for each requirement. `Where` is file and line. `Verdict`: `done`, `partly`,
  `missing`, `stub`, or `on screen` for what only a running program shows. Below it: code nothing calls, swallowed errors, tests that would
  pass without the change, limits nobody marked, things nobody asked for.
- The SubagentStop hook records the answer (`review`) and writes `review.md`. The chat cannot write a review. An answer without the full
  table is sent back.
- `done 2` and `done 8` need a review later than the last change of code, with every requirement `done` or `on screen`. `on screen`
  needs a manual test in step 3. So a feature gets one review, and a second one when code changed after it.
- The chat thinks the reviewer is wrong: it shows it the place and asks again. After three rounds the user decides.

### 1.6 The coder

`coder.md` gets: the hand-in states `DONE`, `BLOCKED:`, `NEEDS_CONTEXT:`; "bad work is worse than no work"; `red` before the body; a
limit it needs is reported, never left out in silence; the expected value of a test is written by hand, never computed by the code under
test; for each test the change that would make it fail.

## Part 2. Any project

### 2.1 The profile

`specs/project.json` in the project is the draft. Claude writes it after reading the project's manifests, CI and guides.

| Field | What it is | TrueStart |
|---|---|---|
| `main` | The main branch | `main` |
| `remote` | `github` or `none` | `github` |
| `free` | What the chat may change itself, beside `*.md`, `specs/` and `.claude/` | `docs/`, `site/`, `assets/`, `spikes/`, `tools/`, `LICENSE`, `THIRD-PARTY-NOTICES.txt` |
| `generated` | Files that tools write, no agent needed | `Cargo.lock` |
| `checks` | Commands that must pass | Today's three |
| `test` | `run` one test, how its line looks when it `passed` and when it `failed`, with `{id}` | `cargo test --lib {id}`, `{id} ... ok`, `{id} ... FAILED` |
| `manual` | Where manual tests lie | `docs/manual-checks.md`, `tests/manual/` |
| `documents` | What step 9 needs `always` and for a `feature` | `CHANGELOG.md`; both READMEs |
| `topics` | Decision cards of step 1.7 | Today's five |
| `start` | Programs the coder may not start | `truestart`, `cargo run` |
| `install` | Commands that need "Устанавливай": installing, deploying | `truestart --install`, `truestart --uninstall`, the setup and its uninstaller |
| `release` | Commands that need "Выпускай", beside a tag, `gh release` and `gh workflow run` | None |

- **Everything is code** except `free`, `generated` and the defaults. A new folder is protected at once; today it is not.
- `step.js profile` tries the draft: the branch and the paths exist, the checks pass in the main checkout, `passed` finds at least one test in
  their output. Then the chat shows the profile as a table and the user writes **"Утверждаю профиль"**. A draft that was not tried in
  exactly this form is not approved.
- The hook copies the approved profile into `specs/features/project.jsonl`, append-only and guarded like `events.jsonl`. The locks read only
  this copy, so a change of the draft has no effect until the user approves again.

### 2.2 Projects without one

- No approved profile or no git: the hook does nothing, except that Claude still cannot say one of the user's phrases.
- A record that cannot be read still refuses everything (D7). Not connected and broken are two different things.
- The plugin can then be switched on for all projects. Price: about 29 ms for each guarded tool call everywhere (D3).
- Connecting needs git. If there is none, Claude proposes `git init` and waits for a yes.
- Projector itself is never connected: it could not be changed any more.
- The user's global `CLAUDE.md` says that its tiers S, M and L override every skill. It needs one line: in a connected project the
  workflow of Projector replaces them. Claude proposes the line, the user adds it or allows it.

### 2.3 Steps that differ

| Step | With GitHub | `remote: none` |
|---|---|---|
| 2 | Copy from `origin/<main>` | Copy from `<main>` |
| 11 | Pull request, checks, merge | `git merge --ff-only` into `<main>`, held by the same lock as `gh pr merge` |
| 12.1 | "Устанавливай" | The same. May be skipped when `install` is empty |
| 12.2 | "Выпускай" | May be skipped when `release` is empty |

The rest stays. A "screen" of the golden path is also a command, a request or a message. Neighbouring cases in 1.3 are sorted: always, with
a window, on a server, on the command line. Bad examples from TrueStart stay and say where they come from.

### 2.4 Private files

- `step.js profile` adds `/specs/features/`, `/specs/project.json` and `/.claude/worktrees/` to `.git/info/exclude`, which is never published.
- The private history becomes one repository a project: `history/<path of the project as a name>.git`. Today's `history.git` is moved there
  as it is. Nothing of it is deleted.

## What changes in the frozen workflow

Approving this design is the user's word for these changes and no others:

- Step 0: a project is connected once, by its profile.
- Step 1: no empty words in a plan, `Seam`, `Weak spots`.
- Step 2: hand-in states, `red`, the review. Step 8: the review again after repairs.
- Step 3: the kind `guard`. Step 4: the test must be seen in the output.
- Steps 2, 9, 11, 12: the commands, documents and branch come from the profile.
- "Where Claude stops": a line that needs consent; three rounds with the reviewer; the profile.

## What gets worse

- More questions: one for every new shortcut.
- One or two more agent runs for each feature, and one run of each new test.
- No certainty. A stub without a mark can still pass if the reviewer misses it and its test is weak. A test can be weakened after its `red`.
- Switched on for all projects, a broken `lock.js` or a missing Node stops the work in all of them, not only in TrueStart. So its tests run
  before every change of the locks is saved.
- A pattern can hit an innocent line, such as the HTTP status "Not Implemented". That costs one question.

## Not part of it

GitLab and other hosts; one feature across several repositories; projects without git; finding the commands automatically; the 13 old
shortcuts. Not taken from superpowers: its own ledger and workspace (we have `events.jsonl`), code written by the chat itself, decisions
Claude makes alone and reports later (both against the user's rules), the visual companion.

## Order

1. **Part 1**, with TrueStart's commands where they stand now, at the top of `core.js`. Useful there at once.
2. **Part 2** moves these constants into the profile. TrueStart gets the first one.

Each part: its own plan and approval, code by an agent in ponytail ultra, the tests of the locks, then `contract.md`, templates and skill.

## Left to the builder

- Whether SubagentStop also fires when an agent is continued with a message: the documentation does not say, and it could not be tried.
  So each review is a new agent, then the answer does not matter.
- The exact patterns, each with a test that it hits and one that it spares.
- Shell commands of the profile run through a shell, because `npm` does not start without one on Windows. A test id goes into that line, so
  characters with a meaning for the shell are refused.
