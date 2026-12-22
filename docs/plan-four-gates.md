# Four gates: implementation plan

Status: approved by the user on 2026-12-22 ("Утверждаю план").

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development, one task after the other. Steps use checkboxes.

**Goal:** the locks ask for proof at four gates and leave the way there to the model.

**Architecture:** the 21 steps in `core.js` go. In their place come functions that look at the feature as it is now: what the plan lacks, what is not proven, what
is unfinished. The hook calls them at the approval, the commit and the merge, `step.js check` calls all of them. The hook also records the checker's report.

**Tech Stack:** Node.js without packages, git, `node --test`. **Spec:** [design-four-gates.md](design-four-gates.md), approved on 2026-12-22. Read both.

**Covers** points 1 and 2 of the design's "Order". The trial build of TrueStart and the measuring come after it, see the end.

## Global constraints

- Everything happens in `.claude/worktrees/four-gates`, branch `feat/four-gates` from `main`: TrueStart loads the plugin from this folder, so a half-built lock must
  never lie in `main`. The copy and the branch `no-stubs` stay as they are. From it only committed code is taken (`git show c662ebc:<file>`).
- Code (`locks/*.js`, `hooks.json`) is written by an agent in ponytail ultra: its first action is the Skill tool, `ponytail:ponytail`, args `ultra`. "Follow ponytail rules for
  all code you write" stands in every brief. One agent at a time, because the tasks share `core.js`. Texts are the chat's.
- The chat reads each diff against its task. One fresh reviewer looks at the whole branch at the end.
- Fail closed (D7): in PreToolUse an error refuses. PreToolUse stays under 100 ms; only commit and merge may take about 250 ms.
- Every refusal has a test and a permitted twin. A test of something that stays is not weakened. A test of something that goes is deleted with it.
- Tests never call `cargo`, `gh` or the network. All: `node --test "locks/*.test.js"`. One: add `--test-name-pattern "<name>"`.
- A format changes in the contract, the template and the check. Files are in English, the phrases and "Оставить" in Russian.
- No `history.git/`, no local settings, no switching the plugin on.

## Decisions of this plan

Small things the design left open. The user sees them here.

- **Merge asks for the same proof as the commit.** If the user says something new while the pull request waits, it lands in `Added`, and the merge waits until it is proven.
- **A push** sends only a commit whose tree some `check` has seen. Deleting a remote branch is allowed for the branches of this feature.
- **`CHANGELOG.md`, `README*.md` and `Cargo.lock` do not count as touching a folder.** Otherwise every feature would have to explain the guide of the root folder.
- **Existing guides called `AGENT.md` are still known.** TrueStart has them. A new folder needs `AGENTS.md`.
- **A message of the user is recorded up to 5,000 characters**, not 500: a choice at the end of a long answer has to be found.
- **Agents may use `git checkout`, `commit` and the like outside the project**, to read somebody else's code. Inside it they may not. `gh` is closed to them everywhere.
- **"Older than" compares file times.** It only informs, except for a scenario the checker saw failing.

## Review focus

1. The user answers four questions in one long typed message: the choice at its end counts (task 3).
2. The checker writes `**fail**` or `` `S1` `` in its table: read as `fail` and `S1` (task 3).
3. `Kept as` names a test with its module, `tests::opens_at_once`, or two tests: both are found (task 2).
4. The chat is reopened under a new id: the approval still holds, ponytail ultra is asked for again (task 3).
5. The pull request is merged and the copy already removed: `close`, `status` and deleting the remote branch still work (task 4).

## Files

| File | Afterwards |
|---|---|
| `locks/core.js` | Paths, events, git, shell parser and refusals as today. "The steps" is replaced by "The plan", "The proof", "What is unfinished", "The guides" |
| `locks/lock.js` | Hook. Records ponytail for everybody, no longer the coder's files. New: SubagentStop |
| `locks/step.js` | `start`, `resume`, `work`, `check`, `close`, `status` |
| `agents/checker.md` | New. `agents/coder.md` changes |
| `skills/feature/` | `SKILL.md`, `1-plan.md`, `2-work.md`, `3-ship.md`; `templates/`: `plan.md`, `plan.bug.md`, `proof.md` |
| `docs/` | `contract.md`, `workflow.md` rewritten; `requirements.md`, `decisions.md`, guides follow |

