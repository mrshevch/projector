---
name: ship
description: Gates 3 and 4 of projector:feature. Load it when check has passed, before the commit, the pull request, the merge, an installation or a release. Not on its own.
user-invocable: false
---

# Gates 3 and 4. Merge, installation, release

## Commit and merge

1. Commit in the copy, files staged by name. English: `feat: ...` or `fix: ...`, then why. Author is the noreply address of the repository.
2. `git push -u origin <branch>`, `gh pr create` (`C:\Program Files\GitHub CLI\gh.exe`): what changes for the user, the scenarios with their results, what was not checked, what got worse. Nothing private: no
   account name, no path of this PC, no link to `specs/`.
3. Wait for the checks through the app, without polling. Red: find the cause, repair, `check`, commit, push. `main` has moved on: merge `origin/main` into the branch, `check`, commit, push.
4. `gh pr merge <number> --squash --author-email <noreply address> --match-head-commit <full sha>`, without `--delete-branch`.
5. Look at `main` and the site. `git worktree remove`, delete the branch here and on GitHub, `proto/` copies too. `node "<step.js>" close`.

Never: a check switched off, a comment in the user's name.

## Installation on the user's PC

Offer it: what changes, how long the menu is away, how to go back, and what only a person can check (`not checked`). After "Устанавливай": build from `main`, `--install` once, then see that
the installed file is the built one and that both processes run. A bug: `work fix/<name>`, a new row in `Added`.

## Release

Propose the version, what is new, what was not checked. Second number: something new since the last release; third: only repairs; first: only on the user's word. "No": it waits under `Unreleased`.

After "Выпускай": `work release/<version>`: version in `Cargo.toml` and `Cargo.lock`, `Unreleased` gets number and date, then as above up to the merge. The tag `v<version>` on the merged commit, `git push origin v<version>`. Then see that the setup downloads, its SHA-256 is in the notes and the site links to it. Do not run it.
