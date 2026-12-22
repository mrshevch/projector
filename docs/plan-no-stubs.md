# No stubs: implementation plan

Status: approved by the user on 2026-12-22 ("Утверждаю план").

**Goal:** no TODO, empty body, disabled test or unapproved shortcut reaches a commit of TrueStart, and every requirement has been found
in the code by somebody who did not write it.

**Architecture:** one scanner in `core.js` reads the lines a branch adds. Three places call it: the new SubagentStop hook, `done 2` and
`check`. Two new commands of `step.js`: `red` records a test that was seen failing, `review` prepares the diff for a new agent that can only
read. What the user and the reviewer say is recorded by the hook, never by the chat.

**Tech:** Node.js without packages. **Spec:** part 1 of `design-any-project.md`, approved on 2026-12-22 ("Утверждаю дизайн").

## Global constraints

- Code is written by an agent in ponytail ultra, one after the other, because all tasks touch `core.js`. The chat reads each diff against
  the task. Texts are the chat's.
- Everything happens in a copy, `.claude/worktrees/no-stubs`, branch `feat/no-stubs`: TrueStart loads the plugin straight from this
  folder, so a half-built lock here would stop its next chat.
- PreToolUse stays under 100 ms and gets no new work that starts a program. SubagentStop may call git (about 230 ms).
- Fail closed (D7). A format changes in the contract, the template and the check at once.
- Existing tests may be extended, never weakened. All tests: `node --test "locks/*.test.js"`; while working, one with
  `--test-name-pattern`.

## Decisions of this plan

- **Consent** is an answer in the question dialog: the question holds the line's text, the answer is exactly "Оставить". A marker (`TODO`
  and the like) never passes.
- **Old shortcuts:** a text is old when the same branch also removes a line with it, so moving code asks nothing. Copying an old shortcut
  to a second place asks.
- **Every review is a new agent.** The documentation does not say whether the hook fires for an agent that is continued, and it could not
  be tried: the command-line Claude on this PC is signed out. With a new agent each time the answer does not matter.
- **The hook answers with `{"decision":"block","reason":...}`**, the form the documentation spells out for SubagentStop.

## Review focus

1. Windows line ends and a path in Cyrillic: the stub is found all the same (task 2).
2. A shortcut comment of several lines: its first line is compared, the question may hold the whole text (task 2).
3. The user answers "Доделать", or agreed to another line: nothing passes (task 2).
4. Two coders at once: neither is held for the other's stub (task 3).
5. The reviewer names a file that does not exist: the review is sent back (task 5).

## Tasks

### 0. Base

- [ ] Commit what lies uncommitted in `main` since the last session, as it is: the guides of the folders, `step.js` leaving the guides out of a
  new feature. Then the documents of this work as a second commit.
- [ ] Copy and branch; `/.claude/worktrees/` goes into `.git/info/exclude`.
- Check: 32 tests pass in the copy.

### 1. A plan that decides nothing is refused

Files: `core.js`, `templates/plan.md`, `contract.md`, tests. Gives: `hollow(text) -> string[]`, inside `core.js`.

- [ ] Tests, in "planning steps lack a single thing":

```js
lacks('1.3', 'requirements.md', 'functional | filled 1', 'functional | handle edge cases', /handle edge cases/);
lacks('1.4', 'golden-path.md', 'Undo: filled 1', 'Undo: TBD', /TBD/);
lacks('1.7', 'decisions.md', 'Recommended: filled 1', 'Recommended: to be decided', /to be decided/);
lacks('1.8', 'plan.md', '| R1, R2 | filled 1 | filled 1 |', '| R1, R2 | filled 1 | similar to T1 |', /similar to T1/);
lacks('1.8', 'plan.md', '| R1, R2 | filled 1 | filled 1 |', '| R1, R2 | filled 1 | |', /Seam/);
lacks('1.9', 'plan.md', '## Will be\n\nfilled 1', '## Will be\n\nadd proper error handling', /proper error handling/);
lacks('1.9', 'plan.md', '(test: filled 1)', '', /test: /);
```

  And one that spares: `Undo: the list of TODO items comes back` passes 1.4.
- [ ] `hollow` finds, in any case except the first two: `TBD`, `TODO:`, to be decided / determined / defined, implement later, handle (all, the)
  edge cases, appropriate / proper / necessary error handling / validation, write tests for the above, similar to T\<n>. `result()` applies it
  to the whole file of 1.3, 1.4, 1.7, 1.8 and 1.9.
