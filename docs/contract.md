# Contract of the scripts

What `locks/lock.js` (the hook) and `locks/step.js` (the only way to finish a step) do, and the formats they read. The why is
in `workflow.md` and `decisions.md`.

## Words

- **Root**: the main checkout of TrueStart. Found from `CLAUDE_PROJECT_DIR` or the current folder without starting a program: walk
  up to `.git`; if `.git` is a file (`gitdir: <root>/.git/worktrees/<x>`), the root is taken from that line.
- **Feature folder**: `<root>/specs/features/<date>-<name>/`.
- **Copy**: the feature's git worktree, `<root>/.claude/worktrees/<name>/`.
- **Product code**: under the root or a copy, `src/`, `installer/`, `tests/`, `.github/`, `.cargo/`, `build.rs`, `Cargo.toml`,
  `Cargo.lock`, `truestart.rc`, `app.manifest`. `AGENTS.md` and `CLAUDE.md` inside them are texts, not code.
- **Coder**: `agent_type` is `coder` or ends with `:coder`.
- Paths are compared without regard to case and slash direction, after resolving `..`; shell commands may also hold `/c/Users/...`.

## Files

Both are append-only, one JSON object a line, each with `t` (ISO time) and `type`. A line that cannot be read makes the lock
refuse and name the file and line.

`<root>/specs/features/chats/<session_id>.jsonl`, one chat:
`feature {dir}` (last one wins) · `unlock` · `approve {what: install|release}` · `used {what}`

`<feature folder>/events.jsonl`:
`start {kind: feature|bug, name}` · `user {text, q?}` · `approve {what: plan, hash}` · `done {step, note?}` · `skip {step, note}` ·
`work {branch, dir}` · `ponytail {agent}` · `skill {skill}` · `code {agent, file, sha}` · `check {tree}`

## lock.js

Reads the hook input from stdin as UTF-8 bytes, writes UTF-8. Answers in under 100 ms; `git commit` takes about 230 ms, because the tree is computed. An error of its own: PreToolUse refuses
with "The lock is broken: ... Repair it in a chat of the Projector folder"; the other events print the same text as context.
`hooks.json` calls it through the shell with `|| exit 2` for PreToolUse, so that a missing Node or a syntax error refuses too.

### PreToolUse

Matcher: `Edit|Write|NotebookEdit|Bash|PowerShell|SendMessage|ScheduleWakeup|CronCreate|mcp__.*__(run_in_terminal|send_message|start_session|create_scheduled_task|update_scheduled_task)`.
A tool with a `command` in its input counts as a shell. First refusal wins; every refusal says what is missing and what to do.

Always, also after "Сними замки":
1. Any input string that is, by itself, one of the user's phrases (see below) -> only the user says this.
2. Changing the plugin folder, `<root>/.claude/settings*`, any `events.jsonl`, `specs/features/chats/`: with a file tool, or by a
   shell command that mentions them, or `claude plugin ...`. Calls of `step.js` are allowed. Reading goes through the Read tool.
3. `git push`: to `main` in any spelling (`main`, `x:main`, `refs/heads/main`), without a named branch, with `--force`, `-f`,
   `--force-with-lease`, `+ref`, `--all`, `--mirror` -> never.
   `HEAD`, a variable or a pattern in place of the name counts as unnamed.
4. `gh pr merge --admin`; `gh api` that writes (`-X`/`--method` other than GET; `-f`, `-F`, `--input` without an explicit GET) -> never.
5. Publishing: a push of a tag (`--tags`, `--follow-tags`, `refs/tags/`, a name like `v1.2.3`), `gh release create|edit|delete|upload`,
   `gh workflow run` -> only with an unused `approve release`; allowing it writes `used`, one approval for each command, also when the
   command then fails.
6. Running the installed-program commands (`truestart.exe --install|--uninstall`, also through Start-Process; running
   `TrueStart-Setup*.exe` or `unins000.exe`) -> only with an unused `approve install`; allowing it writes `used`. Mentioning the
   names (checksum, download, grep) is allowed.

Unless the chat is unlocked:
7. Changing product code with a file tool: the chat has a feature; its plan is approved and `plan.md` still has the approved hash;
   the caller is the coder; this agent id has a `ponytail` event; the file lies in the copy of the last `work` event.
