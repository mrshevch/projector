# Design: any project

Status: approved by the user on 2026-12-25 ("Да"), with W1 to W8. Being built, see `plan-any-project.md`. It replaces the version of 2026-12-22, whose part 1 (stubs) was replaced by `design-four-gates.md` and whose part 2 (the profile) is
rewritten here for the four gates. The old text is in the git history.
**[user]** = the user said or chose it. Everything else is Claude's proposal.

## Why

- The plugin works in every project of the user: any language, new or empty, with GitHub or without. **[user]**
- Today it does not. In a folder without git the hook refuses every guarded call, `git init` too. In an empty repository only the paths of TrueStart count as code. Without `origin`, `step.js work` fails. (Tried 2026-12-25.)

Must not happen: a lock that stops ordinary work in a project that is not connected; TrueStart left without locks unnoticed; a profile that changes without the user's word; settings nobody needs.

## Approaches

| Question | Options | Chosen |
|---|---|---|
| Where the project's facts come from | A. A profile the user approves. B. Guessed from the files each time. C. A copy of the plugin for each project | **A** [user, 2026-12-22]. B guesses wrong in silence, C repairs every bug several times |
| A project with no code yet | A. A profile without checks; no commit of code until one with working checks is approved. B. The skeleton is written before connecting. C. Untried commands are approved in advance | **A** [user]. B has its first code without plan and gates, C needs the stack before the plan |
| "Принимаю" where nothing is installed | A. It accepts the code the copy holds at that minute. B. No phrase | **A** [user]. B loses the user's own check before the commit |
| Moving TrueStart over | A. Switch while its chats rest; until its profile is approved it refuses. B. Its values stay in the code as a fallback | **A** [user]. B keeps a special case for ever |

## Three states of a project

| State | When | What the hook does |
|---|---|---|
| Not connected | No git, or no approved profile and no features | Nothing, except: Claude cannot say one of the user's phrases, nor change the plugin's folder or the record of a profile; "Утверждаю профиль" is heard; a new chat gets one line: its id, not connected, ordinary work is free, to connect load `projector:connect`, git is needed. `step.js start` refuses, so it cannot turn a free project into a broken one |
| Connected | An approved profile | All locks |
| Broken | The record cannot be read or lacks a field; or there are features (`specs/features/*/events.jsonl`) but no approved profile | Refuses, says why and what to do. Allowed: `step.js`, lines that only read, the draft `specs/project.json` |

- **Git is required** to connect [user]. Without it Claude proposes `git init`, and does it after a yes. Connecting also needs one commit on the main branch, because a worktree cannot be made from nothing.
- **The way out of "broken"** is the same as the way in: draft, `step.js profile`, "Утверждаю профиль". The record is written whole, so a damaged one is simply replaced. The checks fail and have to be repaired first: the user says "Сними замки", as for a broken lock today.
  Without a profile the name of the main branch is unknown, so then every push stays refused; the project's own install and release commands are not known either and are open in that chat.
- `chats/` alone does not make a project broken: the folder Projector has such a leftover.
- Only the absence of `.git` all the way up means "no git". Any other error while looking stays an error and refuses.
- Projector itself is never connected, and in a chat of its own folder the plugin's files are free.

## The profile

The draft is `specs/project.json`, written by Claude after reading manifests, CI and guides. Every field is required, a list may be empty. An unknown field is refused, so a typing mistake does not pass in silence.

