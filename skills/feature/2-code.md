# Steps 2 to 4. Code, tests, run

## 2. Code

1. `node "<step.js>" work` makes the feature's own branch and copy in `.claude/worktrees/<name>`. Everything from here on happens
   there. The first build in a new copy takes longer.
2. Only the agent `projector:coder` writes code: the program, code tests, test scripts, build files. Not you, not even one line, and
   no other agent. The lock refuses, and `check` finds changes that went past it. Texts (`docs/`, `README*`, `CHANGELOG.md`,
   `AGENTS.md`, the site) are yours.
3. Give each agent, in the task itself (it knows nothing of this chat): the folder of the copy, the task from `plan.md`, the
   requirements it closes word for word, the decisions that concern it, the promises of 1.1 it could break, its files, its tests.
   Never "see above".
4. Several agents at once only when their tasks share no file.
5. After each agent read the diff yourself: does it do what the requirement says, nothing more; are the decisions followed; is
   anything promised in 1.1 broken? What is wrong goes back to the agent, not into your own hands. An agent's "done" is a report,
   not a proof.

`done 2` when all tasks of the plan are in the copy.

## 3. New tests -> `results.md`

At least one test per requirement.

- Logic: a code test that fails without the change. Let the agent show both: failing before, passing after.
- Screen, mouse, keyboard, time: a manual test. "Manual" means on the real screen, not "by the user": you run it with a script.
  It is part of the project, not of this skill: description and script go into the copy, where the project's own guides say
  (`AGENTS.md`, `docs/AGENTS.md`, `tests/` if it exists). They also say how it is run. Ids are permanent and never used twice.

A manual test says: id, feature, what must be prepared, exact steps, the expected result with a number or a picture, who runs it.

| Bad | Good |
|---|---|
| Check that lists open quickly | Rest on "All apps" until its list is open, move to "Documents": its list is on the screen within 100 ms, worst of 20 |

Write one row per test into `results.md`, still without a result.

## 4. Run

1. `node "<step.js>" check`: code tests, clippy, release build, changes past the agent, personal data. A minute or two: run it in the
   background and go on with something else.
2. The manual tests of this feature only, the way the project's guides say, on an isolated copy of the program. The whole set only
   when the user asks for it.
3. Mouse and keyboard are taken without a question. One line before it: what will move and for how long. Run it again if the user
   touched the mouse meanwhile. Never start or stop the installed `truestart.exe`.
4. The installed copy ignores scripted input: what needs a real Win key or a click on Start is "not checked" until step 12.1.
5. Fill in `Result` and `Evidence`: the output or screenshot as a file in the feature's folder (`evidence/`). Look at each screenshot
   yourself. A test that failed stays "fail" here; step 5 takes it up.
6. Numbers: several runs, median and worst, compared with the number in the requirement and with the time before the change.
