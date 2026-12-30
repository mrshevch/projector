---
name: connect
description: Connects a project to Projector, once - reads it, writes its profile, tries the checks and shows it for "Утверждаю профиль". Use when the user wants to use Projector in a project that is not connected, when a lock says the project is not connected or its profile is broken, and when a command, folder, branch or document in the profile has to change. Triggers - "подключи проект", "подготовь проект к Projector", "измени профиль".
---

# Connect a project

The profile says what is true of this project, so that the locks guard the right files and `check` runs the right commands. A good profile was read from the project and tried, never guessed. The user approves it with "Утверждаю профиль"; until then it does nothing,
and nothing but that phrase changes it.

Before the first connection the locks are silent: repair, commit and push as the user asks, without gates.

## What has to be there

1. **Git.** None: propose `git init` and the name of the main branch, do it after a yes. The first commit too: show the list of files first, no secrets, builds or dependencies, a `.gitignore`.
2. **A commit on the main branch**, with GitHub also on `origin`. A copy of the project cannot be made from nothing.
3. **Checks that pass today.** What fails is shown to the user and repaired before connecting, not left out of the profile in silence.

## Read the project

Manifests, CI, scripts, `README`, `AGENTS.md`, `CLAUDE.md`, the folders git knows. For each field you know the file it comes from; what no file says you ask. The project's own rules stay in force beside this workflow: files that belong to somebody else, a language for
documents, a way to name commits. No lock knows them. Where one contradicts the workflow (first commit, branches, who writes which file), show the user both and let them decide before you go on.

**What there is to test.** Load `projector:test` and go through its table: which of its kinds does this project have, and which command of `checks` will run a new test of each without a change of the profile? Say so to the user, also where there is none. A visible program without a way to take its own picture, for example, has no eyes yet.
Build no tools now: the first feature that needs one does.

**Where it takes something from outside.** Read the code for it and ask the user what no file says: who sends the program data, who signs in, which secrets it holds, where it goes by itself. The answer goes into the project's `AGENTS.md`, without any value of a secret; the first feature at the border makes the map of `projector:security` from it.
With `remote: github` propose a `SECURITY.md`, how a stranger tells of a hole, and in a public repository the private reporting of GitHub: Settings, Advanced Security, "Private vulnerability reporting". The user switches it on.

## Guides and English

Before the profile is approved, bring the project to what every feature then keeps. (It happened in Referance: its `CLAUDE.md` came in Russian with the imported code and stayed so, and no old folder had a guide.)

- **Every folder git knows has an `AGENTS.md`**, what lies there and what is easy to break, read from the files and never guessed, and a `CLAUDE.md` with the one line `@AGENTS.md`. Not folders with only `generated` files. An old `CLAUDE.md` with rules of its own: they move into `AGENTS.md`; an `AGENT.md` is renamed, with every mention.
- **Files are in English, only the chat is in Russian.** Translate guides and documents whole: no rule, number or name is lost or softened. What stays: the program's own texts, translations such as `README.ru.md`, phrases quoted letter for letter.

Files that belong to somebody else: ask first. Show the user the list, commit after a yes. `profile` names what is still missing. A project connected earlier gets this as a feature of its own.

## `specs/project.json`

Every field is there, a list may be empty. [truestart.json](truestart.json) is the profile of TrueStart, a Rust program with a setup, as an example.

| Field | What belongs in it |
|---|---|
| `main` | The main branch |
| `remote` | `github`, or `none`: the merge is then local. Another host is `none` too, and the user pushes the main branch |
| `free` | What is no code: documents, pictures, licence. Everything else is code, without being named. `*.md`, `.gitignore`, `.gitattributes`, `.claude/` and what git ignores are free anyway. Too much here takes code out of the locks: when in doubt leave it out |
| `generated` | Files a tool writes: `Cargo.lock`, `package-lock.json`, `*.meta` of Unity |
| `beside` | Code that is not the program: tests, CI. A change of it does not take back "Принимаю" |
| `tests` | Where tests lie, code and manual. Narrow folders: each is read at a commit |
| `checks` | Tests, linter, build, in this order; each a line that runs from the root of the project and ends with an error when it fails. No watch mode, no question, no server that keeps running |
| `documents` | What every feature changes, usually `CHANGELOG.md` |
| `trial` | How to start the program for a try, or how the user opens it: one or two sentences. Empty if there is no way yet |
| `start` | Commands that start the program itself: agents may not use them |
| `install` | Commands that put the program on the user's PC or take it away: they wait for "Устанавливай". A deployment for others belongs under `release` |
| `release` | Commands that publish or deploy. Tags and `gh release` are known anyway |

- A path that ends in `/` is a folder, `*.test.ts` is a file name in any folder, anything else is one file from the root.
- A command names the program and the words that make it this command: `npm run deploy`, `truestart --install`. Plain words only: no quotes, variables, `sudo`, `env` or `cd ... &&`; what needs more goes into a script. Name every way the project starts it (`powershell scripts/install.ps1` does not cover `pwsh`). A `*` may stand at the end of the program: `truestart-setup*`.
- With tests that lie beside the code name their pattern in both `beside` and `tests`.

## Try it and show it

`node "<step.js>" profile --chat <id>` looks at the form, runs the checks and prints the table. Path and id stand in the line under the user's message or at the start of the chat.

Look at the output, not only at "passed": a command that ran no test passes too, and no lock sees that. Files the checks leave behind belong in `.gitignore`, otherwise `check` never passes.

Show the user the table in Russian, in words a layman understands: what will be guarded, what stays free, which commands ran with which result and how many tests, what a demo of a version will show them, what is installed or published. Say what you were not sure of. Then offer the
button "Утверждаю профиль". Any change of the draft after that has to be tried and shown again.

## A project without code

Connect it with empty `checks`: main branch and GitHub or not are enough. The first feature then builds the skeleton and the first test. Its commit waits: put the commands into the draft, try them (`profile` runs them in the copy of the feature), show it, "Утверждаю профиль" again.

## A profile that changes, or is broken

The same way: draft, try, show, phrase. The change holds for the whole project at once, so other open features first take over the main branch. If the feature that needed it is given up, the old profile has to be approved again. A broken record is replaced by the new one.
