# skills: guide for coding agents

Today it holds two skills: [feature/](feature/AGENTS.md), the workflow itself, and [apple-design/](apple-design/SKILL.md), the design rules that
`feature` loads when the look changes.

- Claude Code makes a skill of every folder here with a `SKILL.md`. The hook tells each new chat to load `projector:feature` by this
  name, so do not rename it.
- One skill with chapters for the workflow, not a skill per step, is the user's choice (D6 in `docs/decisions.md`). They chose the second skill too (D22). A third
  needs their word.
