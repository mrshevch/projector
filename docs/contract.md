# Contract of the scripts

What `locks/lock.js` (the hook) and `locks/step.js` (the command line) do, and the formats they read. The why is in `workflow.md`, `decisions.md` and
`design-four-gates.md`.

## Words

- **Root**: the main checkout of TrueStart. Found from `CLAUDE_PROJECT_DIR` or the current folder without starting a program: walk
  up to `.git`; if `.git` is a file (`gitdir: <root>/.git/worktrees/<x>`), the root is taken from that line.
- **Feature folder**: `<root>/specs/features/<date>-<name>/`.
- **Copy**: a git worktree of the feature, `<root>/.claude/worktrees/<name>...`, made by `step.js work`. A branch `proto/<x>` is a **prototype**. **The copy of the feature** is the last one
  that is no prototype and still exists.
- **Last work**: the last `work` event that is neither `proto/` nor `release/` and has no `again`.
- **Product code**: under the root or a copy, `src/`, `installer/`, `tests/`, `.github/`, `.cargo/`, `build.rs`, `Cargo.toml`,
  `Cargo.lock`, `truestart.rc`, `app.manifest`. `AGENTS.md`, `AGENT.md` and `CLAUDE.md` inside them are texts, not code.
- **Program code**: product code without `Cargo.lock`, `tests/` and `.github/`. `code` is one hash over the files of it that the branch changes, deleted ones too, `null` if there are none.
- **Accepted code**: the `code` of the last `install` before the last `approve result`, both since the last work.
- **Checker**: `agent_type` is `checker` or ends with `:checker`. **Agent**: a call with an `agent_id`.
- Paths are compared without regard to case and slash direction, after resolving `..`; shell commands may also hold `/c/Users/...`.

## Files

Both are append-only, one JSON object a line, each with `t` (ISO time) and `type`. A line that cannot be read makes the lock
refuse and name the file and line.

`<root>/specs/features/chats/<session_id>.jsonl`, one chat:
`feature {dir}` (last one wins) · `user {text, q?}`, what the user said while no feature was open · `unlock` · `approve {what: install|release}` · `used {what}`

`<feature folder>/events.jsonl`:
`start {kind: feature|bug, name}` · `user {text, q?, shown?}`, `shown`: `{"mockups/a.png": <sha256>}` · `approve {what: plan, hash}` · `work {branch, dir, again?}`, `again: true` for a removed copy that was brought back · `ponytail {agent}`, the id of the agent or, for the chat itself, of the chat · `skill {name, agent}`, a skill of this plugin was loaded, `agent` as in `ponytail` ·
`review {failed: [ids], unseen: [ids]}` · `install {code}`, an installation was allowed while the copy existed, with the program code it then held · `approve {what: result}` · `check {tree}` · `close {branch, merged}`

`<feature folder>/review.md`: the last report of the checker, word for word. `<feature folder>/check.log`: what the last `check` printed.

## lock.js

Reads the hook input from stdin as UTF-8 bytes, writes UTF-8. Answers in under 100 ms; a push, `git commit` and `gh pr merge` may take about 300 ms, because the proof is read and the tree is
computed. An error of its own: PreToolUse refuses with "The lock is broken: ... Repair it in a chat of the Projector folder"; SubagentStop prints that text on stderr with exit code 1 and lets
the agent go, because context would keep it running; the other events print it as context.
If the folder of the chat's feature is broken or gone, a command that is only a call of `step.js` still runs and "Сними замки" is still recorded; everything else is refused. A broken feature of another chat is left out and named.
`hooks.json` calls it through the shell with `|| exit 2` for PreToolUse, so that a missing Node or a syntax error refuses too.

### PreToolUse

Matcher: `Edit|Write|NotebookEdit|Bash|PowerShell|Monitor|SendMessage|ScheduleWakeup|CronCreate|mcp__.*__(run_in_terminal|send_message|start_session|create_scheduled_task|update_scheduled_task|set_auto_merge)`.
A tool with a `command` in its input counts as a shell. First refusal wins; every refusal says what is missing and what to do.