| Field | What it is | TrueStart |
|---|---|---|
| `main` | Main branch | `main` |
| `remote` | `github` or `none` | `github` |
| `free` | Files that are no code | `docs/`, `site/`, `assets/`, `LICENSE`, `THIRD-PARTY-NOTICES.txt` |
| `generated` | Code that tools write: no agent, no guide, no new test asked for it | `Cargo.lock` |
| `beside` | Code that is not the program: a change of it needs no "Принимаю" | `tests/`, `.github/` |
| `tests` | Where tests lie, code and manual: names in `Kept as` are looked up here | `src/`, `tests/`, `docs/manual-checks/`, `docs/manual-checks.md` |
| `checks` | Commands that must pass, run one after another through the shell | `cargo test --lib`; `cargo clippy --all-targets -- -D warnings`; `cargo build --release`; `cargo test --test *` |
| `documents` | Files every feature changes | `CHANGELOG.md` |
| `trial` | How to start the trial build, a text for Claude and the checker, or empty | empty |
| `start` | Commands that start the program: not for agents | `truestart`, `cargo run`, `cargo r` |
| `install` | Commands that put the version of the copy where the user tries it: "Устанавливай" | `truestart --install`, `truestart --uninstall`, `cargo run --install`, `cargo run --uninstall`, the same two with `cargo r`, `truestart-setup*`, `unins000` |
| `release` | Commands that publish or deploy: "Выпускай". Tags, `gh release` and `gh workflow run` always need it | empty |

- **A path**: ending in `/` it is a folder with everything in it, otherwise one file. From the root, any letter case. A name with `*` and without `/` is a file name in any folder: `*.test.ts`, `*_test.go`, `test_*.py`. Without it tests that lie beside the code
  could not be named, and a new one after "Принимаю" would void the acceptance.
- **A command** in `start`, `install`, `release`: the first word is the program, without folder and `.exe`, `*` at its end stands for anything; the other words must all be among the arguments; a path counts with or without `./` or folders before it, so `powershell scripts/install.ps1` also hits `powershell -File .\scripts\install.ps1`. Through `Start-Process` too, as today.
- **Everything is code** except `free`, `*.md`, `.gitignore`, `.gitattributes`, `.claude/`, `specs/features/`, `specs/project.json`, and files git ignores (`node_modules/`, `.env`, `target/`). What git ignores is asked only when a file tool would be refused, in the copy
  the file lies in: about 32 ms, measured. From the root every file of a copy looks ignored, so asking there would open a hole.
- Not taken over from 2026-12-22: `topics`; `test` with its patterns, because no lock runs a single test any more; `manual`, now part of `tests`; `always`/`feature` in `documents`: the READMEs are only a reminder today, and stay one.

### Approval

1. `step.js profile` looks at the draft: its form; git, a commit, the main branch, with `github` also `origin/<main>`; then runs `checks`, in the copy of the chat's feature, or in the main checkout if there is none. It prints the profile as a table, the last lines of
   each check, paths that do not exist, and files the checks left behind that git does not ignore (hints, no refusal): with those `check` could never pass. It records what was tried: the sha256 of the draft and the chat.
2. Claude shows the table and what the checks printed, and names a check that ran no test. **No lock sees that**: a recognisable output is different in every language.
3. **"Утверждаю профиль"**: the hook takes the draft only if exactly this form was tried last and in this very chat, so that another chat cannot slip a different one in, and records the whole profile. The locks read only that record, so a later change of the draft does nothing.

- The record is two files in `<root>/.git/projector/`, each written whole through a rename: `tried.json` by `step.js`, `profile.json` by the hook alone. They are guarded in every state of the project. In `.git` they are never published, all copies share them,
  and `git clean -xdf` does not remove them. An empty file is a damaged one.
- Checks fail before the first connection: repair them first, the locks are still silent.
- **One profile holds for the whole project**, not for a branch. A feature that changes the commands has them approved before its merge; other open features take over the main branch then, and one that is given up needs the old profile approved again.
- A later version of the plugin that adds a field gives it a default, otherwise it would break every connected project.
- A `check` older than the approved profile no longer counts for a commit or merge.
- `step.js profile` adds `/specs/features/`, `/specs/project.json` and `/.claude/worktrees/` to `.git/info/exclude`.

### The first project after TrueStart

A private Unity package in C# on GitHub, without CI. **[user]** Read on 2026-12-25. What it asks of the design, beside a profile of its own:

