# hooks: guide for coding agents

`hooks.json` says when Claude Code calls `locks/lock.js`. What happens then is in [locks/](../locks/AGENTS.md) and in
[docs/contract.md](../docs/contract.md).

- Do not remove `|| exit 2` from PreToolUse: only the exit code 2 refuses. Without it a missing Node or a syntax error in the script
  would let everything through. The other events refuse nothing and do not need it.
- SubagentStop may hold the checker, once, with `decision: block`. Its matcher is the checker's name: rename neither alone.
- A tool that is not in the matcher of PreToolUse is never seen by the locks. A new tool that writes files, runs commands or speaks to
  another chat goes into the matcher, here and in the contract.
- Keep the quotes around the path: it contains a space.
- The hook runs before every matched tool call and has to answer in under 100 ms. No second program here.
- A test in `locks/locks.test.js` runs these very commands through Git Bash.
