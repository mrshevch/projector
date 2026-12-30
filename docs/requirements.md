# Workflow requirements

Status: discussed and approved 2026-12-22; `workflow.md` is the result.
The same day the user approved four gates in place of the strict order of steps ("Утверждаю дизайн", `design-four-gates.md`). What that changed stands under each item as
**Now**; the rest of the item is what was said before.
**[user]** = the user said it. **[assumption]** = Claude proposed it and the user did not object; open to change.

## Goal

A new chat takes one feature from the idea to the release in the same strict order every time: no misunderstanding, no
invented facts, no skipped step. **[user]**
**Now:** the same order of four gates every time; inside a gate the model chooses. It must not be held back, and the user keeps control. **[user]**

## General

- G1. A new chat = a new feature. **[user]** A second feature in the same chat gets a new chat. **[assumption]**
- G2. The first message decides the kind of work: feature (all steps), bug (all steps, no search for rivals), question (just
  an answer). **[assumption]**
- G3. Claude must follow the workflow strictly. Plain instructions may not be enough: it has to work like a skill. **[user]** Chosen form: a skill with locks
  (hooks that refuse an action out of order), built only after the user has seen the whole workflow. **[user]** **Now:** the locks hold the four gates, not the way between them.
- G4. Every new bug = a new described manual test. **[user]** **Now:** or a code test: the bug has a name in `Kept as`, and `check` looks for it in `src`, `tests` and `docs/manual-checks.md`. Approved with `design-four-gates.md`.
  **Now:** a test that a script runs; as text alone only with the reason why nobody but a person can check it (C20). **[assumption]**
- G5. All work with GitHub goes through GitHub CLI (`gh`). **[user]**
- G6. A feature lives in its own branch and reaches `main` through a pull request. **[user]**
- G7. Everything the user says about behaviour goes into the requirements at once. **[assumption]**
- G8. Research is a step of the workflow, done in the feature's chat. No research on today's TrueStart is wanted now.
  **[user]**
- G9. The plugin serves every project, not only TrueStart: any language, new or empty, with GitHub or without; git is required. **[user]** Said 2026-12-22 and 2026-12-25. How: `design-any-project.md`, D32 to D37 in `decisions.md`.
- G10. A folder that is created in the project gets an `AGENTS.md` and a `CLAUDE.md` that points to it. When the work is done and before the
  commit, these files are brought in line with what the folder holds and what was done there. **[user]** Said 2026-12-22. The name is
  `AGENTS.md` everywhere, also where a project says `AGENT.md` today. **[user]** Every folder has both files, not only new ones; the guides are in English like everything else, only the chat is in Russian. **[user]** Said 2026-12-26,
  after Referance. When an old folder gets them (at connecting, or when it is touched): D38 in `decisions.md`. **[assumption]**
- G11. Apple's guidelines for graphics and design are part of the plugin, after the example of https://github.com/dickwu/apple-design-skill, as a skill of
  their own. **[user]** Said 2026-12-22. In the panel Windows wins where the two disagree, speed goes before decoration, no lock checks design. **[assumption]**
  They are part of `feature`: applied at the mockup stage to whatever visible is new, redesigned or reworked, before the main work. **[user]** Said 2026-12-23 (D26 in `decisions.md`).
- G12. A release has a skill of its own: it runs the audit of ponytail and all tests, makes the changes, checks again and raises the version. Work with the repository and the documents is
  taken from `feature`. **[user]** Said 2026-12-22. Must fix and Should fix are repaired, Nice to have is only listed; the second round is one round. **[assumption]**
- G13. A fix has a skill of its own, and its chat is named `fix: <the user's description of the problem>`. A bug lies not only in the code but also in what one sees; the latter only the user may recognise, because it depends on
  taste, sometimes days later. What they mark as a problem is studied more deeply by the rules of UI, UX and design, documentation and statistics. Research gets more time, attention and quality than development: understand why
  it is so, describe it, propose solutions. Ordinary bugs go the same way: find it, understand why it happened, look for the best solution. The questions go to the present solution, not to the user. Such a session may take up to
  5 hours. **[user]** Said 2026-12-25. That it runs as a bug through the four gates, the file `research.md`, the list of questions, and that no lock checks it: D31 in `decisions.md`. **[assumption]**

