'use strict';
// The hook: refuses what is out of order, records what the user says and what the coding agent writes. See docs/contract.md.
const fs = require('node:fs');
const path = require('node:path');
const core = require('./core.js');

const NOT_THE_USER = /<(agent-message|cross-session-message|ci-monitor-event|side-sessions-event|task-notification)/;

const EVENTS = {
  PreToolUse(input, state) {
    const { refuse, uses } = core.decide(input, state);
    if (refuse) throw Object.assign(Error(refuse), { refusal: true });
    // shortcut: an approval is used up even if the command then fails or the user declines it, they have to say the word again.
    for (const what of uses) core.recordChat(state.chat, { type: 'used', what });
  },

  PostToolUse({ tool_name, tool_input = {}, tool_response, cwd, agent_id, agent_type }, { root, f }) {
    if (!f) return;
    if (tool_name === 'Skill') {
      if (!agent_id) core.record(f, { type: 'skill', skill: tool_input.skill });
      else if (tool_input.skill === 'ponytail:ponytail' && /\bultra\b/i.test(tool_input.args)) core.record(f, { type: 'ponytail', agent: agent_id });
    } else if (tool_name === 'AskUserQuestion') {
      const answers = tool_response?.answers;
      if (answers) Object.entries(answers).filter(([, text]) => String(text)).forEach(([q, text]) => core.record(f, { type: 'user', q, text: String(text) }));
      else core.record(f, { type: 'user', text: typeof tool_response === 'string' ? tool_response : JSON.stringify(tool_response ?? '') });
    } else if (/(^|:)coder$/.test(agent_type ?? '')) {
      const file = core.toPath(cwd, tool_input.file_path ?? tool_input.notebook_path);
      const rel = core.product(root, file);
      if (rel) core.record(f, { type: 'code', agent: agent_id, file: rel, sha: core.sha(file) });
    }
  },

  UserPromptSubmit({ prompt }, state) {
    const { chat, f } = state;
    if (prompt.trim() === 'Tool loaded.' || NOT_THE_USER.test(prompt)) return standing(state);
    const said = core.phrase(prompt);
    if (said === 'plan') return `${approvePlan(f)}\n${standing(state)}`;
    if (said === 'unlock') core.recordChat(chat, { type: 'unlock' });
    else if (said) core.recordChat(chat, { type: 'approve', what: said });
    // "Устанавливай" and "Выпускай" are also the user's word that steps 12.1 and 12.2 wait for.
    if (f && said !== 'unlock') core.record(f, { type: 'user', text: prompt.slice(0, 500) });
    return standing(state);
  },

  SessionStart({ source }, state) {
    const { root, plugin, chat, f } = state;
    if (f && source !== 'startup' && source !== 'clear') return `${standing(state)}\nRead the skill projector:feature and this chapter again before going on.`;
    const step = `node "${core.slash(plugin)}/locks/step.js"`;
    const open = core.features(root).filter(core.current);
    return ['This project works by the skill projector:feature. Load it first; only a plain question needs no steps.',
      `The id of this chat is ${chat.id}. ${open.length ? 'Unfinished features:' : 'No feature is unfinished.'}`,
      ...open.map(o => `- ${o.name}, step ${core.current(o).id}: ${step} resume ${o.folder} --chat ${chat.id}`)].join('\n');
  },
};

function standing({ plugin, chat, f }) {
  return f ? core.standing(f, plugin, chat.id)
    : `No feature is open in this chat (id ${chat.id}). A feature or a bug starts with: node "${core.slash(plugin)}/locks/step.js" start <feature|bug> <short-name> --chat ${chat.id}`;
}

function approvePlan(f) {
  if (!f) return 'Nothing is approved: no feature is open in this chat.';
  const missing = core.check(f, '1.9');
  if (missing.length) return `The plan is NOT approved, it is incomplete. Repair this, show the plan and ask again:\n${missing.join('\n')}`;
  core.record(f, { type: 'approve', what: 'plan', hash: core.planHash(f) });
  core.record(f, { type: 'done', step: '1.9' });
  return 'The plan is approved.';
}

// The answer to one hook call: { code, out, err }.
function handle(input, { root, plugin }) {
  const event = input.hook_event_name;
  try {
    root ??= core.findRoot(process.env.CLAUDE_PROJECT_DIR || input.cwd);
    const chat = core.chat(root, input.session_id);
    const f = chat.feature && core.feature(root, chat.feature.dir);
    return { code: 0, out: EVENTS[event](input, { root, plugin, chat, f }) ?? '', err: '' };
  } catch (e) {
    const why = e.refusal ? e.message : `The lock is broken: ${e.message}. Repair it in a chat of the Projector folder.`;
    return event === 'PreToolUse' ? { code: 2, out: '', err: why } : { code: 0, out: why, err: '' };
  }
}

module.exports = { handle };

if (require.main === module) {
  // An input that cannot be read throws, and hooks.json turns every failure into a refusal.
  const input = JSON.parse(fs.readFileSync(0, 'utf8'));
  const { code, out, err } = handle(input, { plugin: path.join(__dirname, '..') });
  if (out) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: input.hook_event_name, additionalContext: out } }));
  if (err) console.error(err);
  process.exitCode = code;
}
