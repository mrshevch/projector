# Steps 5 to 8. Bugs

## 5. Bug list -> `bugs.md`

Every failed test, everything odd in a screenshot or log, everything the user reports, everything that got slower or bigger than the
plan allows. One row each: what was seen with its evidence, what is expected, its own manual test, where it comes from.

The test comes before the repair and must show the bug: run it, keep the output. A bug that cannot be shown again is
`not repeated`, never `fixed`.

Nothing found: the line `None.` Say what you looked at.

## 6. Audit -> `audit.md`

Load the skill `ponytail:ponytail-audit` and use it on the feature's files and the code connected to them, with callers and callees.
Findings of the audit join `bugs.md`; the same thing found twice is one row. Each needs a concrete case: this input, this wrong
result. No case, no finding. Its test is a manual one where the user could see the problem, otherwise a code test.

Findings outside the feature: only list them for the user, do not repair them.

## 7. Fix

1. The cause first, with proof: a log, a measurement, a trial change. A guess is not a cause. Look for the same cause elsewhere.
2. Then `projector:coder` repairs it, with the cause, the evidence and the test in its task.
3. Read the diff as in step 2. A repair must not break a promise of 1.1: that is how the 400 ms pause came into the menu.

A repair that needs something the plan does not hold leaves the plan: card, changed plan, new approval.

## 8. Check again

Run the test of every repaired bug and all tests of the feature again, on a fresh build. Then the audit, only over the repairs. Write
new results over the old ones, keep the evidence of both.

Something is left or new: back to step 7. A failed attempt adds one to `Tries`. After three at the same bug stop: show the user what was
tried, what it showed and what you now think. Only the user may leave a bug open (`left by user`); ask with its id.

`done 8` only passes with an empty list.