Events that stay: `start`, `user`, `approve`, `work`, `ponytail`, `check`; of a chat all. New: `review {failed: [ids]}`, `close {branch}`. Gone: `done`, `skip`, `skill`, `code`.

---

## Tasks

### 0. Base (chat)

- [ ] Commit `docs/` on `main`: design, plan, the line in the guide.
- [ ] `git worktree add .claude/worktrees/four-gates -b feat/four-gates main`.
- [ ] Rename the guides `AGENT.md` to `AGENTS.md` with every mention, as commit c662ebc did; `CLAUDE.md` says `@AGENTS.md`. Commit.
- Check: `node --test "locks/*.test.js"` gives 32 pass; `git grep -n "AGENT\.md"` finds only TrueStart's own files, the fixture and old plans.

### 1. Unfinished lines, empty words, guides

**Files:** `locks/core.js`, `locks/locks.test.js`. Only additions; the steps still work.

**Interfaces.** Produces, all exported from `core.js`:
- `stub(line) -> { kind, words } | undefined`, `unfinished(f, seen?) -> string[]`, `added(copy, seen?)`, taken from c662ebc together with `written` and `comment`. Without the
  parameter `files`, without `suspicious`. `seen` is what `changes(copy)` returns.
- `hollow(text) -> string[]`, from c662ebc, without "similar to T<n>" and "write tests for the above".
- `guides(copy, seen?) -> { bare: string[], stale: string[] }`, folders with `/`, the root is `.`.
- `TEXTS = /(^|\/)(agents?|claude)\.md$/i`.

- [ ] The fixture: `src/AGENT.md` becomes `src/AGENTS.md`; new are `old/AGENT.md`, `old/a.rs`, `old/b.rs`, `src/old.rs`.
- [ ] **Tests first.** Take over "what counts as a stub and what does not" unchanged, and "what is unfinished stays out, until the user leaves it" with
  `core.unfinished(reload())` where it asked `missing('2')`, without the lines about `check` (task 4 adds them) and about `files`. New:

```js
test('a new folder needs its guide, a touched one a true guide', () => {
  open(); work();
  const is = (bare, stale) => assert.deepEqual(core.guides(copy), { bare, stale });
  is([], []);
  write(copy, 'CHANGELOG.md', 'new\n'); write(copy, 'README.md', 'new\n'); write(copy, 'Cargo.lock', 'new\n'); is([], []);
  write(copy, 'src/app.rs', 'new\n'); is([], ['src']);
  write(copy, 'src/AGENTS.md', 'new\n'); is([], []);
  write(copy, 'src/new/deep/a.rs', 'x\n'); is(['src/new', 'src/new/deep'], []);
  for (const dir of ['src/new', 'src/new/deep']) { write(copy, `${dir}/AGENTS.md`, 'x\n'); write(copy, `${dir}/CLAUDE.md`, 'see there\n'); }
  is(['src/new', 'src/new/deep'], []);
  for (const dir of ['src/new', 'src/new/deep']) write(copy, `${dir}/CLAUDE.md`, '@AGENTS.md\n');
  is([], []);
  write(copy, 'specs/x/a.md', 'ignored by git\n'); is([], []);
  fs.rmSync(path.join(copy, 'old/b.rs')); is([], ['old']); // its guide still has the old name
});
```

  And one for `hollow`: `TBD`, `TODO: ask`, `To be determined`, `handle all the edge cases`, `appropriate error handling` are found; "the list of TODO items comes back" is not.
