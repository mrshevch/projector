# The workflow of TrueStart

Status: **frozen 2026-12-22, approved by the user** ("Замораживаем"). A change needs the user's word.
Changed on their word the same day: step 3, manual tests are part of the project.
`*` marks what Claude proposed and the user approved with the whole; everything else comes from the user (`requirements.md`).

## Rules for every step

1. Steps go in order. A step is done when its result exists as a file or as output, not when Claude says so.
2. Every fact has a source: file and line, link, or output from this chat. Without one Claude writes "not checked".*
3. A decision is marked "user" or "assumption". An assumption is never presented as the user's decision.*
4. What the user says about behaviour is written into the feature's requirements in the same turn.*
5. Every message starts with the step, for example "Step 1.6: research".*
6. While planning, Claude decides nothing by itself. After the plan is approved, it asks only in the cases listed under
   "Where Claude stops".
7. If the work has to leave the approved plan, Claude stops, shows a decision card, updates the plan and gets it approved
   again.*
8. Nothing outside the plan is added or repaired. Findings elsewhere are listed for the user.*
9. This workflow replaces the S/M/L tiers and the superpowers process skills in this project.*

## Step 0. Start*

- The first message decides the kind: **feature** (all steps), **bug** (short step 1, below), **question** (an answer, no
  steps). Claude names the kind; the user can correct it.
- A second feature in the same chat: Claude proposes a new chat.
- A folder `specs/features/<date>-<name>/` is created: state, requirements, research, decisions, plan, bugs. A reopened or
  compacted chat goes on from the state file.

## Step 1. Brainstorm

- **1.1 Promised before.*** Requirements, tests, ADRs, changelog and code around the feature. Result: the list of what must
  not break. Open branches that touch the same files are named.
- **1.2 Retelling.*** Goal and "was -> will be" through the user's eyes. Stop: the user confirms.
- **1.3 Requirements.** Functional and non-functional. One question at a time, the most decisive first, each with options and
  a recommendation, until no important unknown is left. Claude goes through the neighbouring cases itself: again, past it,
  cancel, empty, very many, long names, keyboard, touch, two languages, scaling, an error. Each requirement: action ->
  result, a number where one is possible, an id.
- **1.4 Golden path.** Every screen: what the user sees, understands and does; what happens on an error; how to undo. Stop:
  the user confirms.
- **1.5 Mockup**, if anything visible changes.* Two or three variants. Stop: the user chooses.
- **1.6 Research.** What we save and what must not be sacrificed; the lower bound; where the resources go now; at least three
  candidates, one of them "do without it"; popular solutions in similar projects with links; prototypes under equal
  conditions, several runs, median and worst. "Within the limit" is no reason to stop.
- **1.7 Decisions.** Every technical decision without exception, from big to small: project structure, render pipeline,
  libraries, algorithms, best practices, details. One card each: options, what changes in the result, price and risk, basis
  (measured or forecast), recommendation. The user chooses. A topic the feature does not touch gets a line with the
  reason.*
- **1.8 Tasks.** Each: what changes, files, the requirement it closes, its test, what it depends on.
- **1.9 Plan.** One page: what will be, what will not, what may get worse, all assumptions, decisions, tasks, tests. Stop: the
  user approves. No code before that.

**Bug:*** 1.1; then a manual test that shows the bug; the cause with evidence; how it should be; a card if there is more than
one way to fix it; the plan and its approval. 1.4-1.6 only if the fix changes the look or the technique.

## Step 2. Code

- A branch `feat/<name>` or `fix/<name>` in its own copy of the project (worktree).
- Only agents write code, tests and test scripts included. Each works in ponytail ultra. Several at once only on different
  files.*
- The chat gives each agent its task, requirements and decisions, then checks the diff against them.*

## Step 3. New tests

- At least one test per requirement.* Logic: a code test that fails without the change. Screen, mouse, keyboard: a manual
  test.
- A manual test has an id, feature, origin, who runs it, preparation, steps, expected result.
- Manual tests are part of the project, not of the skill. Descriptions and scripts lie in the project's repository and are public
  with it; the skill holds none and only says when one is written and run.

## Step 4. Run

- All code tests, clippy and the release build; the manual tests of this feature only, on an isolated copy. The whole manual
  set only when the user asks.
- Mouse and keyboard are taken without a question, after one line of warning. A disturbed run is repeated.*
- "Passed" needs output or a screenshot from this chat. What only a person can check is listed as "not checked".*

## Step 5. Bug list

- Each bug: what was seen, steps, expected, evidence, status, and its own manual test, which shows the bug before the fix.
- A bug that could not be repeated stays in the list as such, not as fixed.*

## Step 6. Audit

- `ponytail-audit` on the feature's files and the code connected to them.* Findings join the bug list, duplicates are merged.
  A finding needs a concrete case. A manual test only where the user could see the problem, otherwise a code test.*

## Step 7. Fix

- Cause first, with evidence.* Then an agent in ponytail ultra repairs it.

## Step 8. Check again

- The tests of the repaired bugs and all tests of the feature run again; the audit only over the repairs.* What is left goes
  back to step 7, until the list is empty.
- Three failed attempts at one bug: Claude stops and shows what it found.* Only the user may leave a bug open.*

## Step 9. Documents

- CHANGELOG.md always. READMEs (both languages) and the site for a new feature.
- Benchmarks when the feature touches opening, memory, processor or size.* Better than the spread between runs: the published
  numbers are updated. Worse: a bug, unless the approved plan allows it.*
- `docs/architecture.md` when behaviour changes; an ADR for what is hard to reverse.*

## Step 10. Local commit

- Before it: tests, clippy, build, search for personal data. English message, noreply address.*

## Step 11. GitHub, only through `gh`

- Push the branch, open a pull request with the table "requirement -> test -> result".* Wait for the checks. Red: repair, never
  bypass. If `main` has moved on, update the branch and repeat the tests.*
- Merge as one commit with the noreply address, delete the branch and the copy, check `main` and the site.* The approved plan is
  the permission for all of this.*
- Never: a direct push to `main`, a forced push.*

## Step 12. Installation and release

- **12.1*** Claude offers to install the new version on the user's PC and lists what only a person can check. A bug found there
  starts at step 5 in a new `fix/` branch.
- **12.2** Claude proposes a release: version, changes, everything not checked. Second number: a new feature; third: fixes only;
  first: only on the user's word. "No": the changes wait under `Unreleased`.
- After approval: the version goes in through its own pull request, then the tag; GitHub builds the setup; Claude checks that
  the release and its checksum are right.*

## Where Claude stops and waits

1.2 retelling, 1.3 each question, 1.4 golden path, 1.5 mockup, 1.7 each card, 1.9 plan, 12.1 installation, 12.2 release. And:
leaving the plan, three failed attempts, what `AGENTS.md` forbids without a yes. Nowhere else.

## Locks (scripts, not promises)

| Claude tries to | Allowed only if |
|---|---|
| change product code | the user approved the plan |
| change product code from the chat itself | never: only the coding agent, which has ponytail ultra built in |
| commit | tests, clippy and build have passed on this very state |
| merge the pull request | every requirement has a test result, no bug is open, the changelog changed |
| push to `main`, force a push | never |
| install or push a release tag | the user approved exactly this |

- An approval is written by a script that sees the user's message, never by Claude. Exact phrases: "Утверждаю план",
  "Устанавливай", "Выпускай", or the button with the same text. "Ok, but ..." is not an approval.*
- Limit: a lock sees that a step was done, not that it was done well.
