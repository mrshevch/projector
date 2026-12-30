---
name: security
description: How holes are found in a project connected to Projector before a stranger finds them - rules a script checks, a map of everything the program takes from outside, and an attack by an agent. Load it when a change touches the border of the program (who sends it data, rights, secrets, calls outward, installation and updates, money or anything that counts once), before a release, and when the user asks for it. Triggers - "проверь безопасность", "пентест", "найди дыры". Not for a change that touches no border, such as a colour or a text.
---

# Find the hole before a stranger does

One way is not enough, three together are: **rules**, "whoever asks and whatever they send, X holds", for which a script runs through the entrances; **a map** of all the program takes from outside, and what is not on it turns red; **an attack**, an agent with the code in hand
and a goal instead of a list of steps. Each find of the attack becomes an input of a rule.

(Measured on one small service in Python with holes put in: 15 rules caught 97 % of the holes their author had thought of and 10 % of those they had not. A hidden header or an extra field is seen by the map, not by a rule. One service and one author: numbers to start with. Holes of memory, browser, server settings and phones were not among them.)

`projector:test` says when a test counts, how many inputs are enough and where it runs. That holds here too.

## Does the change touch the border?

Yes, if afterwards one of these is new or different. Otherwise put this skill away.

- Somebody sends data: a person, a file, the network, another program.
- Somebody gets or loses rights, signs in or out.
- A secret is made or kept.
- The program goes outward: network, another program, a folder that is not its own.
- Something is installed or updated.
- Something may happen only once, or money is counted.

A feature takes only the rows and rules it touches, a release the whole map.

## The map

One file beside the tests, in a form a script reads, with four lists:

1. **Entrances and who may use them:** address, command, message, kind of file, permission; beside it the role.
2. **What is read from outside:** the name of each field, header, option of the command line, variable of the environment.
3. **Where the program goes by itself:** network, other programs, folders.
4. **Secrets:** what it is, where it lies, who sees it. Never the value.

A script makes the first map, from the code or from a record of what the program read while its tests ran. Then somebody reads it and asks of each row: why is this here? From then on a test compares program and map in every `check`: what is new stays red until it is decided who may use it. A new entrance is closed until then.

A project without a map begins one with the first change at its border, with the rows of that change. The whole map is due before the next release.

## The rules

A start. The project strikes out what does not fit and adds its own.

| # | What holds | What the script runs through |
|---|---|---|
| 1 | Each reaches only their own, and only what they were allowed | Each entrance, each person, somebody else's thing |
| 2 | A field nobody asked for changes nothing | Role, owner, price, number |
| 3 | What was typed stays data: it comes back letter for letter, and nothing around it changes | Quotes, tags, a closing tag, `;`, `%`, `{}`, `=1+1`, a line break, another alphabet |
| 4 | A name does not lead out of its folder. What is made, folders too, only its owner reads | `../`, a full path, names inside an archive |
| 5 | The program goes only where it may | Inner addresses, a redirect, another protocol, a name that answers differently the second time |
| 6 | What is over opens nothing | Signed out, new password, expired, role taken away, old letters |
| 7 | Guessing does not pay, and no answer tells whether such a person exists | Many attempts, one after another and at once |
| 8 | Secrets and how the program is built do not get out | Answers, errors, log, database, the build |
| 9 | Once is once, and the sum is right | Twice, at the same time, the same request in the middle of the first |
| 10 | Each limit holds, below and above | 0, `-1`, `1.5`, huge, very long, an archive that swells |
| 11 | When something fails the door is shut | Each call fails once |
| 12 | What is not signed is not taken, what is signed counts once | No signature, somebody else's, changed, repeated; an update that is older than what is installed |
| 13 | A foreign page or program does nothing in the person's name | A request from another site, a message from another process |
| 14 | What matters leaves a trace, and foreign text forges no line of the log | Sign-in, refusal, money, rights |
| 15 | Only the agreed format is read | Another format, an object of the language, an expression in place of a number |
| 16 | The program reads from outside only what is on the map | The comparison with the map |
| 17 | The same thing written differently opens no more | A slash at the end, letter case, dots, encoding |
| 18 | A key opens only its own, and only in its own place | Each key in every wrong place |

