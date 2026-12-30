---
name: fix
effort: xhigh
description: Use when the user calls something that already exists in a project connected to Projector, its code, interface or site a problem - it does not work, looks wrong, is confusing, or they simply no longer like it, also when it was built exactly as planned. Triggers - "fix", "баг", "проблема", "не нравится", "не могу", "неудобно", "почему до сих пор". Not for something entirely new, not for plain questions.
---

# A fix

Find the problem, understand why it came about, look for the best solution. That is the same for a fault in the code and for a look the user no longer likes. A good result: the user learns the reason, with proof,
chooses between solutions that were thought through, and the problem is gone at its root.

**Research gets more time, attention and care here than the code.** The user expects it and gives such a chat up to five hours. That is room, not a quota: you are done when no open question could still change
the solution, not when the first plausible answer is there.

A fix is one bug of `projector:feature`: its gates, its locks, its documents. Load that skill first, then `step.js start bug <name>`, then the skills of its stages when they are due. Here stands only what is different.

The chat is named `fix: <the problem as the user described it, short, in Russian>`, for example `fix: у заметок и todo два поля`. The problem, not your solution.

## The user says what is a problem

| Kind | Example from TrueStart |
|---|---|
| Broken: promised, and it does not happen | A click on Start does nothing while an administrator window is in front |
| Built as planned, and wrong all the same | To-dos cannot be renamed in the menu. The approved plan said so under `Will not be` |
| Looks or feels wrong | Notes and to-dos have a field each. The user had chosen that very picture and saw the problem after living with it |

A hole in the security is a bug too: load `projector:security`, and describe it nowhere in public until the repair is out, the name of the branch included.

All of these are bugs and get the same care. That they call it a problem is settled; why it is one is your work. An approved plan, a chosen picture or a passed check explains how it came about and is no answer to them.

## Question the present solution, not the user

Before you propose anything, put these questions to what is there today, and write the answers into `research.md` in the feature's folder:

1. **What happens, exactly?** See it yourself in the version the user has: pictures of each state, the steps and decisions it asks for, output, times. When does it not happen? Is it the current version?
   (It happened in TrueStart: notifications "still there" on the site were an old script in the browser's cache.)
2. **Why is it so?** For code: the line or condition, since which commit, and why no test saw it. For a decision: who made it, instead of what, on which grounds, and do they still hold? Look in `specs/features/`, mockups,
   ADRs, commits, the old chat (`search_session_transcripts`, `list_events`). Was the flaw seen and put aside? (It happened in TrueStart: in the chat of `quick-notes` "two similar fields, not clear which is the main one" stood against the variant with a field beside the search.
   Nobody asked it of the one that was chosen.)
3. **What is each part for?** Which need does it serve, and does it? What would be lost without it, and who relies on it?
4. **What does it cost?** Whom, how often, which mistake, loss or hesitation follows.
5. **What do rules and documentation say?** For anything one sees or uses: `projector:apple-design`, then the pages of the platform it lives on, Apple, WCAG, Nielsen Norman Group on this very pattern. For behaviour and code: the official
   documentation and known faults of what is used.
6. **What do the numbers say?** Published studies and statistics, and what can be measured here.
7. **How do others solve it?** Several programs or projects people know, also those that do it as we do today.
8. **Where else does the same cause sit?**

Read the pages, not only the search results. Every answer has its source and says what it is: a fact, your reading, or an opinion. Look as hard for what speaks against your explanation as for what supports it. Found nothing: write "not
found", never a number from memory. Independent questions can go to several agents at once; open the sources they rest on yourself.

Ask the user only what nobody else can know, such as the moment it bothered them, and only after your own work. Never ask them to justify that it is a problem.

## Why, then solutions

`research.md` ends with two parts:

- **Why it is a problem:** the root, in a few sentences a layman understands, and the proof. It has to explain everything the user said. Test it: take the cause away in a drawing or a trial copy (`step.js work proto/<name>`) and see
  whether the problem goes with it. If it does not, go on asking.
- **Solutions:** two to four that differ in kind, beside today's state. For a look or a way of use: remove, merge, move, rework. For code: repair the root, do without the part that fails, make the fault impossible. For each: what the user
  will see, how much of the cause it takes away, which rule or number supports it, what gets worse, what of the old purpose is kept. Visible ones are drawn, by `projector:mockup`. Then your recommendation. How much code it
  takes comes last. Only one way holds: say why the others do not.

Does the evidence speak for today's solution? Say so plainly, with the sources, and still show what would take the annoyance away. The user decides.

Show the user this before any plan, short: what happens, why, the solutions with their drawings. What they see or feel they choose; a choice inside the code is yours, listed with its reason (`projector:plan`, "Whose decision").

## The plan

- `Cause`: the root from `research.md`, a line of code, a condition or a decision. `Research`: the sources that carry it.
- `S1`: the problem the way the user meets it, and what they see instead, `From` `user`. Today's state fails it: keep that picture or output as evidence. Several complaints in one message are a row each. They stay
  together when they concern the same part of the program; one about another part gets a chat of its own, say so. Is another open fix or feature working on the same part? Tell the user before you go on.
- **What stays is a rule** (`projector:test`), a row after `S1`: it would have caught this bug and its neighbours, the same fault at another edge, in another state, with another input. A script for this one case alone misses the bug that comes back in another form. Only a person can see it: say why in `Kept as`.
- An earlier decision that falls is named under `Promised before`, with its feature and id, and what it protected stays protected by a scenario.
- The same cause elsewhere in the program: list the places and let the user decide whether they belong to this fix.
- `Decided by Claude` says: "Works by `projector:fix`". After a compaction that line brings you back here.

From the approval on everything is as in `projector:work` and `projector:ship`. A repair that does not take the problem away means the cause was wrong: back to the questions, not to the next patch.
`check` does not remind you of the READMEs for a bug: look yourself whether a text or picture there or on the site shows the old state.
