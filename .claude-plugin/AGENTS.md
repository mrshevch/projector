# .claude-plugin: guide for coding agents

What Claude Code reads first: it makes the folder Projector a plugin and a marketplace with this plugin and `ponytail`, which it needs.

| File | What it is |
|---|---|
| `plugin.json` | The plugin: its name, its description, its agents, the plugin it depends on |
| `marketplace.json` | The marketplace the user installs it from |

- Do not rename `projector`. The name is part of `projector:feature` and its stages, `projector:coder` and `projector:checker`, which the locks and the skill write out.
- `agents` lists the agents by file. Without it Claude Code takes every `.md` in `agents/` for an agent, the guides too (tried
  2026-12-22). A new agent has to be added there.
- `ponytail` stands in both files: as a dependency in `plugin.json`, with its GitHub repository in `marketplace.json`. So it is installed together with this plugin. A dependency on the marketplace
  `ponytail` instead is not installed unless the user has added that marketplace, and then this plugin does not load (both tried 2026-12-24 with 2.1.351). Do not rename the entry: the locks wait for `ponytail:ponytail`.
- A new dependency stops every installation that already exists: the plugin does not load, so there are **no locks**, until the user has installed the dependency (tried 2026-12-24). Say so before the change lands in this folder.
- `skills/` and `hooks/hooks.json` are found by their place, they need no line here.
- After a change: `claude plugin validate .` in the root. It only reads. Its warnings about version, author, README and license are
  about the directory of Anthropic, where this plugin is not submitted.
- Installing, switching on and switching off belong to the user.
