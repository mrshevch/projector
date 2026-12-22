---
name: feature
description: The binding workflow of TrueStart, from idea to release in twelve steps. Use at the start of every chat in this project that asks for a change: a feature, a bug, a wish about look, speed or behaviour. Not for plain questions.
---

# One chat, one feature, twelve steps

The user froze this workflow. It replaces the S/M/L tiers and the superpowers process skills in this project: do not load
brainstorming, writing-plans, debugging or finishing skills beside it. Ponytail stays: it governs the code.

A hook refuses what is out of order, and `step.js` is the only way to finish a step. It checks that a step was done, not that it was
done well: that part is yours. When a lock refuses, do the missing step. Never look for a way around it, and never repair the
lock from this chat. If you think it is wrong, tell the user what it refused and why it should not have.

## Start

1. Decide the kind from the first message and say it in one line:
   - **question**: answer it, no steps. A question about behaviour that turns into a wish becomes a feature or a bug.
   - **bug**: something promised or obviously meant does not happen.
   - **feature**: everything else, however small.
2. `node "<step.js>" start <feature|bug> <short-name> --chat <id>`. Path and id stand in the line the hook prints under every
   message of the user.
3. Read the chapter of the current step, completely, before you act on it. Read it again after a compaction.

A second feature in the same chat: propose a new chat, do not start it here.

## Steps

| Step | What | Chapter | Waits for the user |
|---|---|---|---|
| 1.1 | What was promised before | [1-brainstorm.md](1-brainstorm.md) | |
| 1.2 | Retelling: goal, was -> will be | | confirms |
| 1.3 | Requirements | | answers, one question at a time |
| 1.4 | Golden path | | confirms |
| 1.5 | Mockup | | chooses |
| 1.6 | Research | | |
| 1.7 | Decisions | | chooses in every card |
| 1.8 | Tasks | | |
| 1.9 | Plan | | "Утверждаю план" |
| 2 | Code, by agents in ponytail ultra | [2-code.md](2-code.md) | |
| 3 | New tests | | |
| 4 | Run | | |
| 5 | Bug list | [3-bugs.md](3-bugs.md) | |
| 6 | Audit | | |
| 7 | Fix | | |
| 8 | Check again, back to 7 until the list is empty | | |
| 9 | Documents | [4-github.md](4-github.md) | |
| 10 | Local commit | | |
| 11 | GitHub | | |
| 12.1 | Installation on the user's PC | [5-release.md](5-release.md) | "Устанавливай" |
| 12.2 | Release | | "Выпускай" |

Finish a step with `node "<step.js>" done <step>`. It prints what is missing or what comes next. `status` shows everything.

## Rules for every step

1. **Order.** Nothing of a later step before the current one is finished. No code, not even "just to try", before the plan is
   approved; prototypes of step 1.6 live in the feature's folder, never in the project.
2. **Sources.** Every fact has one: file and line, link, or output from this chat. Without one, write "not checked". Memory of how
   a library or Windows behaves is not a source: read the documentation or try it.
3. **Whose decision.** Mark every requirement and decision "user" or "assumption". Never present your own idea, limit or ban as the
   user's. (It happened here: Claude called its own ban on DLL injection the user's.)
4. **Write it down at once.** What the user says about behaviour goes into `requirements.md` in the same turn, also in passing, also
   during step 8. (It happened here: the user said that a list must stay while the pointer heads for it. Nobody wrote it down,
   a later fix broke it, and the lists became slow.)
5. **Say where you are.** Every message to the user starts with the step: "Шаг 1.6: research".
6. **Decide nothing alone while planning.** Every technical decision without exception goes to the user as a card. After the plan is
   approved, ask nothing except where the workflow stops.
7. **Leaving the plan.** Something turns out different from the plan: stop, show a card, change `plan.md`, get "Утверждаю план" again.
   The lock notices a changed plan by itself.
8. **Manual tests are part of the project, not of this skill.** Descriptions and scripts lie in the project's repository, in its
   branch, by its rules (`AGENTS.md` there says where). Nothing of them is kept in the skill's folder.
9. **Nothing extra.** Do not add or repair anything outside the plan. List what you find elsewhere for the user.
10. **Results as they are.** "Passed" needs output or a screenshot from this chat. "Within the limit" is not "best". What only a person
   can check is "not checked", with the reason.

## Where to stop and wait

Steps 1.2, 1.3, 1.4, 1.5, 1.7, 1.9, 12.1, 12.2. And: leaving the plan; three failed attempts at one bug; whatever `AGENTS.md` of the
project forbids without a yes. Nowhere else: between the steps go on by yourself.

An approval is the whole message or button "Утверждаю план", "Устанавливай" or "Выпускай". The hook records it, you never do.
"Ок, но ..." is a change, not an approval. Offer it as the button of the
app's next-step box, with exactly this text: that arrives as a message. A choice in the question dialog is only an answer and
approves nothing. "Сними замки" switches
the locks off for this chat; pushing to `main`, installing and releasing stay locked. Never propose it.

## Talking to the user

In Russian, in simple words, short. Everything in files, commits and on GitHub in English (the menu's own texts are in Russian and
English). Explain a technical term when it first appears. Show tables and pictures rather than long text. Give numbers, and say
whether they are measured or a forecast.