- [ ] Task table: `Id | Change | Files | Closes | Test | Seam | After`, `Seam` filled, `-` allowed.
- [ ] `## Weak spots` in `plan.md`: `- <input or failure> -> <what a reasonable person expects> (test: <id>)`, up to five, or `None: <reason>`.
  Read like `## Promised before`.

### 2. The scanner and the consent

Files: `core.js`, `step.js`, `contract.md`, tests. Gives:
`stub(line) -> { kind, words } | undefined`, `kind` being `marker`, `empty body`, `disabled test` or `shortcut`;
`added(copy) -> { lines: [{ file, line, text }], gone: string[] }`, only product files without `Cargo.lock`;
`unfinished(f, files?) -> string[]`, each `src/a.rs:12, empty body: todo!()` and what to do; `files` limits it to these paths;
`suspicious(f) -> string[]`.

- [ ] Test "what counts as a stub and what does not":

| Kind | Lines that hit |
|---|---|
| marker | `// TODO: later`, `    # FIXME`, `/* HACK */`, `<!-- XXX -->`, `-- TBD` |
| empty body | `todo!()`, `unimplemented!("x")`, `raise NotImplementedError`, `throw new NotImplementedException();`, `throw new Error('not implemented')`, `warn!("not yet implemented")` |
| disabled test | `#[ignore]`, `#[ignore = "slow"]`, `@pytest.mark.skip`, `@pytest.mark.xfail`, `@unittest.skip("x")`, `it.skip('x', () => {`, `describe.only("x"`, `test.todo('x')`, `xit('x'`, `t.Skip()`, `@Disabled`, `[Ignore]` |
| shortcut | `/// shortcut: only the default folder`, `// dropped. shortcut: no scrolling` |
| none | `let todo = list.len();`, `open("TODOS.md")`, `shortcut: Option<Key>, // the key`, `#[serde(default)] shortcut: String`, `iter.skip(1)`, `it.skip(1)`, `return NotImplemented`, `// closes it for now` |

- [ ] Test "what is unfinished stays out, until the user leaves it". `src/меню.rs`, with `\r\n`: `todo!()`, `// TODO: b`,
  `/// shortcut: only ten rows fit,` and a second comment line. `missing('2')` and `check` name all three with file and line. Then:
  - `{ q: '... shortcut: only ten rows fit, scroll when somebody has more ...', text: 'Доделать' }` -> still three;
  - the same question with "Оставить" -> two; a question with the `TODO` line and "Оставить" -> still two;
  - `// shortcut: x` with a question that holds "x" and "Оставить" -> refused, the text is under 10 characters;
  - `src/old.rs`, new in the first commit that `before` makes, with a shortcut, renamed -> nothing; its line copied into a second file -> one;
  - `docs/a.md` with `// TODO` -> nothing.
- [ ] `suspicious`: a comment with "for now", "placeholder", "stub", "stubbed", "dummy", "temporary", "temporarily", "simplified", "later".
  It refuses nothing.
- [ ] `done 2` and `check` add `unfinished(f)` to what is missing.

### 3. Handing in

Files: `lock.js`, `hooks.json`, `contract.md`, `hooks/AGENT.md`, tests. Takes `unfinished(f, files)`. Gives: `handle()` may return
`block: string`.

- [ ] Test "the coder cannot hand in a stub", with `stop(more)` = `handle({ hook_event_name: 'SubagentStop', last_assistant_message: 'DONE',
  ...CODER, ...more })`: a recorded `todo!()` in `src/app.rs` -> `block` names `src/app.rs:1`; agent `a2`, who wrote nothing -> no `block`;
  "BLOCKED: no such API" and "NEEDS_CONTEXT: which limit?" -> none; "Done, nothing BLOCKED: ..." -> `block`; after the repair -> none; a chat
  without a feature -> none.
- [ ] Test through Git Bash, beside the others in "hooks.json through Git Bash": stdout is `{ decision: 'block', reason }`, exit code 0.
- [ ] `hooks.json`: SubagentStop, matcher `^projector:(coder|reviewer)$`. Only files of this agent's `code` events are looked at. The reason
  says what to do: finish it, or answer `BLOCKED:` / `NEEDS_CONTEXT:` with the line the user would have to leave.

### 4. A test must have failed, and must have run

