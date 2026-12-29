# Proof

## Added

Scenarios that came after the approval. `From`: `user`, `bug` (something that failed) or `assumption`. The ids go on from the plan.

| Id | Do | See | From |
|---|---|---|---|

## Proof

One row for each scenario of the plan and of `Added`. `Result`: `pass`, `fail`, `not checked`, `left by user`. `Evidence`: a file in this folder, or why it was not checked.
`Kept as`: the tests that stay in the project, divided by commas, or `-`. A bug that stands only in a `.md` or `.txt` needs the reason why only a person can check it: `MT-7 (by hand: <reason>)`.

| Id | Result | Evidence | Kept as |
|---|---|---|---|
| S1 | {{result}} | {{evidence/file}} | {{test or -}} |

## Guides

A folder that was touched and whose `AGENTS.md` is still true gets a line: `- <folder>: <reason>`.
