# .claude-plugin: guide for coding agents

What Claude Code reads first: it makes the folder Projector a plugin and a marketplace with this plugin and `ponytail`, which it needs.

| File | What it is |
|---|---|
| `plugin.json` | The plugin: its name, its description, its agents |
| `marketplace.json` | The marketplace the user installs it from |

- Do not rename `projector`. The name is part of `projector:feature` and its stages, `projector:coder`, `projector:checker` and `projector:attacker`, which the locks and the skill write out.
- `agents` lists the agents by file. Without it Claude Code takes every `.md` in `agents/` for an agent, the guides too (tried
  2026-12-22). A new agent has to be added there.
- `ponytail` stands in `marketplace.json` with its GitHub repository, so that one command installs it. Do not rename the entry: the locks wait for `ponytail:ponytail`.
- **No `dependencies` in `plugin.json`** (D41): where one is missing, Claude Code does not load the plugin, so there are no locks and nobody says so (tried 2026-12-24). The hook looks for `ponytail` at the start of a chat instead.
- `skills/` and `hooks/hooks.json` are found by their place, they need no line here.
- After a change: `claude plugin validate .` in the root. It only reads. Its warnings about version, author, README and license are
  about the directory of Anthropic, where this plugin is not submitted.
- Installing, switching on and switching off belong to the user.