- G14. A project is connected once. Claude prepares the profile, tries it and shows it as a table; without "Утверждаю профиль" it neither holds nor changes. Not connected and broken are two different things: the first lets all work through, the second refuses. **[user]** Said 2026-12-25.
- G15. TrueStart works as before, its values are the first profile, and the change never leaves it without locks unnoticed. **[user]** Said 2026-12-25.
- G16. When Projector leads a feature, a bug or a release, fewer bugs reach the user and no slowdown goes unnoticed, in any project: a site, a server, a library, a command line, a program for desktop or phone, a game. No bugs and high performance count both. For this
  the frozen `workflow.md` may change. **[user]** Said 2026-12-29. How: C18 to C25, for security C27 to C39.

## Step 1. Brainstorm: the most important step, the quality of the code comes from it [user]

- B1. What was promised before: collect the requirements and tests around the feature; they must not break. **[assumption]**
- B2. Retell the goal and "was -> will be" as the user sees it; go on only after the user confirms. **[assumption]**
- B3. Functional and non-functional requirements. **[user]** Each names an action and its result, with a number where one
  is possible, and is marked as the user's decision or Claude's assumption. **[assumption]**
- B4. Questions one at a time, the most decisive first, until no important unknown is left. Claude goes through the
  neighbouring cases itself: again, past it, cancel, empty, very many, keyboard, touch. **[assumption]**
- B5. Golden path: every screen the user meets, what they see, understand and do, and what happens on an error. The setup
  is the bad example: it finishes so fast that nobody understands what happened. **[user]** **Now:** these are the first rows of the table of scenarios, after the rules (C19). **[assumption]**
- B6. Whatever is visible is shown as a mockup first, before any prototype. **[user]** Said 2026-12-23, after a feature skipped the stage; until then an [assumption]. Every changed place with its states, two or three clearly different
  variants, a question of its own, the same for visible changes after the approval: proposed by Claude, agreed by the user. **Now:** the lock compares the file in `Look:` with the answers (D25 in `decisions.md`).
