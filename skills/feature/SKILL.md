---
name: feature
description: The binding workflow of TrueStart, from idea to release through four gates. Use at the start of every chat in this project that asks for a change: a feature, a bug, a wish about look, speed or behaviour. Not for plain questions.
---

# One chat, one feature, four gates

The user decides what counts as done. You decide how to get there. A lock asks for the proof.

| Gate | Opens with | Chapter |
|---|---|---|
| 1. Plan | The user's "Утверждаю план" on a complete `plan.md` | [1-plan.md](1-plan.md) |
| 2. Commit | `step.js check` passes on exactly these files | [2-work.md](2-work.md) |
| 3. Merge | The pull request holds what `check` has seen | [3-ship.md](3-ship.md) |
| 4. Installation, release | "Устанавливай", "Выпускай" | [3-ship.md](3-ship.md) |

Between the gates there is no order of steps. Work the way that gives the best result, alone or with agents.

This replaces the S/M/L tiers and the process skills of superpowers in this project. Ponytail governs the code, at level ultra.

## Start

A question gets an answer and no feature. Everything else: `node "<step.js>" start <feature|bug> <short-name> --chat <id>`; path and id stand under each message of the user.
A bug is something promised or obviously meant that does not happen. That line also names the chapter to read: read it whole, again after a compaction. A second feature gets a new chat. One that is given up: a question with its name, answered exactly "Закрыть", then `close`.

`status` says what is missing. When a lock refuses, bring what it asks for, never a way around it. If you think it is wrong, tell the user.

## Always

1. **A fact has a source**: file and line, a link, output from this chat. Otherwise write "not checked". Memory of how a library or Windows behaves is no source: read or try.
2. **Whose idea was it?** Never call your own idea, limit or ban the user's. (It happened here: Claude's ban on DLL injection was called the user's.)
3. **Write down at once what the user says about behaviour**, as a scenario, also when said in passing. (It happened here: the user said that a list must stay while the pointer heads
   for it. Nobody wrote it down, and a later repair broke it with a pause of 400 ms.)
4. **Results as they are.** "Passed" needs a picture or output from this chat. "Within the limit" is not "best": that sentence once ended the search for a faster menu before it had begun.
5. **Nothing outside the plan.** What you find elsewhere you list for the user.
6. **After the approval ask only** at a gate, when the plan has to change, about an unfinished line somebody wants to keep, after three failed attempts at one bug, or where the project's `AGENTS.md`
   demands a yes. Otherwise go on.

An approval is the whole message "Утверждаю план", "Устанавливай" or "Выпускай", typed or as a button of the next-step box with exactly this text. The hook records it, never you. "Ок, но ..." is a change.
An answer in the question dialog approves nothing. Never propose "Сними замки" unless a lock is broken.

To the user: Russian, simple, short, tables and pictures before long text, a term explained when it first appears, numbers with "measured" or "forecast". Files, commits and GitHub: English.