- [ ] Run them: they fail with "is not a function".
- [ ] Implement. `guides`: folders before and now from `git ls-tree -r --name-only -z` of `from` and `tree`, parents included; touched folders from
  `git diff --name-only --no-renames -z from tree`, deleted files too. A folder is stale if a file in it changed, other than the guides and the three names above, and it has a
  guide the branch does not change: `AGENTS.md`, or `AGENT.md` where there is no other.
- [ ] All tests pass. Commit `feat: find unfinished lines, empty words and missing guides`.

### 2. The plan and the proof

**Files:** `locks/core.js`, `locks/locks.test.js`. Still only additions, next to the steps.

**Interfaces.** Consumes `hollow`. Produces:
- `planLacks(f) -> string[]`: the table of gate 1 in the design, row by row. If a placeholder is left, only the placeholders.
- `scenarios(f) -> { Id, Do, See, From }[]`: `plan.md`, then `## Added` of `proof.md`. In a bug `S1` counts as `From: bug`.
- `proven(f) -> string[]`: the plan is approved, and points 2 to 5 of `check` in the design. Reads files only, starts no program.
- `tells(f, seen) -> string[]`: what `check` says without refusing.
- `lastWork(f)`, `copyOf(f)` skip branches that begin with `proto/`. `since(f) -> number`: index of the last `work` that is neither `proto/` nor `release/`, or -1.

Formats: `Id|Do|See|From`, ids `S<n>`; `Id|Question|Chosen|Instead of`; `Id|Result|Evidence|Kept as`. `Kept as` holds `-` or names divided by commas; of `a::b` the last part is looked for.
`Chosen` is found in a `user` event of this feature, compared with `plain`. `Look:` and evidence are files inside the feature's folder.

- [ ] **Tests first.** `GOOD` is a complete plan as text: `Look: unchanged`, `Checker: no, one line changes`, all sections, S1 (`user`), S2 (`assumption`), D1 with `Chosen` "Два потока (Recommended)".

```js
test('a plan lacks a single thing', () => {
  const lacks = (from, to, why, kind = 'feature') => {
    open(kind); say('Пусть будет два потока.');
    const text = kind === 'bug' ? GOOD.replace('## Promised before', '## Cause\n\nsrc/a.rs:3 (evidence/a.txt)\n\n## Promised before') : GOOD;
    put('plan.md', text); assert.deepEqual(core.planLacks(reload()), []);
    assert.ok(text.includes(from), from); put('plan.md', text.replace(from, to));
    const m = core.planLacks(f); assert.equal(m.length, 1, `${from}: ${m.join(' / ')}`); assert.match(m[0], why);
  };
  lacks('Was: x', 'Was:', /Was/);                          lacks(' (source: docs/a.md:3)', '', /source/);
  lacks('| S2 |', '| S1 |', /S1.*twice/);                  lacks('| S2 |', '| R2 |', /S<number>/);
  lacks('| one list |', '| |', /See/);                     lacks('| assumption |', '| bug |', /From/);
  lacks('Два потока (Recommended)', 'Четыре потока', /Четыре потока/);
  lacks('- the name: short', '', /Decided by Claude/);     lacks('10 KB more', '', /May get worse/);
  lacks('sorting', '', /Will not be/);                     lacks('sorting', 'TBD', /TBD/);
  lacks('sorting', '{{x}}', /placeholder/);                lacks('src/a.rs:3 (evidence/a.txt)', '', /Cause/, 'bug');
  lacks('Look: unchanged', 'Look: mockups/a.html', /a\.html/); lacks('Look: unchanged', 'Look: ../../../TODOS.md', /TODOS/);
  lacks('Checker: no, one line changes', 'Checker: no', /Checker/); lacks('Checker: no, one line changes', 'Checker: maybe', /Checker/);
});
```

  "None: <reason>" passes for the promises and for the decisions; `None:` alone does not. CRLF and a BOM change nothing.