- Unity writes a `.meta` file beside every file, also while the user tries the package. `generated` therefore takes patterns: `*.meta` needs no agent and does not void "Принимаю".
- Nothing is installed: the user opens the package from the copy in Unity. How, stands in `trial`.
- No CI: where a pull request has no checks at all, nothing is waited for; the passed `check` is the proof. The skill `ship` says so.
- The project has rules of its own, such as files that belong to another chat. They hold beside this workflow. `connect` reads them and shows the user each contradiction before the profile is approved. No lock knows them.
- Its window lives inside the Unity editor. So in `apple-design` the platform a thing lives in wins over Apple: Windows for a Windows program, the editor for an editor window, the web for a site.

### A project without code

- `checks` may be empty. `check` then refuses as soon as the branch changes code: "the profile has no checks". So the first feature builds the skeleton and the first test, fills in the draft, tries it in its copy, and the user says "Утверждаю профиль" again.
- Before that the user's first phrase approves only what is known: main branch, GitHub or not, empty lists.
- `git init` and the first commit happen before connecting, by Claude after the user's yes.

## The gates

| Gate | With an installation / GitHub | Without |
|---|---|---|
| 1 | Unchanged. `Look:` of something without a visible interface is `unchanged, <reason>`, so `apple-design` is loaded only where something is visible | |
| 2, "Принимаю" | Accepts what was installed last from the copy | `install` is empty: the hook records the hash of the program's code in the copy at that moment. Claude first starts the program for the user or shows its output |
| 2, `check` | Commands, documents, test folders from the profile | The same. Personal data is searched only with `github`: a name in the `LICENSE` of a private project is no leak |
| 3 | Pull request, `gh pr merge` | `git merge --ff-only <branch>` in the main checkout, see below |
| 4 | "Устанавливай", "Выпускай" | Nothing in `install`: no such step. Nothing to publish: no release is proposed |

### Merge without GitHub

- Allowed in the main checkout, for the chat: `git merge --ff-only <branch of the copy>`, when `ship` is loaded, nothing is missing from the proof and the tree of the branch equals the last `check`. Fast-forward keeps exactly these files (tried). `main` has moved on:
  merge it into the branch in the copy, `check`, commit, again.
- What counts is the branch, not the folder. Wherever the main branch is checked out, or the same line switches to it, every other `merge` and `rebase`, `reset`, `cherry-pick`, `revert`, `pull`, `am` are refused. Anywhere refused: `branch` that forces, renames, copies over or deletes the main branch,
  `checkout -B`, `switch -C`, `worktree add -B`, `update-ref`, `symbolic-ref`, `fetch <x>:<main>` that name it. The permitted merge needs the main branch to be checked out.
- With `github` nothing changes: the local main branch is not what counts there.
- "Сними замки" opens these like gates 1 to 3 today.
- `step.js work` starts from the local main branch, without a fetch. `close` looks whether the tip of the branch is in the main branch and was seen by a `check`; so here it comes before the branch is deleted. With GitHub it asks `gh`, as today.
- The history gets every commit of the branch, not one squashed: a squash would be a new commit no check has seen.

### What the proof reads

The names in `Kept as` are looked for in the files git lists under `tests`, not in everything on the disk: otherwise a commit would read `node_modules`, and find the name there.

## Private history

One repository a project: `history/<path of the project as a name>.git`. With one for all, the second project would record that the files of the first are gone. `/history/` goes into `.gitignore` first. Today's `history.git` is renamed to TrueStart's name at the switch;
nothing in it changes (1.1 GB, 85 commits).

## Skills, agents, templates, README

- A new skill, `projector:connect`: reads the project, writes the draft, tries it, explains it, waits for the phrase. The user can start it. `feature` sends an unconnected project there. TrueStart's profile lies beside it as an example, `truestart.json`; the tests use it too.
- Everywhere "the project" instead of TrueStart; commands, branch, documents and trial build "from the profile". `step.js status` prints the trial build. Examples that say "it happened here" say "in TrueStart".
- `apple-design`: only for a visible interface. Its rules for a panel become rules for a Windows program, those for the site rules for the web. What the user chose for TrueStart (dark acrylic, no accent on hot buttons, 50 ms) stays as TrueStart's example.
- README: how to connect a new, an existing and an empty project. `--scope local` stays the advice: a broken lock then stops one project, not all.
- The user's global `CLAUDE.md` says its tiers override every skill. Proposed line, which the user adds: "In a project connected to Projector its workflow replaces the tiers S, M and L."