8. `git commit`: not by the coder; step 9 is done; the command runs in the copy (its folder or the command names it); the tree of
   the copy equals the last `check`.
9. `git push` of a branch and `gh pr merge`: step 10 is done; for the merge also `HEAD^{tree}` of the copy equals the last `check`.
10. The coder: no `gh`, no `git` that changes history or branches (`commit push tag merge rebase reset checkout switch stash`),
    no `cargo run`, no start of `truestart.exe`.

`git` options before the subcommand (`-C "a b"`, `-c k=v`) and several commands in one line are understood.

### PostToolUse

Matcher: `Edit|Write|NotebookEdit|Skill|AskUserQuestion`.
- Coder changed product code: `code` with the path relative to the copy and the sha256 of the file as it now is.
- Skill `ponytail:ponytail` with `ultra` in its arguments, called by an agent: `ponytail {agent}`. Any skill called by the chat
  itself: `skill {skill}`.
- AskUserQuestion: one `user {q, text}` for each answered question. The answers are in `tool_response.answers` (question ->
  answer); if that is missing, the whole response as text.

### UserPromptSubmit

- Not the user's words, nothing is recorded: the text is "Tool loaded." or contains `<agent-message`, `<cross-session-message`,
  `<ci-monitor-event`, `<side-sessions-event`, `<task-notification`.
- Phrases: the whole text, trimmed, without a final `.` or `!`, any case. "Утверждаю план": runs the checks of 1.9; passes -> `approve`
  with the sha256 of `plan.md` and `done 1.9`; fails -> nothing is written, the context says what is missing. "Устанавливай" ->
  `approve install`. "Выпускай" -> `approve release`. "Сними замки" -> `unlock`.
- Every other text in a chat with a feature, and "Устанавливай" and "Выпускай" too: `user {text}` (first 500 characters).
- Prints one short line of context. With a feature: its name, the current step and its name, the chapter to read (absolute path),
  the command that finishes the step (absolute path of `step.js`). Without: the chat id, that no feature is open, the command to start.

### SessionStart

- `startup`, `clear`, or a chat without a feature: this project works by the skill `projector:feature`; load it first; only a plain
  question needs no steps; the chat id; the unfinished features (not at 12.2) with the command to resume them.
- `resume`, `compact` in a chat with a feature: the line of UserPromptSubmit and "read the skill and this chapter again".

## step.js

`node step.js <command>`, run anywhere inside the root or a copy. Exit 0 and what comes next, or exit 1 and everything that is
missing, one line each. `--chat <id>` is needed by `start` and `resume`.

| Command | What it does |
|---|---|
| `start <feature\|bug> <name> --chat <id>` | Name: lower-case Latin letters, digits, `-`. Creates the folder with the templates of its kind (not the guides beside them, `AGENTS.md` and `CLAUDE.md`), `events.jsonl`, links the chat |
| `resume <folder name> --chat <id>` | Links the chat to an existing feature |
| `work [branch]` | Needs an approved plan. Fetches `origin/main`, creates the copy with a new branch from it. Default `feat/<name>` or `fix/<name>`; a later branch (`release/0.2.0`) gets its own copy, `<name>-release-0.2.0` |
| `check` | See below |
| `done <step> [reason]` | Runs the checks of the step, writes `done`, saves the private history, prints the next step. Steps go in order; a finished step may be finished again |
| `skip <step> <reason>` | Only 1.5 for a feature, 1.4 and 1.5 for a bug |
| `status` | All steps with their state, the copy, open bugs |

The feature is the one of the chat (`--chat`) or, without it, the one whose copy or folder contains the current folder, or else the
only unfinished one; with several, it asks for `--chat`.

**Private history**: `git --git-dir=<plugin>/history.git --work-tree=<root>`, `add -f -A specs TODOS.md`, commit "<feature>: step <n>".
Creates the repository when it is missing. A failure is a warning, not a refusal.

**check**, in the copy, everything into `check.log` of the feature folder:
1. Every product file that differs from the merge base with `origin/main` (new ones too; without `Cargo.lock` and deleted files) has
   the content of its last `code` event. Otherwise: "changed past the coding agent: ...".
2. `cargo test --lib`, `cargo clippy --all-targets -- -D warnings`, `cargo build --release`, plus the unit tests in `tests/` if there are
   any the first command does not run.
