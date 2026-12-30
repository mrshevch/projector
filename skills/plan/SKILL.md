---
name: plan
effort: xhigh
description: Gate 1 of projector:feature, the plan. Load it as soon as a feature or bug is started, and again whenever its plan has to change. Not on its own.
user-invocable: false
---

# Gate 1. The plan

`plan.md` holds only what the user agrees to; any change needs a new approval. Notes and tasks: own files beside it.

## Understand

- What was promised near this: guides, documents, manual tests, changelog, code and callers, open branches on the same files. What must not break goes under `Promised before`.
- Ask what would change the result and is answered nowhere: behaviour, errors, limits. One question at a time, the most decisive first, two to four options, what follows from
  each, your recommendation.
- A bug: `projector:fix` says how it is researched. Make it happen first and keep the evidence. Then the cause, with proof, not a likely one. The bug itself is `S1`. A fault that does not
  show is not repaired: ask for more. For a matter of taste the picture of today is the proof.

## Whose decision

The user decides what (1) the people who use the program see or feel, (2) is hard to undo: a data format, a public interface, security, a published name, (3) adds a dependency or a service, (4) makes something
worse, (5) goes against something they said. Each such choice is a row in `Your decisions`, `Chosen` letter for letter: the lock looks for it.

Everything else you decide and list under `Decided by Claude`, with the reason.

## Scenarios

Load `projector:test` first: it says which rules a change needs and what a script runs through for each.
The change touches the border of the program (somebody sends it data, rights, a secret, a call outward, an installation or update, money or what counts once): load `projector:security` too. Its rules become rows like the others, and the attack is a row of its own.

One row: what somebody does, what they then see, with a number where one is possible. "Fast" is no scenario; "its list is on the screen within 100 ms, worst of 20" is.

- **Rules first**, what holds whatever somebody does: `Do` names what the script runs through (every state, any input, any order, each call failing once), `See` what is true each time. An example finds the bug somebody thought of, a rule also the others.
  Only what the change touches. For a bug `S1` stays the bug itself, the rules follow it.
- **Then the main path**, from the first screen to the last: the texts word for word, how one knows what to do, what an error looks like, how to undo it. Bad example, the setup of TrueStart: a page
  flashed by, nobody knew what had changed.
- **Then the awkward ones.** Give goal, promises, rules and main path to a new `projector:checker`, first job. A small change: do it yourself.
- **Resources**, where the change can touch them: time to the first frame, memory, size. Beside the limit a row "not slower than now", old and new build measured in turns: under a limit every step gets a little slower and nothing turns red.
- **Exactness** of whatever is visible: fill and pointer reach every edge, what stays between two states moves 0 px, at each scaling. A tolerance needs a reason. (It happened in TrueStart: "edges differ by 1 pixel at
  most" was measured on the window. The fill inside it ended 3 px short, and no scenario asked.)

`From` is `user` only if the user said it. `Checker: yes` unless the change is small; then `no, <reason>`: nobody else runs it, no audit.

## Mockup

Something visible is new, redesigned or reworked: load `projector:mockup` now, before any prototype or code. `Look:` names the picture the user chose, or says `unchanged, <reason>`. Without a visible interface, a library or a service: `unchanged, nothing here is visible`;
the texts and output somebody reads are scenarios.

## Research and prototypes

Always search with `WebSearch`, for a bug too, before you ask or decide: documentation, similar projects, known faults. Read the pages. `Research` holds what bears on the plan.
"Do without it" is an option. Where resources matter: the lower bound, then where the time goes today.

For the hardest question build prototypes, measured under equal conditions: `step.js work proto/<name>` gives each a copy without an approval. Thrown away then.

## Show it

Show the whole plan in the chat, `May get worse` never empty, and offer the button "Утверждаю план". It is also the permission to commit, push and merge this feature, without GitHub to merge it here.