**Which ones a whole project usually has:** a library 3, 10, 15, 16. A command line these and 4, 8. A desktop or phone program these and 11, 12, 13, with updates also 5. A server with a sign-in all. That is where to start: a parser of files, for example, needs 11 as well, a file that is cut off is an error and not half a result.

In a language without memory safety rule 10 runs with the memory checks its compiler offers.

**As whom:** nobody, signed in, another one signed in, signed out, one whose role was taken away, an administrator.

## The attack

A `projector:attacker` gets the code and a goal. Its task is this card:

```
Goal:    what the attacker wants: read another person's file, get rights, stop the program, leave with a key
Who:     nobody, a signed-in person, another program on the same PC, whoever sends a file or an update
Border:  which rows of the map
In hand: the code, the map, the trial build, two accounts where there are any
Time:    how long, then stop
Result:  a case shown on the trial build, or what was looked at and what was not
```

- One question leads through the code: what is taken for granted here, and who can break it?
- A find is a case that was shown, with a harmless mark: a file named `mark`, a line in the answer. No finished attack is written or kept. What stays is the test that was red.
- **In the plan it is a scenario:** `Do` the card in one line (no `|` in it), `See` "the report is there, and each find stands in `Added`". `Evidence` is the report, `evidence/attack-1.md`, `Kept as` is `-`. The lock sees that the file exists, not whether the attack was any good.
- **Each find:** a row in `Added` with `bug`, an input for the rule that should have caught it, a search for the same cause elsewhere, a repair.
- Nobody ever writes "there are no holes". Write what was looked at and what was not.

## How much

Numbers to start with. Change them when the project shows better ones, and say so.

| What | Enough to start with |
|---|---|
| Rules | Those the border needs, for every entrance in question and every person |
| Odd inputs | About 12 for each field |
| At the same time | The same request before each call outward, not "start 8 threads and hope" |
| Attackers | 1 for a feature at the border, 3 before a release of a program that takes something from outside. They work independently and do not read each other's reports |
| Scanner of the code, known holes in dependencies, keys in the whole history | Once before a release; the dependencies also when they change |

(Three, because a reader finds only a part: in a study of 2013 thirty people read the code of one web application and found 2.3 of 7 holes on average, none more than 5. How a model searches was not measured.)

These tools are dependencies: ask once in a project, when they are first needed, as `projector:test` says. On a "no" say what was not looked at.

## What is not allowed

- Attack only the project's own program, on a copy of your own. Never a live server, a foreign service, a foreign account or real data. No load on anything others use. No protection of the user's PC switched off.
- Is there no way without crossing that line? Ask: what, where, why, what can break.
- **A real key that was found is never repeated,** not in the chat, a report or a test: file, line and kind are enough. The user revokes it first, then it is taken out.

## An open hole is not public

Until the repair is out, a hole is described only in `specs/features/` and in the chat: not in a pull request, commit, changelog, issue or the name of a branch. There it says "repairs a check of rights", without the way in.

A published diff and its test show the hole all the same. Is it in a version that people already use? Then everything is ready before the first push, "Выпускай" too, and push, merge and release follow at once (`projector:ship`).

## When the user asks for an attack

"Проверь безопасность", "пентест": the code stays as it is, the user gets a list of holes, and each one is repaired in a chat of its own by `projector:fix`.

1. Name the chat `security: <what is looked at, in Russian>`.
2. `step.js start feature pentest --chat <id>`, then `step.js work proto/attack`: a copy without an approval. The line under each message will speak of a plan that is not approved and of `projector:plan`; here there is none.
3. In the copy: map, rules and scanners, then the attackers, one or three by the size of the border. What was written of rules and map goes into the feature's folder before the copy is gone; the first fix takes it over into the project.
4. To the user, the worst first: what somebody can do, who can do it, where it is, how it was shown, how hard the repair is. Then what was not looked at.
5. Remove the copy and the branch `proto/attack`, otherwise the next attack cannot begin. Ask in the question dialog whether to close `pentest`; after "Закрыть" `step.js close`.