- B7. Research before any technical choice. The tools must give the least use of resources and the best speed, and this
  must be proven. **[user]** Lower bound, where the resources go now, at least three candidates (one of them "do without
  it"), prototypes under equal conditions. "Within the limit" is no reason to stop looking. **[assumption]** **Now:** a search on the web is obligatory for every plan, a bug's too **[user]** (2026-12-22), and the lock looks for it; the rest is held by the skill, the number of candidates is free.
- B8. The user is offered a choice for: project structure, render pipeline, libraries, algorithms, best practices, popular
  solutions in similar projects. **[user]** Each choice is a card: options, what changes in the result, price and risk,
  basis (measured, or a forecast), recommendation. **[assumption]** **Now:** see B9, no topic is compulsory.
- B9. Every technical decision goes to the user, without exception. **[user]** The big ones first, because they cancel many
  small ones. **[assumption]** **Now:** to the user go decisions that can be seen or felt, are hard to undo, add a dependency, make something worse or go against their word. All others
  stand in the plan as "Decided by Claude", and the user approves them with it.
- B10. The work is split into tasks and the user approves the plan. **[user]** The plan says what will be, what will not,
  what may get worse, all assumptions, the tasks and their tests. No code before the approval. **[assumption]** **Now:** the plan holds no tasks, they are the model's own notes. Prototypes may
  be written before the approval, in copies of their own.

## Steps 2-8. Code, tests, bugs

- C1. Only agents write code, one or several, always with ponytail ultra. **[user]** Several at once only on different
  files. **[assumption]** **Now:** the chat may write code too. Ponytail ultra holds for everybody.
- C2. New manual tests and new code tests (regression and so on). **[user]** At least one test per requirement.
  **[assumption]** **Now:** every bug and at least one scenario of each change stays as a test, manual or code, a bug as one that a script runs (C20); the model chooses which others.
- C3. Manual tests run for this feature only; the whole set only when the user asks. **[user]** **Now:** that holds for what is done by hand, with real input or by eye. The kept scripts run whole in every `check` (C18). **[user]** Said 2026-12-29.
- C4. A test that needs mouse or keyboard takes them without asking. **[user]** One line of warning before; a run the user
  disturbed is repeated. **[assumption]**
- C5. "Passed" needs the output or a screenshot from this chat; otherwise "not checked" and why. **[assumption]**
- C6. Bugs are collected in a list, each with its own manual test. **[user]** The test shows the bug before the fix.
  **[assumption]** **Now:** a bug is a scenario that fails, a row in the same table, and its test one that a script runs (C20).
- C7. `ponytail-audit` runs, its findings join the bug list. **[user]** Scope: the feature's files and the code connected
  to them; the rest is only shown. **[assumption]** **Now:** the checker runs it. Not when the approved plan says `Checker: no`.
- C8. Fixes, again only with ponytail ultra; then the bugs are checked by hand again, and what is left is fixed again.
  **[user]** Until the list is empty; after three failed attempts at one bug Claude stops and asks. **[assumption]**
- C14. The skill `feature` is split into subskills that it always runs, so that the pipeline is never cut to fit a number of characters. **[user]** Said 2026-12-23, four of them chosen (D28 in `decisions.md`). That a lock asks for them: proposed by Claude, agreed by
  the user.
- C13. In the second round, after the fixes, only the failed tests run again: the whole takes too long. **[user]** Said 2026-12-23. `check` stays whole, it takes seconds (D27 in `decisions.md`). **[assumption]**
  **Now:** the scripts run whole after every repair, those for what is visible too. **[user]** Said 2026-12-29. By hand and by eye still only what is new or failed.
- C15. What is visible is drawn with surgical precision, from the first minutes and not only after the user complains. **[user]** Said 2026-12-23, in the chat of `power-menu` and after it. How: exactness as scenarios, states drawn before and after,
  pixels measured before anything is shown (D29 in `decisions.md`). **[assumption]**
- C16. Before the documents are updated the new version is installed, the user checks it by hand and leaves comments to repair or confirms that the work goes on. **[user]** Said 2026-12-23. The phrase "Принимаю", and that `check` asks for it: D30 in
  `decisions.md`. **[assumption]** **Now:** a demo in place of the installation (C26).
- C17. `ponytail` is named as a dependency and comes by itself when this plugin is installed. **[user]** Said 2026-12-24 (D40 in `decisions.md`). **Now:** Projector checks for it at the start of a chat and names the command. **[user]** Said 2026-12-29 (D41).
- C18. Every `check` runs all kept scripts for what is visible, not only those that failed. **[user]** Said 2026-12-29 (D42 in `decisions.md`). Those that need no mouse, keyboard, foreign window or network; the others belong to the checker. **[assumption]**

C19 to C25 were proposed by Claude and accepted by the user on 2026-12-29 with the text they stood in. The numbers of the decisions are those of `decisions.md`.

- C19. A skill of its own, `projector:test`, says how tests are described, by rules before examples, and how many are enough: one place instead of repeats in five files (D42). **[assumption]**
- C20. A bug kept only as text in a `.md` or `.txt` does not pass the lock, unless `Kept as` says why it can only be checked by hand (D43). **[assumption]**
- C21. A new picture is compared with the build of the main branch, taken beside it under the same conditions. No reference pictures in the repository: they may hold personal data (D44). **[assumption]**
- C22. A library that makes inputs is a dependency. The question comes once in a project, when it is first needed (D45). The same for a tool that puts faults into code. **[assumption]**
- C23. Speed and memory are measured where the plan touches them and before each release, not in `check`: it would become long and raise false alarms (D46). **[assumption]**
- C24. The tests themselves are tried with faults put in on purpose, before a release, on the files that changed. Information for the plan, no lock (D47). **[assumption]**
- C25. In projects already connected the new holds for new features and bugs. Old manual checks are turned into scripts when a change touches them (D48). **[assumption]**

- C26. In place of the installation and the check by hand Claude shows a demo, everywhere; after it the user decides whether they accept. **[user]** Said 2026-12-29: while an application is not written as a whole, it is hard for them to test. What a demo is,
  that "Принимаю" stays the phrase, and that an installation the user asks for still needs "Устанавливай": D49 in `decisions.md`. **[assumption]**

- C27. One more kind of tests, worked on like those before: penetration testing, by hand and from the side of the code. **[user]** Said 2026-12-30: "Добавляем ещё один вид тестирования и также работаем над ним, как над предыдущими - penetration testing. Оно может быть мануальным и со стороны кода."
  And for every project, not only TrueStart **[user]**, said 2026-12-29: "Учти что плагин используется для написания любых проектов, а не только TrueStart."

C28 to C37 were proposed by Claude and accepted by the user on 2026-12-30 with the text they stood in, C38 and C39 the same day with the plan. The numbers of the decisions are those of `decisions.md`.

- C28. A skill of its own, `projector:security`, loaded only when a change touches the border of the program (D50). **[assumption]**
- C29. The user can call it: the code stays as it is, they get a list of holes, each is repaired in a chat of its own (D51). **[assumption]**
- C30. The map of the border lies in the project beside the tests, in a file a script reads. No new field in the profile (D52). **[assumption]**
- C31. An agent of its own, `projector:attacker`: one for a feature at the border, three independent ones before a release of a program that takes something from outside (D53). **[assumption]**
- C32. An open hole is described only in `specs/features/` and in the chat. In a published version merge and release follow at once (D54). **[assumption]**
- C33. A lock looks for keys and passwords in every commit of a branch, with any `remote`, and prints file, line and kind, never the key (D55). **[assumption]**
- C34. Dependencies, a scanner of the code and keys in the whole history are looked at before a release, dependencies also when they change. The question about a tool comes once in a project (D56). **[assumption]**
- C35. Only the project's own program is attacked, on a copy of one's own (D57). **[assumption]**
- C36. In connected projects the first feature at the border begins the map; whole it is due before the next release (D58). **[assumption]**
- C37. In the frozen `workflow.md` only the lines change which C31 to C34 touch (D59). **[assumption]**
- C38. The repair of a hole in a published version is a small release of its own (D60). **[assumption]**
- C39. A key the user pastes into the chat is replaced in the records too, so there their words are not kept letter for letter (D61). **[assumption]**

- C12. Manual tests are divided into files, so that an agent does not read one big one. **[user]** (2026-12-22)
- C9. Descriptions and scripts of manual tests are public in the repository; plans stay in `specs/`. **[user]** They are part of the
  project and lie in the project, not in the skill. **[user]**
- C10. No TODO and no stub gets through: the most important thing to take over from `obra/superpowers`. **[user]** Said 2026-12-22, how is
  not decided yet.
- C11. A new `shortcut:` stays in the code only with the user's consent. **[user]** Said 2026-12-22.

## Steps 9-12. Documents, GitHub, release

- D1. CHANGELOG.md, and other documents when needed: new features and better benchmark results in the READMEs. **[user]**
  Also the site; a worse result is a bug. **[assumption]**
- D2. Commit locally, then update the remote. **[user]** The approved plan is the permission to push and to merge after
  green checks. The merge uses the noreply address. **[assumption]**
- D3. A release is proposed and needs the user's approval. First number: only when the user says so; second: a new
  feature; third: fixes. **[user]**
- D4. Before the release question the new version is offered for installation on the user's PC. **[assumption]** **Now:** no installation is offered (C26).
