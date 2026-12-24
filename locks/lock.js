'use strict';
// The hook: refuses what is out of order, records what the user says, which skills were loaded and what the checker reports. See docs/contract.md.
const fs = require('node:fs');
const path = require('node:path');
const core = require('./core.js');

const NOT_THE_USER = /<(agent-message|cross-session-message|ci-monitor-event|side-sessions-event|task-notification)/;

const EVENTS = {
  PreToolUse(input, state) {
    const { refuse, uses } = core.decide(input, state);
    if (refuse) throw Object.assign(Error(refuse), { refusal: true });
    // Which code the user is about to try. After the merge the copy is gone and nothing is left to accept.
    const copy = uses.includes('install') && state.f && core.copyOf(state.f);
    if (copy) core.record(state.f, { type: 'install', code: core.programCode(copy) });
    // shortcut: an approval is used up even if the command then fails or the user declines it, they have to say the word again.
    for (const what of uses) core.recordChat(state.chat, { type: 'used', what });
  },

  PostToolUse({ tool_name, tool_input = {}, tool_response, agent_id }, { chat, f }) {
    if (tool_name === 'Skill') {
      if (f && tool_input.skill === 'ponytail:ponytail' && /\bultra\b/i.test(tool_input.args)) core.record(f, { type: 'ponytail', agent: agent_id || chat.id });
      const own = /^projector:(.+)$/.exec(tool_input.skill)?.[1];
      if (f && own) core.record(f, { type: 'skill', name: own, agent: agent_id || chat.id });
    } else if (tool_name === 'WebSearch') {
      if (f) core.record(f, { type: 'search', query: tool_input.query });
    } else if (tool_name === 'AskUserQuestion') {
      const answers = tool_response?.answers;
      if (answers) Object.entries(answers).filter(([, text]) => String(text)).forEach(([q, text]) => hear(chat, f, { q, text: String(text), shown: f && core.shown(f, `${q}\n${text}`) }));
      // Any other object may hold options the user did not pick.
      else if (typeof tool_response === 'string') hear(chat, f, { text: tool_response });
    }
  },

  SubagentStop({ agent_type, last_assistant_message: text, stop_hook_active }, { chat, f }) {
    // Before the approval the checker proposes scenarios, that is no report.
    if (!text || !/(^|:)checker$/.test(agent_type) || !f || !core.approved(f) || !core.copyOf(f) || /^\s*\**(BLOCKED|NEEDS_CONTEXT)\**:/.test(text)) return;
    const { lacks, failed, unseen } = core.report(f, text);
    if (lacks.length && (stop_hook_active || core.unlocked(chat))) return;
    if (lacks.length) throw Object.assign(Error(`Your report is not recorded, these scenarios of plan.md and "## Added" in proof.md have no verdict: ${lacks.join(', ')}. `
      + `Send the whole report again, first the table "| Id | Verdict | Evidence | Note |" with a row for every scenario. `
      + `Verdict is pass, fail or not seen. If you cannot do the job, begin with "BLOCKED:" and say why.`), { refusal: true });
    fs.writeFileSync(path.join(f.dir, 'review.md'), text);
    core.record(f, { type: 'review', failed, unseen });
  },

  UserPromptSubmit({ prompt }, state) {
    const { chat, f } = state;
    if (prompt.trim() === 'Tool loaded.' || NOT_THE_USER.test(prompt)) return standing(state);
    const said = core.phrase(prompt);
    if (said === 'plan') return `${approvePlan(f, chat)}\n${standing(state)}`;
    if (said === 'result') return `${acceptResult(f)}\n${standing(state)}`;
    if (said === 'unlock') core.recordChat(chat, { type: 'unlock' });
    else if (said) core.recordChat(chat, { type: 'approve', what: said });
    else hear(chat, f, { text: prompt.slice(0, 5000) });
    return standing(state);
  },

  SessionStart({ source }, state) {
    const { root, plugin, chat, f } = state, lost = [];
    if (f && source !== 'startup' && source !== 'clear') return `${standing(state)}\nLoad the skill projector:feature and the one named here again before going on.`;
    const step = `node "${core.slash(plugin)}/locks/step.js"`;
    const open = core.features(root, lost).filter(core.isOpen);
    return ['This project works by the skill projector:feature. Load it first; only a plain question needs no feature.',
      `The id of this chat is ${chat.id}. ${open.length ? 'Unfinished features:' : 'No feature is unfinished.'}`,
      ...open.map(o => `- ${o.name}: ${core.state(o)} ${step} resume ${o.folder} --chat ${chat.id}`), ...lost].join('\n');
  },
};

