# Step 12. Installation and release

## 12.1 Installation on the user's PC

Offer it: what will change, how long the menu is away, how to go back. With it, the list of what only a person can check: what the
installed copy alone shows (Win key, click on Start), what is felt rather than measured, everything "not checked" in `results.md`.
Short and exact: do this, expect that.

After "Устанавливай": build from `main`, run `--install` from the build once (it asks for administrator rights: the user answers that
box), then check that the installed file is the built one and that both processes run. One approval is one installation.

Ask for the result of the user's check. A bug: back to step 5 in a new branch, `work fix/<name>`. "No" to the installation is an answer
too: go on, and name what stays unchecked.

## 12.2 Release

Propose it with the version, what is new for the user, and everything that was not checked.

| Number | Changes when |
|---|---|
| first, 1.0.0 | only on the user's word |
| second, 0.2.0 | something new since the last release |
| third, 0.1.2 | only repairs since the last release |

Look at the whole `Unreleased` part, not only at this feature. "No": it waits under `Unreleased`, the feature is finished.

After "Выпускай":

1. `work release/<version>`: the version in `Cargo.toml` and `Cargo.lock` (the coding agent), `Unreleased` becomes the version with its
   date. `check`, commit, pull request, green, merge, as in steps 10 and 11.
2. The tag `v<version>` on the merged commit of `main`, `git push origin v<version>`. One approval is one tag.
3. GitHub builds the setup. Then check: the release exists, the setup can be downloaded, its SHA-256 is the one in the notes, the links on
   the site lead to it. Do not run the setup.
4. Tell the user what is out and what was not checked. `done 12.2`.
