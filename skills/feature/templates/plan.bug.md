# Plan

Look: {{unchanged, <reason>; or the mockup the user chose: mockups/<file>}}
Checker: {{yes, or: no, <reason>}}

## Goal

Was: {{what happens today, and since when}}
Will be: {{what happens instead}}

## Cause

{{the line, condition or earlier decision, and the evidence that it is this one: a file in this folder, a measurement, a trial change, a page}}

## Promised before

- {{the promise this bug breaks, and what must not break with the repair}} (source: {{file:line, link or output}})

## Research

- {{what is known about this kind of bug, and what follows for the repair}} (source: {{the link that was read}})

## Scenarios

`S1` is the bug itself: the steps that show it, and what should be seen. Then the rule that would have caught it and its like. `From`: `user` = the user said it; `assumption` = Claude filled it in.

| Id | Do | See | From |
|---|---|---|---|
| S1 | {{the exact steps that show the bug}} | {{what should be seen instead}} | {{user or assumption}} |

## Your decisions

`Chosen` repeats the user's answer letter for letter. Only one way to repair it: replace the table by `None: <reason>`.

| Id | Question | Chosen | Instead of |
|---|---|---|---|
| D1 | {{what had to be decided}} | {{the user's answer}} | {{what was rejected, and why}} |

## Decided by Claude

- {{what}}: {{why, and what was rejected}}

## May get worse

{{memory, time, size, habits: numbers, measured or forecast}}

## Will not be

{{what one could expect and does not get}}
