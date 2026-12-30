---
name: release
description: Prepares and publishes a release of a project connected to Projector - audit of the whole project, every test, repairs, the same tests again, new version. Use when the user asks for a release, a new version, or to get the project ready for one. Not for a single feature or bug.
---

# A release

The version that goes out has been looked at as a whole, not only feature by feature: what the audit and the tests found is repaired or known to the user.

A release is one feature of `projector:feature`: its gates, its locks, its documents. Load that skill first and the skills of its stages when they are due. Here stands only what is different.

The chat is named `release: <version>`, for example `release: 0.2.0`, not `feat:`. No number yet? Name it when step 1 gives one.

## Before the plan: what is the state?

1. **The version.** The changelog, `Unreleased`, and the commits since the last tag. The rule for the number is in `projector:ship`. Nothing new there? Say so, and ask whether the audit is still wanted.
2. `step.js start feature release-<0-2-0> --chat <id>` (no dots in the name), then `step.js work proto/before`: a copy of the main branch that needs no approval. All of the following
   happens there and changes no code.
3. **Audit:** the Skill tool, `ponytail:ponytail-audit`, for the whole project. Keep the report word for word in the feature's folder, `audit.md`.
4. **Every test:** the `checks` of the profile, then every part of the manual checks where `tests` in the profile says they lie. The user asked for the
   whole set by asking for a release. The result of each check goes into `tests-before.md`: passed, failed, or not checked and why. What only the installed program or its host shows is not checked.
5. **What `check` leaves out** because it takes long, as `projector:test` says: speed and memory against the last release, both built here and run in turns; more random inputs with new seeds, a seed that turns red is kept as an example. The first release has nothing to be compared with: keep its numbers.
6. **The tests themselves:** faults put on purpose into the files changed since the last release, in a copy of its own, `step.js work proto/faults`, thrown away then. Which ones did no test notice? That is information for the plan, no lock asks for it. A tool for it is a dependency: ask once, without one put in a few by hand.
7. **Security,** if the program takes anything from outside: `projector:security`. Known holes in the dependencies, a scanner over the code, keys and passwords in the whole history, once each, and three new `projector:attacker` on `proto/before`, each with a trial build of its own and none told of the others.
   The map of the border is whole now, not only the rows of the last features. The finds go into the plan, never into anything public.

## The plan

- **Must fix** and **Should fix** of the audit, every test that failed, and whatever got slower or grows: each a scenario, with the case that shows it. See it happen before you call it a bug.
- **Nice to have** goes under `Will not be`, with its number in the audit. So does a repair that is riskier than the fault: say why.
- A repair that changes what somebody sees, or is hard to undo, is a row in `Your decisions`.
- A fault no test noticed: a new rule where the code matters, otherwise a line under `Will not be`.
- **The second round is part of the plan:** one scenario for each part of the manual checks ("run it whole" - "as before or better, nothing new fails"), one for speed and memory against the last release ("not slower, nothing grows"), and one for the audit of the whole
  project ("no Must fix is left"); for a program that takes something from outside one more for the rules, the map and the scanners. No second round of attackers. So the lock asks for their proof after the repairs.
- `Checker: yes`. `Decided by Claude` names the version and says: "Works by `projector:release`". After a compaction that line brings you back here.

## Repairs, then everything again

As in `projector:work`, on the branch of `step.js work`. Nothing to repair? Skip it and go straight to `release/<version>`; the second round runs there, and
ponytail ultra is started all the same: the number often stands in a file that counts as code, such as `Cargo.toml` or `package.json`.

The second round begins when the last repair is in, because a repair can break what passed before. The checker does it: tell it to audit the whole project, not only the changed files, and to
run every part of the manual checks. A new **Must fix** or a check that failed goes into `Added` and is repaired; other new findings you list for the user. An audit always finds something
more: do not go round again for less.

## The new version

As in `projector:ship`: merge the repairs, which the user has seen in the demo and accepted before (`projector:work`), propose the release. The user sees what was repaired, what was left and everything not checked before "Выпускай".

On `release/<version>` also search the project for the old number. What means "the current version" changes, history stays: in TrueStart the list of links at the end of `CHANGELOG.md` gets a
new line.
