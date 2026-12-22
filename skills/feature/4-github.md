# Steps 9 to 11. Documents, commit, GitHub

## 9. Documents

In the copy, in the same branch:

- `CHANGELOG.md`, always, under `Unreleased`: what the user notices, not what was done to the code.
- A new feature: `README.md`, `README.ru.md` and both pages of `site/`. A reason is needed if they stay as they are:
  `done 9 <reason>`.
- Numbers, when the feature touches opening, memory, processor or size: measure as before, same conditions. Better by more than the
  spread between runs: update them in both READMEs and on the site. Worse: that is a bug, back to step 5, unless the approved plan
  allows exactly this. Not measured: say so, do not repeat the old number as if it were new.
- `docs/architecture.md` when behaviour or structure changes. An ADR in `docs/adr/` for what is hard to reverse, with the options from
  the card. `AGENTS.md` of a folder when something new is easy to break there. Third-party notices for a new library.

Public texts name nothing private: no account name, no paths of this PC, no link to `specs/`.

## 10. Local commit

1. `node "<step.js>" check` again, last of all: every change after it makes it worthless, also in a text.
2. Stage by name, look at `git diff --cached --stat`, commit in the copy. Message in English: a first line `feat: ...` or `fix: ...`, then
   why, then the line the session asks for. The author is the noreply address set in the repository.
3. `done 10`.

## 11. GitHub, only through `gh`

The approved plan is the permission. `gh` is at `C:\Program Files\GitHub CLI\gh.exe` and may be missing from the PATH of Git Bash.

1. `git push -u origin <branch>`.
2. `gh pr create`: what changes for the user, the table "requirement -> test -> result", what was not checked, what got worse.
3. Wait for the checks through the app, without polling. Red: read the log, find the cause, repair it by step 7, `check`, commit, push.
   Never switch a check off or go past it.
4. `main` has moved on: merge `origin/main` into the branch, run `check` and the feature's manual tests again.
5. `gh pr merge <number> --squash --author-email <noreply address> --match-head-commit <sha>`, with the number of this branch's pull
   request. Without `--delete-branch`: it fails while the copy still holds the branch.
6. `main` on GitHub: checks green, the site serves the new text. Update the local `main`. Once nothing uncommitted
   is in the copy: `git worktree remove`, then delete the branch here (`git branch -D`) and on GitHub (`git push origin --delete`).
7. `done 11`.

Never: a push to `main`, a forced push, `--admin`, a comment or issue in the user's name that the plan does not name.