// What the user says. Before a feature is open it waits in the file of the chat, `start` takes it over.
const hear = (chat, f, said) => f ? core.record(f, { type: 'user', ...said }) : core.recordChat(chat, { type: 'user', ...said });

function standing({ plugin, chat, f }) {
  return f ? core.standing(f, plugin, chat.id)
    : `No feature is open in this chat (id ${chat.id}). A feature or a bug starts with: node "${core.slash(plugin)}/locks/step.js" start <feature|bug> <short-name> --chat ${chat.id}`;
}

function approvePlan(f, chat) {
  if (!f) return 'Nothing is approved: no feature is open in this chat.';
  const missing = [...(core.loaded(f, chat.id, 'plan') ? [] : [core.load('plan')]), ...core.planLacks(f)];
  if (missing.length) return `The plan is NOT approved, it is incomplete. Repair this, show the plan and ask again:\n${missing.join('\n')}`;
  core.record(f, { type: 'approve', what: 'plan', hash: core.planHash(f) });
  return 'The plan is approved.';
}

function acceptResult(f) {
  if (!f) return 'Nothing is accepted: no feature is open in this chat.';
  core.record(f, { type: 'approve', what: 'result' });
  if (core.accepted(f)) return 'The user has accepted the installed version. Next: the documents, then check.';
  return 'Nothing is accepted: since the last step.js work no version with changed code was installed from the copy. Offer the installation, then ask again.';
}

// The answer to one hook call: { code, out, err }, and `block` when the checker may not stop yet.
function handle(input, { root, plugin }) {
  const event = input.hook_event_name;
  try {
    root ??= core.findRoot(process.env.CLAUDE_PROJECT_DIR || input.cwd);
    const chat = core.chat(root, input.session_id);
    let f, broken;
    try {
      f = chat.feature && core.feature(root, chat.feature.dir);
    } catch (e) {
      const step = `node "${core.slash(plugin)}/locks/step.js"`;
      broken = Error(`${e.message}. This chat can go on with another feature, by a command of its own: ${step} start <feature|bug> <short-name> --chat ${chat.id}, or resume <folder name> --chat ${chat.id}. `
        + 'The user can also say "Сними замки"');
    }
    if (broken && event === 'PreToolUse' && !core.unlocked(chat) && !core.onlyStep(input, plugin)) throw broken;
    const out = EVENTS[event](input, { root, plugin, chat, f }) ?? '';
    if (broken && event !== 'PreToolUse') throw Object.assign(broken, { out });
    return { code: 0, out, err: '' };
  } catch (e) {
    const why = e.refusal ? e.message : `The lock is broken: ${e.message}. Repair it in a chat of the Projector folder.`;
    // Context would keep the checker running, so a broken lock only prints an error.
    if (event === 'SubagentStop') return e.refusal ? { code: 0, out: '', err: '', block: why } : { code: 1, out: '', err: why };
    return event === 'PreToolUse' ? { code: 2, out: '', err: why } : { code: 0, out: e.out ? `${why}\n${e.out}` : why, err: '' };
  }
}

module.exports = { handle };

if (require.main === module) {
  // An input that cannot be read throws, and hooks.json turns every failure into a refusal.
  const input = JSON.parse(fs.readFileSync(0, 'utf8'));
  const { code, out, err, block } = handle(input, { plugin: path.join(__dirname, '..') });
  if (out) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: input.hook_event_name, additionalContext: out } }));
  if (block) console.log(JSON.stringify({ decision: 'block', reason: block }));
  if (err) console.error(err);
  process.exitCode = code;
}