Always, also after "Сними замки":
1. Any input string that is, by itself, one of the user's phrases (see below) -> only the user says this.
2. Changing the plugin folder, `<root>/.claude/settings*`, any `events.jsonl`, `specs/features/chats/`: with a file tool, or by a
   shell command that mentions them, or `claude plugin ...`. Calls of `step.js` are allowed, and so is a line in which every command only reads (`cat`, `ls`, `head`, `tail`, `grep`,
   `rg`, `sed -n 1,9p`, `git log|show|status|diff`, `Get-Content` and the like) and nothing but `/dev/null` is written. `review.md` of a feature folder: with a file tool only.
3. `git push`: to `main` in any spelling (`main`, `x:main`, `refs/heads/main`), without a named branch, with `--force`, `-f`,
   `--force-with-lease`, `+ref`, `--all`, `--mirror` -> never.
   `HEAD`, a variable or a pattern in place of the name counts as unnamed.
4. `gh pr merge --admin`; `gh api` that writes (`-X`/`--method` other than GET; `-f`, `-F`, `--input` without an explicit GET) -> never.
5. Publishing: a push of a tag (`--tags`, `--follow-tags`, `refs/tags/`, a name like `v1.2.3`), `gh release create|edit|delete|upload`,
   `gh workflow run` -> only with an unused `approve release`; allowing it writes `used`, one approval for each command, also when the
   command then fails.
6. Running the installed-program commands (`truestart.exe --install|--uninstall`, also through Start-Process; running
   `TrueStart-Setup*.exe` or `unins000.exe`) -> only with an unused `approve install`; allowing it writes `used` and, if the feature has a copy, `install`. Mentioning the
   names (checksum, download, grep) is allowed.

Unless the chat is unlocked:
7. Changing product code with a file tool: the chat has a feature; the file lies in a copy of this feature; if the copy is no prototype, the plan is approved and `plan.md` still has the approved
   hash; this agent, or this chat itself, has a `ponytail` event; if the copy is no prototype, the chat has loaded `work`, also when an agent makes the change.
8. An agent: no `gh`, no `git push`, no `cargo run`, no `set_auto_merge`, no start of `truestart.exe` or its setup, anywhere; no `git` with `commit tag merge rebase reset checkout switch stash cherry-pick revert pull am restore clean` in the root, in a copy or
   in anything inside.
9. `git commit`: the chat has loaded `work` and `ship`; in the copy of the feature (its folder or the command names it); nothing is missing from the **proof** (below); the tree of the copy equals the last `check`.
10. `git push` of a branch: the chat has loaded `ship`; the tree of what is sent is that of some `check` of this feature; nothing called `proto/`; no personal data (as in `check`) in the messages of `origin/main..<src>`. Deleting a branch on the remote: only one of this feature's `work` events.
11. `gh pr merge`: the chat has loaded `ship`; nothing is missing from the proof, `HEAD^{tree}` of the copy equals the last `check`, and the command holds `--match-head-commit` with the full sha of that `HEAD`, written out: GitHub is meant to refuse if the pull request
    holds anything else.
12. `set_auto_merge` with `enabled` other than `false`: refused.

`git` options before the subcommand (`-C "a b"`, `-c k=v`, `--git-dir`) and several commands in one line are understood; a `cd` inside `( )` ends with it. A variable the line itself sets to a plain text
(`GH=...`, `export`, `$gh = ...`) is put in; in PowerShell a command whose result goes into a variable (`$x=git push`) is a command like any other; the line is judged as written and with its variables, and one refusal is enough. Not seen: other variables, aliases, `iex`, scripts, and the forms of PowerShell named at `split` in `core.js`. Limit: a command is judged by the state before the
line runs, so what the same line commits before it pushes is not seen. The merge looks again.

### PostToolUse

Matcher: `Skill|AskUserQuestion|WebSearch`.
- Skill `ponytail:ponytail` with `ultra` in its arguments: `ponytail {agent}`. A `/ponytail` the user types does not come through this tool and is not seen.
- Skill `projector:<name>`: `skill {name, agent}`. Loaded before `start`, or typed by the user, it is not seen; that is why the stage skills have `user-invocable: false`. Below, "the chat has loaded" means such an event with the id
  of this very chat: a reopened chat loads its own. What the chat then does with the text is not seen, nor whether a compaction dropped it.
