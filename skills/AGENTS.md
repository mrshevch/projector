# skills: guide for coding agents

Today it holds three skills: [feature/](feature/AGENTS.md), the workflow itself, [apple-design/](apple-design/SKILL.md), the design rules that
`feature` loads before the first mockup, and [release/](release/SKILL.md), a release of the whole project through the gates of `feature`.

- Claude Code makes a skill of every folder here with a `SKILL.md`. The hook tells each new chat to load `projector:feature` by this
  name, so do not rename it.
- A skill that the user starts a chat with (today `feature` and `release`) names the chat `<prefix>: <description>` and says its prefix in its `SKILL.md` (D24).
- One skill with chapters for the workflow, not a skill per step, is the user's choice (D6 in `docs/decisions.md`). They chose the second (D22) and the third (D23) too. A fourth
  needs their word.
