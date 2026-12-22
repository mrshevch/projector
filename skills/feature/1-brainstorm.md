# Step 1. Brainstorm

The most important step: the quality of the code is decided here. Hurry, simple parts first and silent choices are the known ways
to fail it. Take the hardest open question first.

The files lie in `specs/features/<date>-<name>/`, made from templates. Replace every `{{...}}`.

## 1.1 Promised before -> `requirements.md`

Look for everything the feature could break: `docs/architecture.md`, `docs/adr/`, the project's manual tests,
`CHANGELOG.md`, `specs/start-menu/requirements.md` (items tagged **[user]**), earlier folders in `specs/features/`, the tests and the
code around it with its callers. Open branches and pull requests that touch the same files: name them.

Write each promise with its source. A promise you cannot find a source for is "not checked", ask the user about it.

## 1.2 Retelling -> `## Goal`

Tell the user in your own words what they want and why, as "was -> will be", through the eyes of someone who uses the menu. Not how
it is built. Name what surprised you and what collides with 1.1. Wait for the user to confirm; correct and ask again if they do not.

## 1.3 Requirements -> table

One question at a time, in the question dialog, the one that would change the result most first. Each with two to four options, what
follows from each, and your recommendation. Do not ask what the project already answers.

Functional: action -> result. Quality: opening time, processor, memory, size on disk, look, languages, accessibility, safety, how it is
undone. A number wherever one is possible: "fast" is not a requirement, "under 100 ms, worst of 20" is.

Go through the neighbouring cases by yourself, for every action, and write down what happens. Ask only where the answer is not
obvious; the rest are assumptions the user sees in the plan:

- again, twice quickly, while the first is still running; past it, and back; cancelled halfway
- nothing there, one, very many; a very long name; something deleted in the meantime
- mouse, keyboard only, touch, screen reader
- Russian and English; 100% to 200% scaling; two monitors; a taskbar at another edge
- another window in front, administrator windows, a second user signed in, after sleep and restart
- the network, the disk or Windows answers slowly or with an error
- someone else's PC: other programs, other settings, no administrator rights

Go on until no unknown is left that would change what gets built. Then show the whole table and let the user confirm it.

## 1.4 Golden path -> `golden-path.md`

Every screen or state the user meets, in order. For each: what they see (the texts word for word), what they do and how they know
that they can, what goes wrong and what they see then, how they get back. Someone who has never heard of the program must
understand what is happening, what changes on their PC and that it is finished.

Bad example, from this project: the setup. A page flashes by, then "press Win". The user cannot tell what was installed, what
changed and how to undo it. Good: what it is and what it changes, how to undo it -> the list of steps with ticks, which stays until
"Next" -> a button that opens the program, and a hint.

Show it as a table. Wait for the confirmation.

## 1.5 Mockup -> `mockups/`

If anything visible changes, two or three variants that really differ, as pictures or HTML at the real size, with real texts and icons,
dark, both languages when a text could be cut off. Words are not enough: the look of the menu was redone several times because it
had only been described. The user chooses. Nothing visible: `skip 1.5 <reason>`.

## 1.6 Research -> `research.md`

The aim is the least use of resources and the best speed that can be had, shown and not claimed. "It is within the limit" is no reason to
stop: that sentence once ended the search for a better way to draw this menu before it had begun.

1. What is saved, and what must not suffer for it.
2. The lower bound: what is the least possible at all? (An empty window takes about 1 MB. What does the rest go to?)
3. Where the time and memory go now: measure, do not guess. Tests that need mouse or keyboard take them.
4. Similar projects: how do the popular ones do it? Read their code or documentation, link it.
5. At least three candidates. `C0` is always "do without it". Read the current documentation of each library, API and algorithm.
6. Prototypes of the best ones under equal conditions: same PC, same data, several runs, median and worst, cold and warm. They are
   thrown away; an agent in ponytail ultra writes them in `specs/features/<...>/prototypes/`, their build output goes to the
   session's scratch folder (`CARGO_TARGET_DIR`), because everything in `specs/` lands in the private history. Cannot be tried? "forecast", with the
   reason.

Several questions that do not depend on each other: several agents at once. Check what they bring before you use it.

For a bug, step 1.6 is the cause: the line or condition, and a proof that it is this one. A cause that is only likely is not enough.

## 1.7 Decisions -> `decisions.md`

Every technical decision, without exception, from big to small: structure of the code, render pipeline, libraries, algorithms, best
practices, then the details (formats, names the user sees, limits, what happens on an error).

One card each: two to four real options, what changes in the result, price and risk, measured or forecast, your recommendation with
the reason. Ask them in the question dialog, at most four at a time, with the same option names as in the card: `step.js` compares
`Chosen` with what the user answered. "You choose" is an answer only for the card it was given to.

A topic the feature does not touch keeps its heading and says `Not touched: <reason>`.

A new choice shows up later: a new card, in whatever step you are.

## 1.8 Tasks -> `plan.md`

Cut the work into tasks that can be judged one by one. Each: the change, its files, the requirements it closes, its tests, what must
be finished first. Every requirement is closed by a task and has a test. Tasks without a common file can run at the same time.

## 1.9 Plan -> `plan.md`

One page: what will be, what will not, what may get worse, all assumptions, tasks and tests. "May get worse" is never empty: think
about memory, start-up, size, habits, other people's PCs. List every assumption by its id.

Show the plan in the chat, in Russian, whole, and end with the button "Утверждаю план". A change by the user: write it down, show what
changed, ask again. The approved plan is also the permission to commit, push and merge this feature (steps 10 and 11).

## A bug

Step 1.1 as above. 1.2: describe the bug, write its manual test and run it: it must show the bug before anything is repaired. There is
no copy yet, so the test stands under `## Bug` with the project's next free id; step 3 puts it into the project. A bug
that does not show is not "fixed": ask for more detail. 1.3: how it should be. 1.4 and 1.5 only if the fix changes a screen,
otherwise `skip`. 1.6: the cause with proof. 1.7: a card if there is more than one way. 1.8 and 1.9 as above.