- AskUserQuestion: one `user {q, text}` for each answered question. `shown` holds each file under `mockups/` whose file name, as whole words, stands in the question or the answer, with its
  sha256 at the time of the answer. A dismissed question records nothing, and a plain text no `shown`. The answers are in `tool_response.answers` (question ->
  answer). Without it a plain text is recorded as it is; any other form is not, because it may hold options the user did not pick.
- WebSearch, by the chat or an agent of it: `search {query}`. A search before `start`, and one through another tool, is not seen.

### SubagentStop

Matcher: `(^|:)checker$`. Reads the last message of the checker.
- Nothing is recorded: no feature, no approved plan (the checker then proposes scenarios), no copy, a message that begins with `BLOCKED:` or `NEEDS_CONTEXT:` (blank space or `**` before it is fine).
- A report with a verdict for every scenario: written to `review.md`, event `review`; `not seen` goes into `unseen`. Several rows for one scenario: a `fail` counts.
- A scenario without a row, or with a verdict that cannot be read: the checker is held once with `{"decision":"block","reason":"..."}`, which names the scenarios. With `stop_hook_active`, or in an unlocked
  chat, it goes and nothing is recorded.

### UserPromptSubmit

- Not the user's words, nothing is recorded: the text is "Tool loaded." or contains `<agent-message`, `<cross-session-message`,
  `<ci-monitor-event`, `<side-sessions-event`, `<task-notification`.
- Phrases: the whole text, trimmed, without a final `.` or `!`, any case. "Утверждаю план": looks at the plan (below) and whether the chat has loaded `plan`; both right -> `approve` with the sha256 of `plan.md`; otherwise nothing is
  written and the context says what is missing. "Устанавливай" -> `approve install`. "Выпускай" -> `approve release`. "Принимаю" -> `approve result` in the feature; the context says whether an installed version is accepted by it. "Сними замки" -> `unlock`.
- Every other text: `user {text}` (first 5,000 characters), into the feature or, without one, into the file of the chat.
- Prints where the feature stands (below). Without a feature: the chat id, that no feature is open, the command to start.

### SessionStart

- `startup`, `clear`, or a chat without a feature: this project works by the skill `projector:feature`; load it first; only a plain
  question needs no feature; the chat id; the open features with the command to resume them.
- `resume`, `compact` in a chat with a feature: where it stands, and "load `projector:feature` and the skill named here again".

## step.js

`node step.js <command>`, run anywhere inside the root or a copy. Exit 0 and what comes next, or exit 1 and everything that is
missing. `--chat <id>` is needed by `start` and `resume`.

| Command | What it does |
|---|---|
| `start <feature\|bug> <name> --chat <id>` | Name: lower-case Latin letters, digits, `-`. Creates the folder with the templates of its kind (not the guides beside them, `AGENTS.md` and `CLAUDE.md`), `events.jsonl`, links the chat, takes over what the user has said in it since its last feature |
| `resume <folder name> --chat <id>` | Links the chat to an existing feature |
| `work [branch]` | Fetches `origin/main`, creates a copy with a new branch from it. `proto/<x>` at any time, every other branch only with an approved plan. Default `feat/<name>` or `fix/<name>`; another branch (`release/0.2.0`) gets its own copy, `<name>-release-0.2.0`. A branch of this feature whose copy was removed is brought back, from here or from GitHub, unless `close` has seen it merged |
| `check` | See below |
| `close [branch]` | `gh` says that the pull request of the branch, by default the feature's last one, is `MERGED`; writes `close`. Or the last question that names the feature was answered exactly "Закрыть": given up, `gh` is not asked. The copy may be gone. A later `work` opens the feature again |
| `status` | What the plan lacks; each scenario with its result; the copies that exist, prototypes too; where the feature stands |

The feature is the one of the chat (`--chat`) or, without it, the one whose copy or folder contains the current folder, or else the
only open one; with several, it asks for `--chat`. Where there is no `specs/features/`, every command but `start` says that this is the wrong folder.

