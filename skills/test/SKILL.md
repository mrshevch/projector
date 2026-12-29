---
name: test
description: How tests are described and how many are enough in a project connected to Projector, by rules a script checks in every state and for any input instead of single examples. Load it when scenarios are planned, before a test is written or judged, when a repaired bug gets its test, when two builds are compared in look, speed or memory, and before a release. Not on its own.
user-invocable: false
---

# Tests that find what nobody thought of

An example says "do A, see B" and finds the bug its author had in mind. A rule says "whatever somebody does, X holds"; a script runs through the inputs and conditions and finds the others too. So the rules come first. Examples stay for what was agreed word for word, and
for every bug that was repaired.

(Measured on one drawn menu and on modules of TrueStart: 40 described examples found 39 to 66 % of the kinds of drawing faults, 17 rules and one look at each state 89 to 93 %. A bug kept as a line in a list of manual checks was found again in 5 to 16 % of the cases, by the rules and a
script of its own in 94 to 100 %. One project and one author: the order of the ways is surer than the numbers, and for sites, servers and phones it is carried over, not measured.)

## Only what the change touches

Choose by what changes, not by the kind of project. A change of one line does not bring the whole table with it, and where nothing is visible nobody takes a picture.

| What changes | The rule | What the script runs through | Compared with |
|---|---|---|---|
| What one sees: window, page, screen, output in a terminal | Those below | Every state of the changed part. Conditions so that each pair of values meets at least once: size or scaling, theme, language, width of the screen | The elements beside it, another state, the build of the main branch; tolerance 0 px |
| Logic | Limits, order, there and back again gives the same, nothing is lost | Random inputs, with empty ones, huge ones and another alphabet among them | The rule itself. A value worked out by hand only in examples |
| The order of events | It holds after any sequence | Random sequences: twice, mixed up, cancelled, one event lost | The rule itself |
| Reading what comes from outside: a file, settings, an answer from the network, what somebody types | It does not crash. Old data stay whole. One bad value spoils only itself | Half: a real input, damaged. Half: values at the limits, a wrong type, something missing, nothing at all | What was there before |
| Calls outward: disk, network, database, another program | After a failure the old or the new is there, whole; what was only read is an error, never a part that looks complete. "Done" is said only when it is done. One bad item does not stop the others | Each call fails once in every way that can happen there: no access, not there, no space, an error, busy for a moment, busy for good, the process cut off. A slow call also hangs | The state before and after |
| Time | Not slower than the old build | Old and new in turns: old, new, new, old | The main branch, before a release the last release. Beside it the fixed limit of the plan, as the last defence. New, with nothing old to compare: that limit, and the largest case against the smallest |
| Memory, open files, connections, threads | After warming up they do not grow | One action many times | The end with the middle, not with the beginning: caches fill up rightly. What can be counted is compared exactly |

Random damage to bytes alone finds little: most of it is turned away at the door. That is why half of the inputs are nearly right.

An exact counter beats the clock where there is one: the size of the build, the number of requests, of queries, of rows read, of allocations. It says the same in every run, so it is a test like any other and runs in `check`. (An opinion, not measured.)

## A test counts when

1. **It is silent on a good version**, several runs in a row: today's for what exists, the finished one for what is new.
2. **It has been red once**, before the repair or on a fault put in on purpose, of the kind the rule is there for. The output is kept in `evidence/` of the feature's folder.

(It happened in TrueStart: a script printed 61 px instead of 64 and ended with `fails: []`.) A test nobody has seen red shows only that it runs. It compares and fails by itself; a number somebody would have to notice is no test.
Red on the good version? Find out why. A rule that is wrong is corrected, never a tolerance widened until it is quiet.

## Rules for what is visible

A start for every project. It strikes out what does not fit and adds its own; its list lies in the project, beside its tests.