Files: `core.js`, `step.js`, `templates/results.md`, `contract.md`, tests. Gives: event `red { test }`; `programs.test = { run, passed(id),
failed(id) }`; the kind `guard`.

- [ ] `run` is `[['cargo', 'test', '--lib']]`, the id is appended; `unitTests(copy)` joins it as in `check`. `passed('adds')` matches
  `test tests::adds ... ok`, `failed('adds')` matches `test tests::adds ... FAILED`; neither matches `... ignored` or `test tests::adds_two ... ok`.
  These lines were seen on this PC on 2026-12-22.
- [ ] Test "red": output `... FAILED` -> recorded; `... ok` -> refused, "proves nothing"; no line at all -> refused, "did not run", with the end of
  the output; an id that begins with `-` -> refused.
- [ ] Test "check wants every test of results.md": a `code` row whose test is `ignored` -> refused, "has not passed"; passed without `red` ->
  refused, "has never failed"; with `red` -> passes; `guard` without `guard: <id>` in a `Test` cell of `plan.md` -> refused; with it ->
  passes without `red`; the untouched template -> asks nothing.
- [ ] Step 3 looks for the id of a `guard` where it looks for `code`.
- [ ] The coder may call `step.js red` and no other command of it. Test in "10. what the coder may not run".

### 5. The reviewer

Files: `agents/reviewer.md`, `plugin.json`, `core.js`, `lock.js`, `step.js`, `contract.md`, tests. Takes `suspicious(f)`, `block`.
Gives: event `review { agent, text }`; `notReviewed(f) -> string[]`.

- [ ] `step.js review` writes `review.diff`: first the suspicious lines, then the diff of the product files. It prints the path.
- [ ] Test "the hook records the review": from `projector:reviewer` a full table `Id | Where | Verdict | Note` -> event and `review.md`; from
  `other:reviewer` -> nothing. `block`, and no event, when a requirement has no row, a verdict is not `done`, `partly`, `missing`, `stub` or
  `on screen`, a `done` has no `file:line`, or that file is not in the copy. With `stop_hook_active` a second bad answer passes unrecorded,
  so that no agent is caught in a circle.
- [ ] Test "steps 2 and 8 need the review": none -> refused; a `code` event after it -> refused, "older than the code"; `R2` `partly` -> refused
  with its note; all `done` or `on screen` -> passes. Step 3: an `on screen` requirement without a `manual` row -> refused.
- [ ] `reviewer.md`: tools Read, Grep, Glob. The coders' reports are claims. For each requirement the line that does it, not the line that
  mentions it. Then: bodies that return a constant, swallowed errors, code nothing calls, tests that pass without the change or compute what they
  expect with the code under test, limits nobody marked, things nobody asked for. A reason given for a gap does not make it smaller.

### 6. Texts

By the chat: `workflow.md` (exactly the changes of part 1 listed in the design), `SKILL.md`, chapters 1 to 3, `coder.md`, `decisions.md`, the
guides of `agents/`, `locks/`, `hooks/`, `templates/`.

- [ ] `coder.md`: `red` before the body; hand-in `DONE`, `BLOCKED:` or `NEEDS_CONTEXT:`; bad work is worse than none; a limit is reported, not
  hidden; expected values by hand; for each test the change that makes it fail.
- [ ] Chapter 2: how consent is asked, with an example of the question; when the reviewer runs, what it gets, three rounds at most.
- Check: `SKILL.md` stays under 200 lines; every rule said to be locked stands in `contract.md`.

### 7. The whole

- [ ] The stub of 2026-12-22 as a test: a plan of "TBD", then `// TODO` with `todo!()` and an `#[ignore]` test marked `pass`. Refused at 1.9, at
  hand-in, at `done 2` and at `check`, each by itself.
- [ ] `/code-review` over the branch; findings are repaired by an agent.
- [ ] All tests, then merge into `main` here. Nothing is pushed: there is no remote.
- [ ] In the next real chat of TrueStart: a coder with a stub is held, `review.md` appears. Until then this is "not checked": hooks of a
  plugin run only in a chat that has it switched on.

## Will not be

Part 2 (profiles, other projects). The 13 old shortcuts. A check that a test was not weakened after its `red`.

## May get worse

- `check` stays as long as it is; `red` adds one run of one test, with a build, for each new test.
- One or two reviewer runs and one question for each new shortcut.
- Until part 2 all of it knows only `cargo`.

The approval of this plan is also the permission for the commits of task 0, for those on the branch and for the merge into the local `main`.
