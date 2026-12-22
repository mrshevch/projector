'use strict';
// The command line of the coding agent. See docs/contract.md.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const core = require('./core.js');

const USAGE = ['start <feature|bug> <name> --chat <id>', 'resume <folder name> --chat <id>', 'work [branch]', 'check', 'close [branch]', 'status',
  'With several unfinished features each command needs --chat <id>.'];

// Everything that is missing, one entry each.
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
    const log = { file: path.join(dir, 'events.jsonl'), events: [] };
    core.record(log, { type: 'start', kind, name });
    // What the user has said in this chat since its last feature belongs to this one, with its time.
    chat.events.slice(chat.events.lastIndexOf(chat.feature) + 1).filter(e => e.type === 'user').forEach(e => core.record(log, e));
    core.recordChat(chat, { type: 'feature', dir: folder });
    const f = core.feature(root, folder);
    return [`Folder: ${core.slash(dir)}`, ...saveHistory(plugin, f, 'start'), core.standing(f, plugin, chat.id)];
  },

  resume({ root, plugin, chat, lost, rest: [folder] }) {
    if (!chat) fail('resume needs --chat <id>');
    const all = core.features(root, lost), f = all.find(o => o.folder === folder) ?? fail(`no feature ${folder}, there are: ${all.map(o => o.folder).join(', ')}`);
    core.recordChat(chat, { type: 'feature', dir: folder });
    return [core.standing(f, plugin, chat.id)];
  },

  work({ root, plugin, f, rest: [branch] }) {
    const own = `${f.kind === 'bug' ? 'fix' : 'feat'}/${f.name}`;
    branch ??= own;
    if (!branch.startsWith('proto/') && !core.approved(f)) fail('the plan is not approved, or plan.md was changed since: the user says "Утверждаю план". Only proto/<name> goes before it');
    const dir = `.claude/worktrees/${f.name}${branch === own ? '' : `-${branch.replace(/\//g, '-')}`}`, copy = path.join(root, dir);
    // What is merged is over: the same name begins anew.
    const known = f.events.findLast(e => e.branch === branch && (e.type === 'work' || e.merged))?.type === 'work';
    const add = (...args) => core.git(root, ['worktree', 'add', '--quiet', ...args]);
    if (known && fs.existsSync(copy)) return [`Branch ${branch} has its copy: ${core.slash(copy)}`];
    core.git(root, ['worktree', 'prune']); // a folder that was deleted by hand is still in git's list
    let again = known;
    if (known && core.git(root, ['branch', '--list', branch])) add(copy, branch);
    else {
      core.git(root, ['fetch', '--quiet', 'origin', 'main']);
      again = known && onGitHub(root, branch);
      // --no-track: the branch must not push to main by itself.
      add('--no-track', '-b', branch, copy, `origin/${again ? branch : 'main'}`);
    }
    core.record(f, { type: 'work', branch, dir, ...(again && { again }) });
    return [`Branch ${branch}${again ? ' is back' : ''}, copy: ${core.slash(copy)}`, ...saveHistory(plugin, f, 'work')];
  },

  check({ plugin, f }) {
    const copy = core.copyOf(f) ?? fail('there is no copy: step.js work');
    const log = path.join(f.dir, 'check.log');
    fs.writeFileSync(log, '');
    const fd = fs.openSync(log, 'a');
    try {
      const seen = core.changes(copy), told = core.tells(f, seen).map(t => `Noticed: ${t}`);
      const missing = [...core.proven(f), ...core.unready(f, seen), ...personalData(copy, seen)];
      for (const [program, ...args] of [...core.programs.checks, ...unitTests(copy)]) {
        const line = [program, ...args].join(' ');
        fs.writeSync(fd, `\n$ ${line}\n`);
        const at = fs.fstatSync(fd).size;
        const r = spawnSync(program, args, { cwd: copy, stdio: ['ignore', fd, fd], windowsHide: true });
        const last = () => fs.readFileSync(log).subarray(at).toString().trimEnd().split(/\r?\n/).slice(-60);
        if (r.error || r.status !== 0) missing.push([`failed: ${line}${r.error ? ` (${r.error.message})` : ''}`, ...last()].join('\n').trimEnd());
      }
      if (core.treeOf(copy) !== seen.tree) missing.push('files changed while the check ran, Cargo.lock for example: run it again');
      fs.writeSync(fd, `\n${missing.join('\n') || 'All checks have passed.'}\n`);
      if (missing.length) fail(...missing, ...told, `The whole output of the commands: ${core.slash(log)}`);
      core.record(f, { type: 'check', tree: seen.tree });
      return ['All checks have passed on the files as they are now. Any change makes this worthless.', ...told, ...saveHistory(plugin, f, 'check')];
    } finally {
      fs.closeSync(fd);
    }
  },

  close({ root, plugin, f, rest: [branch] }) {
    branch ??= core.lastWork(f)?.branch;
    const merged = !core.answered(f, q => core.named(q, f.name), 'закрыть');
    if (merged) onlyMerged(root, f, branch);
    core.record(f, { type: 'close', branch, merged });
    return [`${merged ? `The pull request of ${branch} is merged` : 'The user gives it up'}, the feature is closed.`, ...saveHistory(plugin, f, 'close')];
  },

  status({ root, plugin, chat, f }) {
    const copies = [...new Set(f.events.filter(e => e.type === 'work' && fs.existsSync(path.resolve(root, e.dir))).map(e => `Copy: ${core.slash(path.resolve(root, e.dir))}, branch ${e.branch}`))];
    return [...core.planLacks(f), ...core.results(f).map(s => `${s.Id}, ${s.result}: ${s.Do}`), ...(copies.length ? copies : ['Copy: none']), core.standing(f, plugin, chat?.id)];
  },
};

// The feature of the chat, or the one that holds the current folder, or the only unfinished one.
function pick(root, chat, cwd, lost) {
  if (chat && !chat.feature) fail(`no feature is open in the chat ${chat.id}: start or resume one`);
  if (chat) try { return core.feature(root, chat.feature.dir); } catch (e) { fail(e.message, `the chat can go on with another feature: step.js start|resume ... --chat ${chat.id}`); }
  const all = core.features(root, lost);
  const holds = f => [f.dir, ...f.events.filter(e => e.type === 'work').map(e => path.resolve(root, e.dir))].some(dir => core.inside(dir, cwd) !== null);
  const here = all.filter(holds), open = here.length ? here : all.filter(core.isOpen);
  if (open.length !== 1) fail(open.length ? `several features, add --chat <id>: ${open.map(f => f.folder).join(', ')}` : 'no feature is unfinished: start one');
  return open[0];
}

// Whether GitHub still has the branch; if so origin/<branch> is now as it is there.
function onGitHub(root, branch) {
  try { core.git(root, ['fetch', '--quiet', 'origin', `+refs/heads/${branch}:refs/remotes/origin/${branch}`]); return true; } catch { return false; }
}

// Refuses unless the pull request of the branch is merged.
function onlyMerged(root, f, branch) {
  const no = why => fail(why, ...(own.size ? [`Its branches: ${[...own].join(', ')}. One of them: step.js close <branch>`] : []),
    `Given up: ask in the question dialog whether to close ${f.name}, with this name in the question. The answer "Закрыть" closes it as it is`);
  const own = new Set(f.events.filter(core.isWork).map(e => e.branch)), [gh, ...args] = core.programs.gh;
  if (!branch) no('there is no branch yet: step.js work');
  if (!own.has(branch)) no(`${branch} is no branch of this feature`);
  const r = spawnSync(gh, [...args, 'pr', 'view', branch, '--json', 'state'], { cwd: root, encoding: 'utf8', windowsHide: true });
  if (r.error || r.status) no(`gh pr view ${branch}: ${r.error?.message ?? r.stderr.trim()}`);
  const { state } = JSON.parse(r.stdout);
  if (state !== 'MERGED') no(`the pull request of ${branch} is ${state}, not MERGED`);
}

// Cargo runs each tests/*.rs and tests/*/main.rs as a test of its own; `cargo test --lib` leaves them out.
function unitTests(copy) {
  const tests = path.join(copy, 'tests');
  const any = fs.existsSync(tests) && fs.readdirSync(tests).some(n => n.endsWith('.rs') || fs.existsSync(path.join(tests, n, 'main.rs')));
  return any ? [core.programs.tests] : [];
}

function personalData(copy, { from, tree }) {
  const added = core.git(copy, ['diff', '--no-ext-diff', '--no-color', '--no-renames', '-U0', from, tree]).split('\n').filter(l => l.startsWith('+'));
  return core.personal(copy, [...added, ...core.git(copy, ['log', '--format=%B', `${from}..HEAD`]).split('\n')]);
}

function saveHistory(plugin, f, command) {
  const history = path.join(plugin, 'history.git');
  const git = (...args) => core.git(f.root, [`--git-dir=${history}`, `--work-tree=${f.root}`, ...args]);
  try {
    if (!fs.existsSync(history)) git('init', '--quiet');
    git('add', '-f', '-A', ...['specs', 'TODOS.md'].filter(name => fs.existsSync(path.join(f.root, name))));
    git('commit', '--quiet', '-m', `${f.name}: ${command}`);
    return [];
  } catch (e) {
    return [`Warning: the private history was not saved: ${e.message}`];
  }
}

function run(argv, { cwd, plugin }) {
  const rest = [...argv], at = rest.indexOf('--chat');
  const id = at >= 0 && rest.splice(at, 2)[1];
  const name = rest.shift(), lost = [];
  try {
    if (!Object.hasOwn(COMMANDS, name ?? '')) fail(...USAGE);
    const root = core.findRoot(process.env.CLAUDE_PROJECT_DIR || cwd);
    if (name !== 'start' && !fs.existsSync(core.featuresDir(root))) fail(`no project with features at ${core.slash(root)}: run this in the project's folder`);
    const chat = at >= 0 && core.chat(root, id);
    const f = name === 'start' || name === 'resume' ? undefined : pick(root, chat, cwd, lost);
    return { ok: true, lines: [...COMMANDS[name]({ root, plugin, chat, f, lost, rest }), ...lost] };
  } catch (e) {
    return { ok: false, lines: [...e.lines ?? [e.message], ...lost] };
  }
}

module.exports = { run, unitTests };

if (require.main === module) {
  const { ok, lines } = run(process.argv.slice(2), { cwd: process.cwd(), plugin: path.join(__dirname, '..') });
  console.log(lines.join('\n'));
  process.exitCode = ok ? 0 : 1;
}