```js
test('the proof lacks a single thing', () => {
  // Copy with src/app.rs = 'fn opens_at_once() {}'; evidence/a.txt exists; plan GOOD, approved.
  const PROOF = '## Added\n\n| Id | Do | See | From |\n|---|---|---|---|\n| S3 | press Esc | it closes | bug |\n\n## Proof\n\n| Id | Result | Evidence | Kept as |\n|---|---|---|---|\n'
    + '| S1 | pass | `evidence/a.txt` | tests::opens_at_once, MT-7 |\n| S2 | not checked | only the installed program shows it | - |\n| S3 | pass | evidence/a.txt | MT-7 |\n';
  // PROOF passes. Two lines: '| S3 | pass' -> '| S4 | pass' (S3 has no row, S4 is no scenario); '| S3 | press' -> '| S1 | press' (S1 twice, S3 is no scenario)
  // Each of these gives exactly one line:
  //  '| S1 | pass'          -> '| S1 | fail'          /S1/
  //  '| S1 | pass'          -> '| S1 | good'          /Result/
  //  '`evidence/a.txt`'     -> 'evidence/none.txt'    /none\.txt/
  //  'only the installed program shows it' -> ''      /S2.*Evidence/
  //  '| S2 | not checked'   -> '| S2 | left by user'  /S2/  and passes after add({ type: 'user', q: 'Leave S2?', text: 'да' }), not after say('S21 bleibt')
  //  'evidence/a.txt | MT-7' -> 'evidence/a.txt | -'  /S3.*Kept as/
  //  'MT-7 |\n| S2'         -> 'MT-8 |\n| S2'         /MT-8/
  // plan.md changed after the approval                /not approved/
});
```

  Write these as code with the helper form of the test above. Then the checker, with `Checker: yes`: no `review` -> refused; a `review` before the last `work` -> refused; one after it -> passes;
  after `work('release/0.2.0')` and `work('proto/x')` still passes; `review {failed: ['S1']}` with older evidence -> refused, evidence touched later (`fs.utimesSync`) -> passes.
  And `tells`: evidence older than `src/app.rs`, a file changed after the report, `README.ru.md` unchanged in a feature but not in a bug, S2 `not checked`, S2 not kept: one line each, none when it does not apply.
- [ ] Run: they fail. Implement. All tests pass. Commit `feat: read the plan and the proof`.

### 3. The locks

**Files:** `locks/core.js` (`refusal`, `codeRefusal`, `pushed`, `guarded`), `locks/lock.js`, `hooks/hooks.json`, `locks/step.js` (two places), tests.

In `step.js` already now: `work proto/<name>` needs no approval, every other branch does; `pastTheAgent` goes, because the hook no longer records `code`.

**Interfaces.** Consumes `planLacks`, `proven`, `scenarios`. Produces: `report(f, text) -> { lacks: string[], failed: string[] }`, reading the table `Id|Verdict|Evidence|Note`;
`handle()` may also return `block: string`. Event `ponytail {agent}`, for the chat with its session id as `agent`.

| Call | New rule |
|---|---|
| Edit/Write of product code | A feature; ponytail ultra started by this agent or this chat; the file lies in a copy of the feature; outside `proto/` the plan is approved |
| `git commit` | Not by an agent; in the feature's copy (`proto/` is not it); `proven(f)` is empty; `treeOf(copy)` is the last `check` |
| `git push <branch>` | Not by an agent; no name with `proto/`; the tree of what is sent, `<src>^{tree}` in the folder of the command, equals that of some `check`. If git cannot read it, refused like one that `check` has not seen |
| `git push --delete`, `:branch` | Only branches of this feature's `work` events |
| `gh pr merge` | Not by an agent; `proven(f)` is empty; `HEAD^{tree}` of the copy is the last `check` |
| Any agent | No `gh`, no start of `truestart.exe`; no `commit push tag merge rebase reset checkout switch stash` inside the root |
| Edit/Write of `review.md` in a feature's folder | Refused like `events.jsonl` |