3. No personal data in the added lines and in the commit messages of the branch: the name of the Windows account, the home folder in
   either slash direction, the global `user.email` of git.
Then `check {tree}`: the tree id of all files as they are, through a temporary index, so that the real one is not touched.

## Formats

Markdown in the feature folder. `{{...}}` is a placeholder of a template: a step whose file still holds one in the checked part is
refused. "Filled" means not empty after trimming. Tables are found by their header row; column order is as given.
"User" means: a `user` event later than the previous step's `done`/`skip`.

| Step | File | Passes when |
|---|---|---|
| 1.1 | `requirements.md`, `## Promised before` | At least one `- ` item, each with `(source: ...)`; or one line `None: <reason>` |
| 1.2 | `requirements.md`, `## Goal` | `Was:` and `Will be:` filled. A bug also has `## Bug` with `Steps:`, `Seen:`, `Expected:`, `Test:`, `Evidence:` filled. User |
| 1.3 | `requirements.md`, table `Id \| Kind \| Action \| Result \| From` | At least one row; ids `R<n>`, unique; `Kind` is `functional` or `quality`, both present for a feature; `From` is `user` or `assumption`; all cells filled. User |
| 1.4 | `golden-path.md` | At least one `## ` screen; each has `Sees:`, `Does:`, `Error:`, `Undo:` filled. User |
| 1.5 | `mockups/` | At least two files. User |
| 1.6 | `research.md` | Feature: `Lower bound:`, `Now:` filled; table `Id \| Candidate \| Numbers \| Basis \| Source` with at least three rows, one id `C0` (do without it), all cells filled, `Basis` is `measured` or `forecast`, a measured row has a digit in `Numbers`; `## Similar projects` with at least one link. Bug: `Cause:` and `Evidence:` filled |
| 1.7 | `decisions.md` | Each `## ` card has either `Not touched: <reason>`, or `Topic:`, a table `Option \| Result \| Price and risk \| Basis` with two or more rows, `Recommended:` and `Chosen:`. `Chosen` appears in a `user` event later than 1.6 (any case, without "(Recommended)"). A feature has a card for each topic: `structure`, `render`, `libraries`, `algorithms`, `practices`. A bug has at least one card |
| 1.8 | `plan.md`, table `Id \| Change \| Files \| Closes \| Test \| After` | At least one row, ids `T<n>`, all cells filled (`After` may be `-`); every requirement is in a `Closes` |
| 1.9 | `plan.md` | 1.8 still holds; `## Will be`, `## Will not be`, `## May get worse`, `## Assumptions` filled; every requirement marked `assumption` is named there. Finished only by the user's "Утверждаю план" |
| 2 | – | A copy exists and at least one `code` event is later than the approval |
| 3 | `results.md`, table `Id \| Closes \| Kind \| Result \| Evidence` | Every requirement is in a `Closes`; `Kind` is `code` or `manual`; the id of a `code` row is found in the copy's `src` or `tests`, the id of a `manual` row in `docs/manual-checks.md` or `tests/manual/` of the copy |
| 4 | `results.md` | Every `Result` is `pass`, `fail` or `not checked`; `Evidence` filled; for `pass` and `fail` it is a file that exists in the feature folder |
| 5 | `bugs.md`, table `Id \| Seen \| Expected \| Test \| From \| Tries \| Status` or the line `None.` | Ids `B<n>`; `Status` is `open`, `fixed`, `left by user` or `not repeated`; `Test` filled; the id of every failed row of `results.md` is in a `Test` |
| 6 | `audit.md` | Filled; a `skill` event `ponytail:ponytail-audit` later than step 5 |
| 7 | – | No bug is `open`, or a `code` event is later than step 6 |
| 8 | `bugs.md`, `results.md` | No bug is `open`; the test of every `fixed` bug has a `pass` in `results.md`; a bug `left by user` is named by its id in a `user` event (question or answer). An open bug with `Tries` 3 or more: "stop and show the user" |
| 9 | copy | `CHANGELOG.md` differs from the merge base with `origin/main`. A feature also changes `README.md` and `README.ru.md`, or gives a reason |
| 10 | copy | Nothing uncommitted; `HEAD^{tree}` equals the last `check`; 4 and 8 still hold |
| 11 | – | `gh pr view <branch> --json state` says `MERGED` |
| 12.1, 12.2 | – | User |
