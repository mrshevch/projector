# Gate 1. The plan

`plan.md` holds only what the user agrees to; any change needs a new approval. Notes and tasks: own files beside it.

## Understand

- What was promised near this: guides, documents, manual tests, changelog, code and callers, open branches on the same files. What must not break goes under `Promised before`.
- Ask what would change the result and is answered nowhere: behaviour, errors, limits. One question at a time, the most decisive first, two to four options, what follows from
  each, your recommendation.
- A bug: make it happen first and keep the evidence. Then the cause, with proof. The bug itself is `S1`. One that does not
  show is not repaired: ask for more.

## Whose decision

The user decides what (1) the people who use the program see or feel, (2) is hard to undo: a data format, a public interface, security, a published name, (3) adds a dependency or a service, (4) makes something
worse, (5) goes against something they said. Each such choice is a row in `Your decisions`, `Chosen` letter for letter: the lock looks for it.

Everything else you decide and list under `Decided by Claude`, with the reason.

## Scenarios

One row: what somebody does, what they then see, with a number where one is possible. "Fast" is no scenario; "its list is on the screen within 100 ms, worst of 20" is.

- **The main path** first, from the first screen to the last: the texts word for word, how one knows what to do, what an error looks like, how to undo it. Bad example, the setup: a page
  flashed by, nobody knew what had changed.
- **Then the awkward ones.** Give goal, promises and main path to a new `projector:checker`, first job. A small change: do it yourself.
- **Resources** too: time to the first frame, memory, size, against today's numbers.

`From` is `user` only if the user said it. `Checker: yes` unless the change is small; then `no, <reason>`: nobody else runs it, no audit.

## Mockup

For whatever visible is new, redesigned or reworked, before any prototype or code. A prototype shows that it can be done, a mockup asks whether the user wants it. (It happened here: photos of a prototype, two variants
8 px apart. Nobody asked about the highlight, the same in both; the user rejected it once it was built.)

- Load `projector:apple-design` before the first picture, draw by its rules, check each picture.
- Draw every place that changes: at rest, highlighted, unavailable, beside today's look, at real size, in `mockups/`. A prototype only where a drawing would lie, such as real blur.
- Two or three variants that differ at first glance. Say what is the same in all and could still change.
- Show the pictures, then ask one question about the look alone, with the file names in it. "None, redo" is an answer: draw and ask again.

`Look:` names the chosen file. The lock looks: unchanged since the answer, rules loaded before the question.

## Research and prototypes

Always search with `WebSearch`, for a bug too, before you ask or decide. Read the pages. `Research` holds what bears on the plan.
"Do without it" is an option. Where resources matter: the lower bound, then where the time goes today.

For the hardest question build prototypes, measured under equal conditions: `step.js work proto/<name>` gives each a copy without an approval. Thrown away then.

## Show it

Show the whole plan in the chat, `May get worse` never empty, and offer the button "Утверждаю план". It is also the permission to commit, push and merge this feature.
