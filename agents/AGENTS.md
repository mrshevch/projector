# agents: guide for coding agents

| File | What it is |
|---|---|
| `coder.md` | `projector:coder`: writes code for one task. The chat may write code too |
| `checker.md` | `projector:checker`: awkward scenarios before the approval, every scenario on the trial build before the commit |
| `attacker.md` | `projector:attacker`: attacks the program on a copy, one for a feature at the border, three before a release |

- The hook knows the checker by its name, `checker` or `<something>:checker`, and reads the table `Id | Verdict | Evidence | Note` of its last message. The table stands in
  `checker.md`, in `locks/core.js` and in [docs/contract.md](../docs/contract.md): change all three. Do not rename it.
- Whoever changes product code must first have started `ponytail:ponytail` with `ultra`; a lock checks it for each agent and for the chat. That is why it is the coder's first action.
- The first two load `projector:test` before they write, propose or judge a test. How tests are described stands there, not here.
- The attacker loads `projector:security`. Its work never goes to the checker: the hook reads the checker's last message as verdicts, so a report of an attack would be lost or would wipe out a `fail` (tried 2026-12-30). The hook leaves an attacker alone.
- An agent knows nothing of the chat that starts it. What holds for every task stands here; what belongs to one task is given with the task
  ([skills/work/SKILL.md](../skills/work/SKILL.md)).
- The checker and the attacker have Bash, so only their text keeps them from changing the project. Keep that sentence.
- `effort: medium` of the coder is the user's choice (D39). The checker and the attacker have none: they take the effort of the stage that starts them.
- A new agent also needs a line in `.claude-plugin/plugin.json`, otherwise it is not loaded. `hooks`, `mcpServers` and `permissionMode` in its head are ignored in a plugin.
