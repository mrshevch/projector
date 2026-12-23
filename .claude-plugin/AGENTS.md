# .claude-plugin: guide for coding agents

What Claude Code reads first: it makes the folder Projector a plugin and a local marketplace with this one plugin.

| File | What it is |
|---|---|
| `plugin.json` | The plugin: its name, its description, its agents |
| `marketplace.json` | The marketplace the user installs it from |

- Do not rename `projector`. The name is part of `projector:feature` and its stages, `projector:coder` and `projector:checker`, which the locks and the skill write out.
- `agents` lists the agents by file. Without it Claude Code takes every `.md` in `agents/` for an agent, the guides too (tried
  2026-12-22). A new agent has to be added there.
- `skills/` and `hooks/hooks.json` are found by their place, they need no line here.
- After a change: `claude plugin validate .` in the root. It only reads. Its warnings about version, author, README and license are
  about publishing, and this plugin is in no marketplace.
- Installing, switching on and switching off belong to the user.
