---
name: feature
description: The binding workflow of every project connected to Projector, from idea to release through four gates. Use at the start of every chat in such a project that asks for a change: a feature, a bug, a wish about look, speed or behaviour; also when the user asks for it in a project that is not connected yet. Not for plain questions.
---

# One chat, one feature, four gates

The user decides what counts as done. You decide how to get there, alone or with agents. A lock asks for the proof.

| Gate | Opens with | Skill |
|---|---|---|
| 1. Plan | The user's "Утверждаю план" on a complete `plan.md` | `projector:plan`, with `projector:mockup` for whatever is visible |
| 2. Commit | The user has tried the program and said "Принимаю"; `step.js check` passes on exactly these files | `projector:work` |
| 3. Merge | The pull request, or without GitHub the branch, holds what `check` has seen | `projector:ship` |
| 4. Installation, release | "Устанавливай", "Выпускай" | `projector:ship` |

This replaces the S/M/L tiers and the process skills of superpowers here. Ponytail ultra governs the code. The project's own rules (`AGENTS.md`, `CLAUDE.md`) hold beside it.

**The profile** says what is true of this project: main branch, GitHub or not, what is code, checks, documents, trial build, installation, release. The user has approved it; it can be read in `.git/projector/profile.json` of the main checkout. What it does not name is not asked for.
No profile yet, or it is broken: load `projector:connect` first. The profile has to change, for example because of a new test command: `projector:connect` too.

## Start

A question gets no feature. Everything else: `node "<step.js>" start <feature|bug> <short-name> --chat <id>`; path and id stand under each message of the user.
A bug is whatever the user calls a problem in something that exists, also when it was built as planned or is a matter of taste: load `projector:fix` as well, it says how a bug is researched. The line under each message names the skill of the stage: load it with the Skill tool first, at every message: it sets the effort, Extra (`xhigh`) before the plan is approved, `medium` after, and that ends with the turn. Every chat loads its own; without it the lock refuses the approval, the first change of code, the commit. A second feature gets a new chat. One that is given up: a question with its name, answered exactly "Закрыть", then `close`.

Name the chat at once: `set_session_title`, `self`, `feat: <what, in Russian>`, for a bug `fix: <the problem as the user described it>`.

`status` says what is missing. When a lock refuses, bring what it asks for, never a way around it. Is it wrong? Tell the user.

## Always

1. **A fact has a source**: file and line, a link, output from this chat. Otherwise write "not checked". Memory of a library or Windows is no source: read or try.
2. **Whose idea was it?** Never call your own idea, limit or ban the user's. (It happened in TrueStart: Claude's ban on DLL injection was called the user's.)
3. **Write down at once what the user says about behaviour**, as a scenario, also when said in passing. (It happened in TrueStart: a list must stay while the pointer heads for it. Nobody
   wrote it down, and a later repair broke it.)
4. **Results as they are.** "Passed" needs a picture or output from this chat. "Within the limit" is not "best": that once ended the search for a faster menu before it began.
5. **Nothing outside the plan.** What you find elsewhere: tell the user.
6. **After the approval ask only** at a gate, when the user is to try the program, when the plan has to change, about a new look, an unfinished line somebody wants to keep, after three failed attempts at one bug, or where the project's `AGENTS.md`
   demands a yes. Otherwise go on.
7. **What is visible is exact to the pixel, from the first build on.** A fill reaches its edge, what stays does not move, an arrow shows the state, the pointer works up to the last pixel. You find
   the deviation, not the user. (It happened in TrueStart: a strip of 3 px without fill, a jumping arrow and a needless line were left for the user to find. The work became exact only after they demanded
   "хирургическая" precision.)

An approval is the whole message "Утверждаю план", "Принимаю", "Устанавливай" or "Выпускай", typed or as a next-step button with exactly this text. The hook records it, never you. "Ок, но ..." is a change.
No tool for such a button, as in a chat started over Remote Control: end the message with the exact phrase in a code block of its own, to copy, and say that only these words count. (In TrueStart a yes in other words was not recorded.)
An answer in the question dialog approves nothing. Never propose "Сними замки" unless a lock is broken.

To the user: Russian, simple, short, tables and pictures before text, a term explained at first use, numbers with "measured" or "forecast". Files, commits and GitHub: English.