Hook:
- `PostToolUse` keeps the answers of the user and `ponytail`; matcher `Skill|AskUserQuestion`.
- `UserPromptSubmit`: "Утверждаю план" runs `planLacks`, then writes `approve`. No `done`. Messages up to 5,000 characters.
- `SubagentStop`, matcher `(^|:)checker$`. Goes without a record: no feature, plan not approved (that is its first job), no copy, a message that begins with `BLOCKED:` or `NEEDS_CONTEXT:`.
  A complete report: `review.md` is the whole message, event `review`. An incomplete one is held with `{"decision":"block","reason":...}` naming the missing scenarios, unless
  `stop_hook_active` or the chat is unlocked: then it goes, unrecorded. An error of the lock's own: exit code 1 and stderr, as in c662ebc.

- [ ] **Tests first.** Rewrite 7, 8, 9, 10, "PostToolUse records", "review focus 1, 2", "an incomplete plan is not approved" to the table above, with `GOOD` and `PROOF` in place of the old templates;
  in "the line of context" 500 becomes 5,000, in "review focus 3 and check" the part about the coding agent goes. Everything in tests 1 to 6 stays. Among them:

```js
// 7
refused(edit(file), /ponytail/); skill('full'); refused(edit(file), /ponytail/); skill('ultra'); allowed(edit(file));           // the chat itself
refused(edit(file, { agent_id: 'a9', agent_type: 'general-purpose' }), /ponytail/);                                            // each one for itself
run(['resume', folder, '--chat', 'reopened'], { cwd: root, plugin }); chat = 'reopened'; refused(edit(file), /ponytail/);      // review focus 4, and `approved` still holds
// before the approval: a file in the proto/ copy is allowed, one in the root /outside/, one in the feature's copy /not approved/
// 8, with PROOF and a check event: allowed; each refused: from proto/ /copy/, by an agent /chat/, S1 = fail /S1/, a file changed /check/, plan changed /not approved/
// 9
allowed(bash(`git -C "${copy}" push -u origin feat/${f.name}`)); refused(bash(`git -C "${copy}" push origin proto/x`), /proto/);
allowed(bash(`git push origin --delete feat/${f.name}`)); refused(bash('git push origin --delete feat/other'), /feature/);
// 10, for the coder and for general-purpose: `gh pr view 5` refused; `git checkout x` refused in the root, allowed with cwd = base
```

```js
test('the report of the checker', () => {
  const stop = (text, more) => handle({ hook_event_name: 'SubagentStop', session_id: chat, cwd: root, agent_id: 'c1', agent_type: 'projector:checker', last_assistant_message: text, ...more }, { root, plugin });
  const table = rows => `| Id | Verdict | Evidence | Note |\n|---|---|---|---|\n${rows}\n\nNothing else.`;
  const all = '| `S1` | **fail** | evidence/a.png | too late |\n| S2 | not seen | - | no touch screen |';
  // before the approval, without a copy, BLOCKED: -> { code: 0, out: '', err: '' }, no event, no review.md
  // stop(table('| S1 | pass | x | |')) -> block names S2; the same with stop_hook_active: true -> goes, no event
  // stop(table(all.replace('not seen', 'maybe'))) -> block names S2
  // stop(table(all)) -> goes; events('review')[0].failed is ['S1']; review.md holds "Nothing else."
  // agent_type 'projector:coder' -> goes, nothing written
});
```

  "hooks.json through Git Bash": also SubagentStop: an incomplete report prints JSON with `decision` "block", exit code 0. Long message: `say('x'.repeat(4000) + ' два потока')` satisfies `Chosen`.
- [ ] Run: they fail. Implement. All tests pass, the old ones of the steps too, except the one line that ends 1.1 to 1.9 with the approval: it goes. Commit `feat: locks at four gates`.

### 4. step.js without steps

**Files:** `locks/step.js`, `locks/core.js` (`STEPS` and all that only it uses go), `locks/lock.js` (`SessionStart`), `skills/feature/templates/`, tests.

