# agents: guide for coding agents

| File | What it is |
|---|---|
| `coder.md` | `projector:coder`, the only agent that may write TrueStart's code |

- The locks know the agent by its name, `coder` or `<something>:coder`. Do not rename it.
- Its first action, `ponytail:ponytail` with `ultra`, is checked by a lock: until then every change to the code is refused. Keep the text
  and `locks/core.js` in step.
- It must change files with Edit and Write. Only these are recorded, and `step.js check` refuses whatever was changed in another way.
- It knows nothing of the chat that starts it. What holds for every task stands in `coder.md`; what belongs to one task is given
  with the task ([skills/feature/2-code.md](../skills/feature/2-code.md)).
- A new agent also needs a line in `.claude-plugin/plugin.json`, otherwise it is not loaded.
