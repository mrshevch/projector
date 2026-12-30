# skills: guide for coding agents

Today it holds [feature/](feature/AGENTS.md), the base of the workflow, its four stages [plan/](plan/AGENTS.md), [mockup/](mockup/AGENTS.md), [work/](work/AGENTS.md) and [ship/](ship/AGENTS.md), [connect/](connect/AGENTS.md), which gives a project its profile, [apple-design/](apple-design/SKILL.md), the design rules that
`feature` loads before the first mockup, [test/](test/AGENTS.md), how tests are described and how many are enough, loaded by the stages and agents, [security/](security/AGENTS.md), how holes are found, loaded where a change touches the border of the program, [fix/](fix/AGENTS.md), a problem researched to its root and repaired, and [release/](release/SKILL.md), a release of the whole project through the gates of `feature`.

- Claude Code makes a skill of every folder here with a `SKILL.md`. The hook tells each new chat to load `projector:feature` by this
  name, so do not rename it.
- A skill that the user starts a chat with (today `feature`, `fix`, `release` and `security`) names the chat `<prefix>: <description>` and says its prefix in its `SKILL.md` (D24).
- `effort` in the head of a skill is the user's choice (D39): `xhigh` in `plan`, `mockup` and `fix`, `medium` in `work` and `ship`. It holds until the end of the turn, so the hook asks at every message to load the skill again. `CLAUDE_CODE_EFFORT_LEVEL` overrides it.
- The stages are the user's choice (D28 in `docs/decisions.md`), so are `apple-design` (D22), `release` (D23), `fix` (D31), `connect` (D32), `test` (D42) and `security` (D50). Another skill needs their word.