**Interfaces.** Consumes everything above. Produces `standing(f, plugin, chatId) -> string`, `isOpen(f) -> boolean` (no `close` after the last `work` that is not `proto/`).

| Command | Does |
|---|---|
| `start`, `resume`, `work` | As they are after task 3 |
| `check` | Refuses on points 1 to 8 of the design, all of them in one answer. Under each failed command its last 60 lines. Then what `tells` says, on success too |
| `close` | `gh pr view <branch of lastWork> --json state` must say `MERGED`; writes `close`. Needs no copy |
| `status` | What the plan lacks; each scenario with its result; the copies; `standing` |

- `check` runs the commands of today and, in addition, `proven`; if product code has changed, a `ponytail` event after `since(f)` and at least one name in `Kept as`; `unfinished`; `guides`, a stale folder passes with a line
  `- <folder>: <reason>` under `## Guides` of `proof.md`; `CHANGELOG.md` changed; personal data; the tree is still the same.
- `standing`: `Feature x: the plan is not approved.` or `plan approved; 9 scenarios: 6 pass, 1 fail, 2 open; no checker's report yet.` or `merged and closed. Something new gets a new chat.` Then the chapter:
  `1-plan.md` until the approval, `2-work.md` until a `check` after the last `work`, `3-ship.md` from then on. Then the path of `step.js` with `--chat`. It never throws on a half-written file.
- `start`, `work`, `check`, `close` save the private history when they succeed.
- Templates: `plan.md`, `plan.bug.md` (with `## Cause`, and `S1` is the bug itself), `proof.md`. The other nine files go; the two guides stay. `Added` has a header and no row. A line under each heading says what
  belongs there, not as a placeholder.

- [ ] **Tests first.** Delete those of the steps. Adapt start/resume/status, work, check, SessionStart, "two chats". New: one feature from beginning to end, with the real templates:

```js
test('one feature from start to close', () => {
  // `complete` puts into the placeholders: Look unchanged; Checker "no, small"; From user; Chosen "Два потока"; everything else "filled 1", as `fill` does
  open(); complete('plan.md'); say('Два потока');
  assert.match(say('Утверждаю план').out, /approved.*2-work\.md/s); assert.ok(go('work').ok); reload(); copy = core.copyOf(f);
  // Skill ponytail ultra, Edit of src/app.rs allowed, file written, CHANGELOG written, proof.md filled, evidence written
  const first = go('check'); assert.match(first.lines.join('\n'), /src.*AGENTS\.md/);         // the guide of src/
  // "- src: nothing new is easy to break" -> check passes, tells README.md
  allowed(bash('git commit -m "feat: x"', { cwd: copy })); sh(copy, 'add', '-A'); sh(copy, 'commit', '-q', '-m', 'feat: x');
  allowed(bash(`git push -u origin feat/${f.name}`, { cwd: copy })); allowed(bash('gh pr merge 5 --squash'));
  core.programs.gh = answer('OPEN'); assert.equal(go('close').ok, false);
  sh(root, 'worktree', 'remove', '--force', copy); core.programs.gh = answer('MERGED'); assert.ok(go('close').ok);   // review focus 5
  assert.match(say('x').out, /closed/); allowed(bash(`git push origin --delete feat/${f.name}`));
  assert.ok(go('work', `fix/${f.name}`).ok); assert.match(say('x').out, /plan approved.*2-work\.md/s);   // open again
});
```

  And: a failing command that prints 100 numbered lines -> the answer holds line 100 and line 41, not line 40. Every untouched template is refused at the approval. An unfinished line -> `check` refuses it, and passes after "Оставить".
- [ ] Run: they fail. Implement. All tests pass, `git grep -nE "STEPS|stepOf|golden-path|results\.md|bugs\.md" locks` finds nothing. Commit `feat: step.js works by gates`.

### 5. Contract (chat)

- [ ] Rewrite `docs/contract.md` from the code, not from memory: words, events, the table of task 3, the commands of task 4, formats of `plan.md`, `proof.md` and the checker's report, "Unfinished" and the
  guides. Then `locks/AGENTS.md`, `hooks/AGENTS.md`.