**Where a feature stands**, one line: its name; "the plan is not approved", or "plan approved" with the number of scenarios by result (`open`: no row, or a result that cannot be read) and whether a checker's report is missing, or "merged and closed" or "closed"; the
skill of the stage: `projector:plan` until the approval, `projector:work` until a `check` has passed since the last work, then `projector:ship`, and whether this chat still has to load it; the path of `step.js`. It never fails on a half-written file.

**Private history**: `git --git-dir=<plugin>/history.git --work-tree=<root>`, `add -f -A specs TODOS.md`, after `start`, `work`, `check` and `close` have succeeded.
Creates the repository when it is missing. A failure is a warning, not a refusal.

### check

In the copy of the feature, everything into `check.log`. It refuses, all in one answer:
1. `cargo test --lib`, `cargo clippy --all-targets -- -D warnings`, `cargo build --release`, plus the unit tests in `tests/` if there are any the first command does not run. A command that fails is
   named with its own last 60 lines.
2. What is missing from the **proof** (below).
3. Product code has changed, deleted files too (`Cargo.lock` does not count), and no `ponytail` event is later than the last work, or no name in `Kept as` stands in a line the branch adds in `src`, `tests`, `docs/manual-checks/` or `docs/manual-checks.md` (not asked of a
   `release/` branch).
4. Program code has changed and is not the accepted code (not asked of a `release/` branch). Not seen: whether the installed file was built from the copy, and whether the installation succeeded.
5. Something **unfinished** (below).
6. A new folder without its guide, a touched folder whose guide has not changed (below).
7. `CHANGELOG.md` does not differ from the merge base with `origin/main`.
8. Personal data in the added lines and in the commit messages of the branch: the name of the Windows account, the home folder in either slash direction, the global `user.email` of git.
9. A file that changed while it ran.

While a merge is under way the merge base is that of the merge about to be made, so what comes from `main` is not this branch's.

Then `check {tree}`: the tree id of all files as they are, through a temporary index, so that the real one is not touched.

It also tells, passed or not, without refusing, in lines that begin with `Noticed:`: evidence older than the newest change of product code; scenarios the checker has not seen; files changed since the checker's report; READMEs in the root that have not changed (feature only); scenarios
`not checked`; scenarios not kept as a test. "Older" compares the times of the files.

### Unfinished

Looked at are the lines the branch adds to product files (without `Cargo.lock`) against the merge base, committed or not. Each one is judged by itself, the first kind that fits counts:

| Kind | A line with | Stays |
|---|---|---|
| marker | `TODO`, `FIXME`, `HACK`, `XXX`, `TBD` in a comment, a whole word in capitals | Never |
| empty body | `todo!` or `unimplemented!` with any bracket; `raise` or `throw`, with or without `new`, and `NotImplementedError` or `NotImplementedException`; "not implemented", "not yet implemented" | With consent |
| disabled test | `#[ignore`, `#[cfg_attr(..., ignore`, `mark.skip`, `mark.skipif`, `mark.xfail`, `@skip`, `@unittest.skip` (also `If`, `Unless`), `pytest.skip(`, `skipTest(`, `t.Skip(`, `t.SkipNow(`, `@Disabled`, `@Ignore`, `[Ignore]`, `[Ignore(`, `skip: true`; `.skip.each`, `.only.each` of `it`, `test`, `describe`; before a quote `xit(`, `xtest(`, `xdescribe(` and `.skip(`, `.only(`, `.todo(`, `.fixme(` of `it`, `test`, `describe` | With consent |
| shortcut | `shortcut:` in a comment, small letters | With consent |

- A comment goes from its opener to the end of the line: `//`, `/*`, `#` (not `#[`, `#!`), `-- `, `<!--`, or `*` or `;` at the beginning of the line.
  Not seen: the lines inside a block comment that do not begin with `*`, a text in `"""`, a file that git takes for binary.
