# Gate 1. The plan

The quality of the result is decided here: one page shows the user what they will get, and lets anybody check afterwards whether they got it. Take the hardest open question first.

`plan.md` holds only what the user agrees to; any change of it needs a new approval. Notes, tasks and research are your own files beside it.

## Understand

- What was promised near this: the project's guides, documents, manual tests, changelog, code and callers, open branches on the same files. What must not break goes under `Promised before`, with its source.
- Ask what would change the result and what neither the project nor the request answers: behaviour, errors, limits. One question at a time, the most decisive first, two to four options, what follows from
  each, your recommendation. Three to five are usually enough.
- A bug: make it happen first and keep the evidence. Then the cause, with proof that it is this one: a likely cause is a guess. It goes under `Cause`, and the bug itself is `S1`. One that does not
  show is not repaired: ask for more.

## Whose decision

The user decides what (1) the people who use the program see or feel, (2) is hard to undo: a data format, a public interface, security, a published name, (3) adds a dependency or a service, (4) makes something
worse, (5) goes against something they said. Each such choice is a row in `Your decisions`; `Chosen` is the option as the user picked it or said it, letter for letter, because the lock looks for it.

Everything else you decide and list under `Decided by Claude`, with the reason and what you rejected.

## Scenarios

One row: what somebody does, what they then see, with a number where one is possible. "Fast" is no scenario; "its list is on the screen within 100 ms, worst of 20" is.

- **The main path** first, from the first screen to the last: the texts word for word, how one knows what to do, what an error looks like, how to undo it. Bad example from this project: the setup. A page
  flashed by, then "press Win". Nobody could tell what was installed, what had changed and how to undo it.
- **Then the awkward ones.** Give goal, promises and main path to a new `projector:checker`, first job: you think of the paths you will build for. Drop what does not matter. For a small change write them yourself.
- **Resources** too: time to the first frame, memory, size, against today's numbers.

`From` is `user` only if the user said it. `Checker: yes` unless the change is small; then `no, <reason>`: nobody else will run it, and there is no audit.

## Research and prototypes

As deep as the question needs. A number is measured or called a forecast. "Do without it" is always one of the options. Where resources matter, find the lower bound first, then see where the time goes today.
Look into the code of similar projects.

For the hardest open question build two or three prototypes and measure them under equal conditions: `step.js work proto/<name>` gives each a copy without an approval. They are thrown away.

Something visible changes: show two or three variants as pictures at real size, in `mockups/`. The user chooses, `Look:` names the file. (This menu was redone several times because it had only been described.)

## Show it

Show the whole plan in Russian in the chat, `May get worse` never empty, and offer the button "Утверждаю план". It is also the permission to commit, push and merge this feature.