- Check: each refusal in the contract is found in the code by its text, and the other way round. Commit.

### 6. Agents (chat)

- [ ] `agents/checker.md`, tools `Skill, Read, Grep, Glob, Bash`. It says: never change a file of the project, pictures and logs go into `evidence/` of the feature's folder. **First job:** what an awkward user, PC or
  moment does; the neighbouring cases of today's `1-brainstorm.md` as a starting point, not as a list to work off; answer with rows `Id | Do | See | From`. **Second job:** run each scenario on the
  trial build as the project's guide says, look at each picture yourself, a claim of the coding agent is no evidence; then `ponytail:ponytail-audit` on the changed files and what is connected; every finding
  with input and wrong result. Answer: the table of task 3 with one row for each scenario, below it the findings or `Nothing else.`, then what it did not look at. In doubt the worse verdict.
- [ ] `agents/coder.md`: tools plus `WebFetch, WebSearch`; it may change files through the shell; the hand-in states `DONE`, `BLOCKED:`, `NEEDS_CONTEXT:`; every known limit is reported; an existing test is never weakened.
  It is no longer "the only agent that writes code".
- [ ] `plugin.json`: both agents, new description. `agents/AGENTS.md`.
- Check: `claude plugin validate .` passes. Commit.

### 7. Skill (chat)

- [ ] `SKILL.md`, `1-plan.md`, `2-work.md`, `3-ship.md` as "The skill", "Gate 1", "Gate 2", "Who writes code" in the design say; the five old chapters go. Results and reasons, no order of steps. The bad examples
  stay: the setup nobody understood, "within the limit" that ended the search, Claude's own ban called the user's, the 400 ms pause.
- [ ] It also says what no lock shows: a choice of the user is written into `Chosen` in their own words; `step.js work` first, then ponytail ultra, again after a compaction, and that a `/ponytail` typed by the
  user is not seen by the hook; each finding of the checker becomes a row in `Added` or is named to the user as outside the plan.
- [ ] The guides of `skills/`, `skills/feature/`, `templates/`.
- Check: the four files hold at most 12,000 characters (`cat ... | wc -m`); every command and heading they name exists. Commit.

### 8. The other documents (chat)

- [ ] `workflow.md` by gates, with the note that the user approved it with the design. `requirements.md`: the ten changes of the design's table, each marked as said on 2026-12-22; G10 is copied from c662ebc.
- [ ] `decisions.md`: D15 four gates, D16 which decisions go to the user, D17 who writes code, D18 the checker. D12 to D14 belong to the stopped branch. `design-any-project.md`: part 1 replaced. Root guide.
- Check: `git grep -nE "twelve steps|21 steps|1\.9|step 9"` finds only old plans and the design. Commit.

### 9. Finish

- [ ] A fresh reviewer, read only, gets the design, this plan and `git diff main...feat/four-gates`. Its findings with a concrete case are repaired with a test.
- [ ] Rehearsal in a throwaway repository through the real `hooks.json` and `step.js` processes: a feature with a checker's report and a bug, both up to an allowed commit.
- [ ] All tests, `claude plugin validate .`, search for personal data in the diff. Merge into `main` here, without a remote; the copy is removed, the branch stays.
- [ ] Tell the user what was not tried: the plugin in a real chat. Switching it on is theirs.

## After this plan

- **TrueStart**, in its own chat: the trial build as the first feature. Its guides become `AGENTS.md` with it or before. Pushing there needs the user's yes.
- **Measuring**, when the trial build exists and the user has signed in to `claude`.
- **The line in the user's `CLAUDE.md`**, only with their yes: "In projects with the plugin Projector the chat switches ponytail to `ultra` before it writes code."
- Part 2 of `design-any-project.md`.

The approval of this plan is also the permission for the commits it names in this folder and for the merge into the local `main`.