## Changes in the frozen workflow

Each needs the user's own yes.

| # | Where | Today | New |
|---|---|---|---|
| W1 | Title | "The workflow of TrueStart" | "The workflow of a project" |
| W2 | New part before "Gate 1" | - | "## Connecting, once. A project has git and a profile: main branch, GitHub or not, what is code, checks, documents, trial build, installation, release. Claude prepares and tries it, the user approves it with "Утверждаю профиль". Without this phrase it neither holds nor changes. Until then the locks are silent. A project without code is connected without checks; its first commit of code waits for a profile that has them." |
| W3 | Gate 2, "The user tries the program ..." | "the new version is installed on their PC from the copy" | Added at the end: "Where the profile names no installation, Claude starts the program or shows its output, and "Принимаю" accepts the code of the copy at that moment." |
| W4 | Gate 2, documents | "`CHANGELOG.md` always, other documents when needed." | "The documents the profile names always, others when needed." |
| W5 | Gate 2, last line | "No personal data.*" | "With GitHub no personal data.*" |
| W6 | Gate 3 | "Only through `gh`: ..." | Added: "Without GitHub: a local fast-forward merge of exactly the checked commit, under the same lock." |
| W7 | Gate 4 | Installation and release always follow | Added: "What the profile does not name is not asked for: no installation, no release." |
| W8 | "Where Claude stops and waits" | - | Added: "at the profile, when it is approved or has to change" |

## Moving TrueStart

1. All work happens in a copy of Projector, `.claude/worktrees/any-project`. TrueStart loads the plugin from the main folder and sees nothing of it.
2. The new locks are first run against a throwaway clone of TrueStart with its real profile and copies of its event files. Its own folder is only read.
3. The user says that its chats rest. In one go: `history.git` is renamed, the branch is merged into the main folder.
4. TrueStart has features and no profile, so it is broken, not silent. In a chat there Claude writes the draft from `truestart.json`, `step.js profile` runs its checks, the user says "Утверждаю профиль".
5. Something is wrong: back to the commit before, rename the history back. The event files are unchanged in form, so both versions read them. New in them is only `code` in `approve result`. Before the switch TrueStart's four checks are run in the clone, so that a failing one does not hold it up.

`one-notes-list`, the only open feature on 2026-12-25, has no copy and no approved plan and goes on as it is.

For TrueStart becomes stricter: files in new folders and new files in the root are code at once. Looser: `*.md` inside `src/`, `tests/`, `installer/`, and files git ignores.

## What gets worse

- One more phrase for each project, two for an empty one, one for each change of the profile.
- TrueStart stands still from the switch until its profile is approved: the time of its four checks.
- A `checks` command that passes without running a test is seen only by Claude and the user.
- The rule for guides stays as the user gave it (G10): every new folder needs `AGENTS.md` and `CLAUDE.md`. In languages with deep folders, such as Java, that is many small files.
- A change of the commands in one feature stops the `check` of other open ones until they have taken over the main branch.
- "Принимаю" without an installation does not prove that the user has seen the program, only which code it was said about.
- A project without GitHub that is published later: what was committed before was never searched for personal data.

## Not part of it

GitLab and other hosts (`remote: none` works there, the user pushes the main branch); one feature across several repositories; finding the commands automatically; a profile for a part of a repository.

## Tests

The 58 old ones, with TrueStart's profile, and new ones: no git; git without a profile; an empty new project up to its second approval; a project that is not Rust; one without GitHub up to `close`; a damaged profile; features without a profile; a draft changed after it was tried;
a profile tried in another chat; a record written by a command; `start` in an unconnected project; tests beside the code; each way to move the main branch, and its permitted twin. At the end the whole way from connecting to the merge in a temporary Node.js project, through the real hook and the real commands. The profile of the Unity package is tried on a throwaway copy, its checks only if a .NET SDK is installed.

## Left to the builder

The wording of messages, as long as each says what is missing and what to do. How the old tests get their profile.
