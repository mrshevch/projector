---
name: ship
effort: medium
description: Gates 3 and 4 of projector:feature. Load it when check has passed, before the commit, the pull request or local merge, a release, or an installation the user asks for. Not on its own.
user-invocable: false
---

# Gates 3 and 4. Merge, release

## Commit and merge

1. Commit in the copy, files staged by name. English: `feat: ...` or `fix: ...`, then why. With GitHub the author is the noreply address.

**With GitHub** (`remote: github`):

2. `git push -u origin <branch>`, `gh pr create` (`C:\Program Files\GitHub CLI\gh.exe`): what changes for the user, the scenarios with their results, what was not checked, what got worse. Nothing private: no
   account name, no path of this PC, no link to `specs/`. A repaired hole: "repairs a check of rights", never the way in, here, in the commit and in the changelog (`projector:security`).
3. Wait for the checks through the app, without polling. The project has none on GitHub: nothing to wait for, `check` is the proof, say so in the pull request. Red: find the cause, repair, `check`, commit, push. The main branch has moved on: merge `origin/<main>` into the branch, `check`, commit, push.
4. `gh pr merge <number> --squash --author-email <noreply address> --match-head-commit <full sha>`, without `--delete-branch`.
5. Look at the main branch and, if there is one, the site. `git worktree remove`, delete the branch here and on GitHub, `proto/` copies too. `node "<step.js>" close`.

**Without GitHub** (`remote: none`):

2. In the main checkout, on the main branch: `git merge --ff-only <branch>`, in a command of its own. It takes over exactly the commits `check` has seen; no other way to move the main branch is open.
3. It refuses because the main branch has moved on: merge the main branch into the branch in the copy, `check`, commit, again. It refuses because of the user's own unsaved files in the main checkout: show them, never clear them away.
4. `node "<step.js>" close`, before the branch is deleted: it looks for it. Then `git worktree remove`, `git branch -d`, `proto/` copies too.

Never: a check switched off, a comment in the user's name.

## Installation

No step of the workflow, never offered: the user sees a demo (`projector:work`). They ask for it, and the profile names a command: say what changes, how long the program is away, how to go back. After "Устанавливай": the release build, from the copy or after the merge from the main branch, the command once, then see that the
installed version is the built one and that it runs.

A bug found after the merge: `work fix/<name>`, a new row in `Added`.

**A lock found a key** in a file, a message or an older commit: say where and of what kind, never the line itself, in the chat neither. A real one: the user revokes it first, then it is taken out. For something that is no key ask with the place and the label the lock printed, options exactly "Оставить" and "Убрать".

## Release

Only where something is published: the profile names a command, or the project has releases or tags. A deployment is a release too. Otherwise propose none.

Propose the version, what is new, what was not checked. Second number: something new since the last release; third: only repairs; first: only on the user's word. "No": it waits under `Unreleased`.

After "Выпускай": `work release/<version>`: the version where the project keeps it (`Cargo.toml` and `Cargo.lock`, `package.json`), `Unreleased` gets number and date, then as above up to the merge. Then the project's own way, often the tag `v<version>` on the merged commit and `git push origin v<version>`, or the command of
`release`. A second command that publishes needs a second "Выпускай". At the end see that it arrived: the download works, its checksum is in the notes, the site links to it, the deployment answers. Do not run a downloaded setup.

**The repair of a hole in a version people already use** is a small release of its own: only this repair, one attacker, not the whole round of `projector:release`. The published diff shows the hole, so have everything ready and ask for "Выпускай" before the first push; then push, merge and release without a pause. A project that publishes nothing: push and merge.
