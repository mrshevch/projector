# Workflow skill with locks: implementation plan

Status: approved by the user on 2026-12-22 ("Утверждаю план").

**Changed the same day:** the user made the folder `Projector` for this. So the skill, the agent and the locks are a Claude Code
plugin there, with a git of their own, switched on only for TrueStart (`--scope local`). What follows from it: paths below that
said `.claude/...` are now folders of Projector; the history of `specs/` and `TODOS.md` is `Projector/history.git`; the user
switches the locks on with the plugin command instead of a settings file. The exact contract of the scripts is `contract.md`;
there one append-only `events.jsonl` replaces `state.json` and `answers.jsonl`, so that parallel hooks cannot overwrite each other.

**Goal:** a new chat in this folder follows `workflow.md` step by step, and scripts refuse what is out of order.

**Architecture:** the skill `feature` tells Claude what to do. `lock.js` runs as a hook and refuses. `step.js` is the only way
to finish a step: it checks the step's result and writes the state. What the user says is recorded by the hook, never by Claude.

**Tech:** Node.js without packages, tests with `node --test "locks/*.test.js"`. **Spec:** `workflow.md`, `decisions.md`.

## Global constraints

- Everything new is private: it lies in Projector, and `/.claude/` is ignored by the public repository. No link to them from
  published files.
- The scripts are written by an agent in ponytail ultra; the texts by the chat.
- Hook input is read as UTF-8. A broken state or script refuses, with the reason and how to repair it.
- A lock answers in under 100 ms. It starts no slow program: tests, `cargo` and `gh` run only in `step.js`.

## Files

| Path | What it is |
|---|---|
| `skills/feature/SKILL.md` | Common rules, list of steps, where Claude stops; under 200 lines |
| `skills/feature/1-brainstorm.md`, `2-code.md`, `3-bugs.md`, `4-github.md`, `5-release.md` | One chapter per part: steps 1, 2-4, 5-8, 9-11, 12 |
| `skills/feature/templates/` | Requirements, decision card, golden path, plan, manual test, bug |
| `agents/coder.md` | The coding agent: starts ponytail ultra first; may not run the program, commit or push |
| `locks/lock.js`, `hooks/hooks.json` | The hook and where it is called |
| `locks/step.js` | `start`, `resume`, `work`, `done`, `skip`, `check`, `status` |
| `locks/core.js`, `locks/locks.test.js` | What both share; the tests |
| TrueStart: `specs/features/<date>-<name>/` | One feature: `events.jsonl`, `requirements.md`, `golden-path.md`, `research.md`, `decisions.md`, `plan.md`, `bugs.md`, `results.md` |

## Review focus

1. The user writes "Утверждаю план, но сначала ..." -> nothing opens.
2. An agent's report quotes the phrase -> nothing opens.
3. Claude changes `src/` through the shell instead of the edit tool -> the commit is refused.
4. The chat is compacted or reopened -> it goes on from the same step.
5. Two chats work on two features at once -> each sees its own state.

## Tasks

### 1. Private history
- [ ] `Projector/history.git`: a repository over the TrueStart folder that holds only `specs/` and `TODOS.md`. First commit.
  `step.js done` commits to it by itself.
- Check: `git status` of the public repository is clean; a deleted private file can be restored.

### 2. `lock.js`
- Interface: `decide(event, state) -> null | reason`, pure; around it: read stdin, find the feature by `session_id`, answer.
- [ ] PreToolUse, refusals: product code (`src`, `installer`, `tests`, `.github`, `.cargo`, `build.rs`, `Cargo.*`,
  `truestart.rc`, `app.manifest`) without an approved plan, or not by `coder`, or by a `coder` that has not started
  `ponytail:ponytail` with `ultra`; `git commit` when the tree is not the one `step.js check` passed; `gh pr merge` while
  step 11 is not ready; a push to `main` or a forced push; `--install`, the setup and a release tag without their approval;
  any change to Projector, `.claude/settings*` or `events.jsonl` except through `step.js`.
- [ ] PostToolUse: remembers which files `coder` changed (hash), so that a change made around the lock is found at the commit;
  writes the user's answers from the question dialog to `events.jsonl`.
- [ ] UserPromptSubmit: the whole trimmed message is "Утверждаю план" / "Устанавливай" / "Выпускай" / "Сними замки"; the plan
  phrase opens nothing while the plan check fails, and says what is missing. Every message gets one line: feature, step.
- [ ] SessionStart: a new chat -> "load the skill `feature`"; resumed or compacted -> the step and the chapter to read again.
- Tests: one per refusal and its permitted twin, the five lines of the review focus, a broken `events.jsonl`, Cyrillic input.

### 3. `step.js`
- [ ] `start <feature|bug> <name>`: folder, state, link to this chat.
- [ ] `done <step>`: refuses unless the step's result is there. 1.1 every promise has a source; 1.3 every requirement has an id,
  a result, "user" or "assumption"; 1.6 a lower bound and at least three candidates with numbers or the word "forecast";
  1.7 every card has the user's answer in `events.jsonl` or a reason why the topic is not touched; 1.9 every requirement has
  a task and a test, "what may get worse" is not empty; 5-8 every bug has a manual test and a status; 9 the changelog changed;
  11 every requirement has a result with evidence and no bug is open.
- [ ] `check`: runs tests, clippy, release build and the search for personal data; remembers the tree they passed on.
- Tests: for each step one result that passes and one that lacks a single thing.

### 4. The skill
- [ ] `SKILL.md`, five chapters, templates, from `workflow.md`. Each step: why, what to read, what to do, what the result must
  hold, a good and a bad example from this project (the 400 ms pause, the silent render choice, the setup nobody
  understood), how to finish it. No word about a rule that a lock does not hold and that is not marked so.

### 5. The coding agent
- [ ] `coder.md`: first action is the skill `ponytail:ponytail` with `ultra`; gets task, requirements, decisions; reports the
  diff, what it did differently and what it did not check.

### 6. The public repository (branch `chore/workflow`, pull request)
- [ ] `.gitignore`; `AGENT.md`: where the workflow exists on the PC, it is followed; an approved plan permits push and merge; the
  separate yes stays for installing and releasing. `main` is reached only through a pull request.
- [ ] Remove the local setting that makes a bare `git push` go to `main`.
- [ ] **Needs the user's yes:** a GitHub rule for `main`: pull request and green CI required, no forced push. It holds even where
  the local locks do not.

### 7. Tools for manual tests

**Taken out on 2026-12-22** by the user: "Тесты принадлежат не скиллу, а проекту". The work done so far lies in TrueStart's local branch
`chore/manual-tests`, unpublished; it goes on as TrueStart's own work.
- [ ] The scripts from `specs/bug-hunt/scripts` and today's `r27`-`r30` go to `tests/manual/`: one command builds the isolated copy,
  one runs the tests of a named feature. Searched for personal data.
- [ ] `docs/manual-checks.md`: every check gets an id and a feature; the open ends of the 19 known bugs become checks.

### 8. Switching on and trial
- [ ] The user installs the plugin with one command. A new chat goes through a made-up small feature in a copy of the project;
  every lock is tried once on purpose.
- Not proven until then: the button text reaches the hook like a typed message; the question dialog reaches PostToolUse; the
  hooks work in a feature's own copy (worktree); the name of the agent in the hook input.
- If one of them fails: the plan is changed and shown again, nothing is worked around.

## Not in this plan

A benchmark script (step 9 needs it: proposed as the first real feature). Research on today's TrueStart. Any change to the
program.
