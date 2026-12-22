'use strict';
// The command line, and the only way to finish a step. See docs/contract.md.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const core = require('./core.js');

const USAGE = ['start <feature|bug> <name> --chat <id>', 'resume <folder name> --chat <id>', 'work [branch]', 'check', 'done <step> [reason]',
  `skip <step> <reason>      steps: ${core.STEPS.map(s => s.id).join(' ')}`, 'status', 'With several unfinished features each command needs --chat <id>.'];

// Everything that is missing, one line each.
const fail = (...lines) => { throw Object.assign(Error('refused'), { lines }); };

const COMMANDS = {
  start({ root, plugin, chat, rest: [kind, name] }) {
    if (!chat) fail('start needs --chat <id>, it stands in the line under the user\'s message');
    if (!/^(feature|bug)$/.test(kind) || !/^[a-z0-9][a-z0-9-]*$/.test(name ?? '')) fail(USAGE[0], 'name: lower-case Latin letters, digits, "-"');
    const folder = `${new Date().toLocaleDateString('sv')}-${name}`, dir = path.join(core.featuresDir(root), folder);
    if (fs.existsSync(dir)) fail(`${folder} exists: resume it, or take another name`);
    const templates = path.join(plugin, 'skills', 'feature', 'templates');
    const files = fs.readdirSync(templates).filter(n => n.endsWith('.md') && !n.endsWith('.bug.md') && !core.TEXTS.test(n));
    fs.mkdirSync(dir, { recursive: true });
    for (const file of files) {
      const own = path.join(templates, file.replace(/md$/, 'bug.md'));
      fs.copyFileSync(kind === 'bug' && fs.existsSync(own) ? own : path.join(templates, file), path.join(dir, file));
    }
    core.record({ file: path.join(dir, 'events.jsonl'), events: [] }, { type: 'start', kind, name });
    core.recordChat(chat, { type: 'feature', dir: folder });
    return [`Folder: ${core.slash(dir)}`, core.standing(core.feature(root, folder), plugin, chat.id)];
  },

  resume({ root, plugin, chat, rest: [folder] }) {
    if (!chat) fail('resume needs --chat <id>');
    const f = core.features(root).find(o => o.folder === folder) ?? fail(`no feature ${folder}, there are: ${core.features(root).map(o => o.folder).join(', ')}`);
    core.recordChat(chat, { type: 'feature', dir: folder });
    return [core.standing(f, plugin, chat.id)];
  },

  work({ root, f, rest: [branch] }) {
    if (!core.approved(f)) fail('the plan is not approved, or plan.md was changed since: the user says "Утверждаю план"');
    const own = `${f.kind === 'bug' ? 'fix' : 'feat'}/${f.name}`;
    branch ??= own;
    const dir = `.claude/worktrees/${f.name}${branch === own ? '' : `-${branch.replace(/\//g, '-')}`}`;
    core.git(root, ['fetch', '--quiet', 'origin', 'main']);
    // --no-track: the branch must not push to main by itself.
    core.git(root, ['worktree', 'add', '--quiet', '--no-track', '-b', branch, path.join(root, dir), 'origin/main']);
    core.record(f, { type: 'work', branch, dir });
    return [`Branch ${branch}, copy: ${core.slash(path.join(root, dir))}`];
  },

  check({ root, f }) {
    const copy = core.copyOf(f) ?? fail('there is no copy: step.js work');
    const log = path.join(f.dir, 'check.log');
    fs.writeFileSync(log, '');
    const fd = fs.openSync(log, 'a');
    try {
      const { from, tree, files } = core.changes(copy);
      const missing = [...pastTheAgent(root, f, copy, files)];
      for (const [program, ...args] of [...core.programs.checks, ...unitTests(copy)]) {
        const line = [program, ...args].join(' ');
        fs.writeSync(fd, `\n$ ${line}\n`);
        const r = spawnSync(program, args, { cwd: copy, stdio: ['ignore', fd, fd], windowsHide: true });
        if (r.error || r.status !== 0) missing.push(`failed: ${line}${r.error ? ` (${r.error.message})` : ''}`);
      }
      missing.push(...personalData(copy, from, tree));
      if (core.treeOf(copy) !== tree) missing.push('files changed while the check ran, Cargo.lock for example: run it again');
      fs.writeSync(fd, `\n${missing.join('\n') || 'All checks have passed.'}\n`);
      if (missing.length) fail(...missing, `Everything it printed: ${core.slash(log)}`);
      core.record(f, { type: 'check', tree });
      return ['All checks have passed on the files as they are now. Any change makes this worthless.'];
    } finally {
      fs.closeSync(fd);
    }
  },

  done({ plugin, chat, f, rest: [id, ...why] }) {
    if (!core.stepOf(id)) fail(...USAGE);
    const note = why.join(' '), missing = core.check(f, id, note);
    if (id === '1.9') missing.push('only the user finishes this step, with the message "Утверждаю план"');
    if (missing.length) fail(...missing);
    core.record(f, { type: 'done', step: id, ...(note && { note }) });
    return [`Step ${id} is finished.`, ...saveHistory(plugin, f, id), core.standing(f, plugin, chat?.id)];
  },

  skip({ plugin, chat, f, rest: [id, ...why] }) {
    const may = f.kind === 'bug' ? ['1.4', '1.5'] : ['1.5'];
    if (!may.includes(id)) fail(`a ${f.kind} may skip only ${may.join(' and ')}`);
    if (!why.length) fail('a skipped step needs a reason: skip <step> <reason>');
    if (core.gap(f, id).length) fail(...core.gap(f, id));
    core.record(f, { type: 'skip', step: id, note: why.join(' ') });
    return [`Step ${id} is skipped.`, core.standing(f, plugin, chat?.id)];
  },

  status({ plugin, chat, f }) {
    const steps = core.STEPS.map(s => {
      const last = f.events[core.finished(f, s.id)];
      return `${{ done: '[x]', skip: '[-]' }[last?.type] ?? '[ ]'} ${s.id} ${s.name}${last?.note ? ` (${last.note})` : ''}`;
    });
    const copy = core.copyOf(f);
    return [...steps, copy ? `Copy: ${core.slash(copy)}, branch ${core.lastWork(f).branch}` : 'Copy: none',
      ...core.openBugs(f).filter(b => !b.Seen.includes('{{')).map(b => `Open bug ${b.Id}: ${b.Seen} (tries: ${b.Tries})`), core.standing(f, plugin, chat?.id)];
  },
};

// The feature of the chat, or the one that holds the current folder, or the only unfinished one.
function pick(root, chat, cwd) {
  if (chat) return chat.feature ? core.feature(root, chat.feature.dir) : fail(`no feature is open in the chat ${chat.id}: start or resume one`);
  const all = core.features(root);
  const holds = f => [f.dir, ...f.events.filter(e => e.type === 'work').map(e => path.resolve(root, e.dir))].some(dir => core.inside(dir, cwd) !== null);
  const here = all.filter(holds), open = here.length ? here : all.filter(core.current);
  if (open.length !== 1) fail(open.length ? `several features, add --chat <id>: ${open.map(f => f.folder).join(', ')}` : 'no feature is unfinished: start one');
  return open[0];
}

function pastTheAgent(root, f, copy, files) {
  return files.filter(name => core.product(root, path.join(copy, name)) && !/^cargo\.lock$/i.test(name))
    .filter(name => f.events.findLast(e => e.type === 'code' && e.file.toLowerCase() === name.toLowerCase())?.sha !== core.sha(path.join(copy, name)))
    .map(name => `changed past the coding agent: ${name}`);
}

// Cargo runs each tests/*.rs and tests/*/main.rs as a test of its own; `cargo test --lib` leaves them out.
function unitTests(copy) {
  const tests = path.join(copy, 'tests');
  const any = fs.existsSync(tests) && fs.readdirSync(tests).some(n => n.endsWith('.rs') || fs.existsSync(path.join(tests, n, 'main.rs')));
  return any ? [['cargo', 'test', '--test', '*']] : [];
}

function personalData(copy, from, tree) {
  const added = core.git(copy, ['diff', '--no-ext-diff', '--no-color', '--no-renames', '-U0', from, tree]).split('\n').filter(l => l.startsWith('+'));
  const lines = [...added, ...core.git(copy, ['log', '--format=%B', `${from}..HEAD`]).split('\n')];
  const secrets = [['the account name', os.userInfo().username], ['the home folder', os.homedir()], ['the home folder', core.slash(os.homedir())],
    ['the e-mail', core.git(copy, ['config', '--global', '--get', '--default', '', 'user.email'])]];
  return secrets.filter(([, text]) => text)
    .flatMap(([what, text]) => lines.filter(l => l.toLowerCase().includes(text.toLowerCase())).map(l => `personal data, ${what}: ${l.slice(0, 160)}`));
}

function saveHistory(plugin, f, id) {
  const history = path.join(plugin, 'history.git');
  const git = (...args) => core.git(f.root, [`--git-dir=${history}`, `--work-tree=${f.root}`, ...args]);
  try {
    if (!fs.existsSync(history)) git('init', '--quiet');
    git('add', '-f', '-A', ...['specs', 'TODOS.md'].filter(name => fs.existsSync(path.join(f.root, name))));
    git('commit', '--quiet', '-m', `${f.name}: step ${id}`);
    return [];
  } catch (e) {
    return [`Warning: the private history was not saved: ${e.message}`];
  }
}

function run(argv, { cwd, plugin }) {
  const rest = [...argv], at = rest.indexOf('--chat');
  const id = at >= 0 && rest.splice(at, 2)[1];
  const name = rest.shift();
  try {
    if (!Object.hasOwn(COMMANDS, name ?? '')) fail(...USAGE);
    const root = core.findRoot(process.env.CLAUDE_PROJECT_DIR || cwd);
    const chat = at >= 0 && core.chat(root, id);
    const f = name === 'start' || name === 'resume' ? undefined : pick(root, chat, cwd);
    return { ok: true, lines: COMMANDS[name]({ root, plugin, chat, f, rest }) };
  } catch (e) {
    return { ok: false, lines: e.lines ?? [e.message] };
  }
}

module.exports = { run, unitTests };

if (require.main === module) {
  const { ok, lines } = run(process.argv.slice(2), { cwd: process.cwd(), plugin: path.join(__dirname, '..') });
  console.log(lines.join('\n'));
  process.exitCode = ok ? 0 : 1;
}