- **Consent**: a `user` event with a question that holds the line's text: for a shortcut what follows `shortcut:` on that line, otherwise the
  whole line. Case and spaces do not matter. The last such event counts, and its answer is exactly "Оставить" (any case, "(Recommended)" may
  follow). Any other last answer, "Доделать" for example, is no consent.
  A text under 10 characters never stays with consent, so `#[ignore]` needs its reason: `#[ignore = "..."]`.
- **Old**: a line of any kind stays when the branch also takes away a line with the same text, so moved code asks nothing. One line taken away
  excuses one added line: the copy of a line that stays where it was asks.

### Guides

- **New folder**: it holds files now and held none in the merge base; the folders above a new file count too, what git ignores does not. It needs an `AGENTS.md` and a `CLAUDE.md` with the line `@AGENTS.md`.
- **Touched folder**: a file in it was changed, added or deleted, other than the guides, `CHANGELOG.md`, `README*.md` and `Cargo.lock`. Only the folder of the file itself. If it has a guide (`AGENTS.md`, or `AGENT.md` where
  there is no other), the branch changes it, or `## Guides` of `proof.md` has the line `- <folder>: <reason>`. The root is `.`.
- Not seen: a guide that is deleted from an old folder.

## Formats

Markdown in the feature folder. `{{...}}` is a placeholder of a template. Tables are found by their header row; column order is as given; a row after an empty line or a heading belongs to no table and is refused. "Said" means: whole words in a `user` event of this feature, any case, without
"(Recommended)".

### plan.md, looked at by "Утверждаю план" and `status`

Refused with a placeholder anywhere, or with words that stand in place of a decision: `TBD`, `TODO:` (these two only in capitals); in any case "to be decided / determined / defined", "implement later", "handle (all, the) edge cases",
"appropriate / proper / necessary error handling / validation".

| Part | Passes when |
|---|---|
| `Look:` | `unchanged, <reason>`; or a file under `mockups/` whose present sha256 stands in `shown` of some `user` event: the user answered a question that named this very picture, after the first `skill` events of `mockup` and of `apple-design` in this feature. Not seen: whether the picture follows the design rules, whether the picture was displayed, whether they liked it, what an HTML file loads, which of two files with one name in different folders was meant, whether `unchanged` is true |
| `Checker:` | `yes`, or `no, <reason>` |
| `## Goal` | `Was:` and `Will be:` filled |
| `## Cause` | Filled. Only a bug has it |
| `## Promised before` | `- ` items, each with `(source: ...)`; or the line `None: <reason>` |
| `## Research` | `- ` items, each with `(source: https://...)`; no `None`. The feature also needs a `search` event. Whether the links fit the search is not looked at |
| `## Scenarios` | Table `Id \| Do \| See \| From`: at least one row, ids `S<n>`, unique, all cells filled, `From` is `user` or `assumption` |
| `## Your decisions` | Table `Id \| Question \| Chosen \| Instead of`, all cells filled, each `Chosen` was said; or `None: <reason>` |
| `## Decided by Claude`, `## May get worse`, `## Will not be` | Filled |

### proof.md: the proof, looked at by `check`, `git commit` and `gh pr merge`

| Part | Passes when |
|---|---|
| The plan | It is approved and unchanged since |
| `## Added` | Table as `## Scenarios`; `From` may also be `bug`; no id twice in the plan and here together. No row is fine |
| `## Proof` | Table `Id \| Result \| Evidence \| Kept as`: a row for each scenario and for nothing else |
| `Result` | `pass`, `not checked` or `left by user`. `fail` is refused |
| `Evidence` | Filled; for `pass` a file in the feature folder. For `left by user` the last question with the id was answered exactly "Оставить" |
| `Kept as` | `-`, or names divided by commas; of `a::b` the last part. Each is found as a word in `src`, `tests`, `docs/manual-checks/` or `docs/manual-checks.md` of the copy. `From: bug`, and `S1` of a bug, need one |
| The checker | With `Checker: yes` there is a `review` event since the last work. A scenario it saw failing is `left by user`, or `pass` with evidence newer than the report |

### The report of the checker

Table `Id | Verdict | Evidence | Note` in its last message, one row for each scenario; `Verdict` is `pass`, `fail` or `not seen`; backticks and asterisks do not matter. The words around it are free.