1. Like elements are alike: height, place of icon and text, font, spacing.
2. Corners are as designed, no stray pixels.
3. Pointing at, pressing and choosing change this element only; its text and icon stay where they are.
4. An element answers the pointer up to the outermost pixel of what is drawn.
5. No text is cut off, covered or touches its neighbour, the longest one too.
6. No line and no gap where two parts meet.
7. The focus ring is seen whole on every element the keyboard reaches.
8. Text has a contrast of at least 4.5:1; for large text `projector:apple-design` says more.
9. Every picture and icon is there, with sharp edges.
10. A border has one width on all sides.
11. Opening a part changes that part and what opened it, nothing else.
12. An arrow, a tick, a switch shows the real state.
13. There and back again gives the same picture.
14. A fill ends exactly at its edge, 0 px.
15. Everything lies inside the window or screen, nothing runs off to the side.
16. What appears is right at once: its first frame equals its last, unless an animation is meant. What is meant to move is held at one moment to be compared.
17. Size, theme and language break nothing and move nothing beyond what is meant.

**By eye, not by script,** one look at each state, at its texts in each language: the meaning. Does the colour fit the action, is it the right label in the right language, the right icon, is there a message in an empty list, does one notice what is chosen?

**A new picture is compared with the build of the main branch,** taken beside it under the same conditions. Every difference is explained by a scenario, otherwise it is a bug. No reference pictures in the repository: they may hold personal data.

## How many

Numbers to start with. Change them when the project shows better ones, and say so.

| Kind | Enough to start with |
|---|---|
| What is visible | Every state in as many conditions as the pairs need, about 9 for the menu that was measured, one look at each state |
| Logic | 1 or 2 rules for a simple module, 6 to 8 for a difficult one |
| Random inputs of logic, sequences of events | Not measured: as many as run in a few seconds |
| Input from outside | 3000 inputs |
| Calls outward | The number of calls times the 7 kinds of failure, without those that cannot happen there; a slow call hangs once as well |
| Time | 40 pairs of one old and one new run on a quiet machine; slower means more than 3 % and p < 0.01 in a test for paired values |
| Memory | 100 repeats; it grows means more than 1 MB from the middle to the end |
| A repaired bug | One script of its own, beside the rule that catches its like |

## Where it runs

| Where | What |
|---|---|
| `check`, every time and whole | Whatever takes nobody's mouse or keyboard and needs no foreign window and no network, also every kept script for what is visible. Input a script makes inside its own hidden window is fine, so is a server or database the test starts itself. Random inputs from a fixed seed, so that the same files give the same answer. Best through a test command the profile already has: then the profile does not change |
| The checker | What `check` cannot reach: a look at each state, real input, the picture beside the build of the main branch, the built package or the running server as its users meet it; time and memory where the plan touches them |
| Before a release | Time and memory of the whole program against the last release, whatever the changes were about, more random inputs from new seeds. The tests themselves: faults all over the files that changed, not only the one each test was written for |

Time and memory are never measured in `check`: it would take long and raise false alarms. A seed that turned red becomes an example with its input written out.

## Tools

What the project already has comes first: its test command, its way to take a picture. The first feature that needs a missing tool builds it; it stays in the project.

A library that makes random inputs, finds the smallest one that fails or puts faults into code is a dependency, so the user decides: ask once in a project, when it is first needed, after reading what its documentation says today. Every language has its own. On a "no" a loop over a seeded generator does for the inputs, and faults are put in by hand.

## Written down

- **As a scenario:** `Do` "every state of the list, each pair of scaling, theme and language", `See` "no text is cut off, the fill ends at the edge, 0 px". It holds for all of them, or it fails.
- **In `Kept as`** stands the name of the test. A bug needs one in a file that a script runs: a line in a `.md` or `.txt` does not pass the lock. Only a person can see it: `MT-7 (by hand: only the real Win key shows it)`, the example is from TrueStart. The reason is about why no script can, not about the time it would take.
- **An old manual check** is turned into a script when a change touches it, not before.
