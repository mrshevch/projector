'use strict';
// The command line of the coding agent. See docs/contract.md.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const core = require('./core.js');
const { FIELDS, draftOf, lacks, matches, profileOf, recordFile, writeWhole } = require('./profile.js');

const USAGE = ['profile --chat <id>', 'start <feature|bug> <name> --chat <id>', 'resume <folder name> --chat <id>', 'work [branch]', 'check', 'close [branch]', 'status',
  'With several unfinished features each command needs --chat <id>.'];

// Everything that is missing, one entry each.
const fail = (...lines) => { throw Object.assign(Error('refused'), { lines }); };

const COMMANDS = {
  // Looks at the draft and tries its checks. The user approves it, the hook then takes over exactly what was tried here.
  profile({ root, chat }) {
    if (!chat) fail('profile needs --chat <id>: only this chat can then have it approved');
    const tried = recordFile(root, 'tried.json');
    fs.rmSync(tried, { force: true }); // what fails now is no longer the last one tried
    const { hash, draft } = draftOf(root), wrong = lacks(draft);
    if (wrong.length) fail(...wrong.map(w => `specs/project.json: ${w}`));
    const refs = core.git(root, ['for-each-ref', '--format=%(refname)']).split('\n');
    if (!refs.some(ref => ref.startsWith('refs/heads/'))) fail('there is no commit yet: a copy cannot be made from nothing. Propose the first one to the user');
    const lost = [`refs/heads/${draft.main}`, ...(draft.remote === 'github' ? [`refs/remotes/origin/${draft.main}`] : [])].filter(ref => !refs.includes(ref));
    if (lost.length) fail(...lost.map(ref => `the branch ${ref.replace(/^refs\/(heads|remotes)\//, '')} does not exist: "main" names the main branch, with "remote": "github" it is on origin too`));
    exclude(root);

    const f = chat.feature && core.feature(root, chat.feature.dir), dir = (f && core.copyOf(f)) ?? root;
    // --branch: a first line that core.git may trim.
    const loose = () => core.git(dir, ['status', '--branch', '--porcelain', '-z', '-uall', '--no-renames']).split('\0'), before = loose();
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'projector-')), fd = fs.openSync(path.join(tmp, 'log'), 'a+');
    let results;
    try { results = draft.checks.map(line => runCheck(line, dir, fd)); } finally {
      fs.closeSync(fd);
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    const output = results.flatMap(({ failed, line, printed }) => [`${failed ? 'failed' : 'passed'}: ${line}`, ...printed.slice(-15)]);
    if (results.some(r => r.failed)) fail(...output, 'Nothing can be approved until every check passes: repair the project, or the draft where it is wrong');
    const files = core.git(dir, ['ls-files', '-z', '-c', '-o', '--exclude-standard']).split('\0');
    const none = ['free', 'generated', 'beside', 'tests', 'documents'].flatMap(name => draft[name].filter(p => !files.some(file => matches([p], file))).map(p => `${name}: ${p}`));
    const read = file => fs.readFileSync(path.join(dir, file), 'utf8'), there = files.filter(file => file && fs.existsSync(path.join(dir, file)));
    const bare = [...core.foldersOf(there.filter(file => !matches(draft.generated, file)))].filter(core.unguided(there, read)).sort();
    const count = (text, letters) => text.match(letters)?.length ?? 0;
    const foreign = there.filter(file => /\.md$/i.test(file) && !/(^|[./])ru[./]/i.test(file)).filter(file => { const text = read(file); return count(text, /\p{Script=Cyrillic}/gu) > count(text, /[a-z]/gi); });
    const left = loose().filter(line => !before.includes(line)).map(line => line.slice(3));
    writeWhole(tried, { t: new Date().toISOString(), hash, chat: chat.id });
    return ['| Field | Value |', '|---|---|', ...Object.keys(FIELDS).map(name => `| ${name} | ${[draft[name]].flat().filter(Boolean).map(v => `\`${v}\``).join(', ') || '-'} |`), '',
      `Tried in ${core.slash(dir)}`, ...output,
      ...(none.length ? [`Noticed: no file fits ${none.join(', ')}`] : []),
      ...(bare.length ? [`Noticed: no AGENTS.md, or no CLAUDE.md with the line "@AGENTS.md", in: ${bare.join(', ')}`] : []),
      ...(foreign.length ? [`Noticed: not in English: ${foreign.join(', ')}`] : []),
      ...(left.length ? [`Noticed: the checks left or changed files that git does not ignore, with them step.js check can never pass: ${left.join(', ')}`] : []),
      'Show the user the table and what the checks printed, and name a check that ran no test. It holds when the user says "Утверждаю профиль" in this chat; a change of the draft has to be tried again.'];
  },

  start({ root, plugin, chat, rest: [kind, name] }) {
    if (!chat) fail('start needs --chat <id>, it stands in the line under the user\'s message');
    if (!/^(feature|bug)$/.test(kind) || !/^[a-z0-9][a-z0-9-]*$/.test(name ?? '')) fail(USAGE[1], 'name: lower-case Latin letters, digits, "-"');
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
      const profile = profileOf(root), github = profile.remote === 'github';
      if (github) core.git(root, ['fetch', '--quiet', 'origin', profile.main]);
      again = known && github && onGitHub(root, branch);
      // --no-track: the branch must not push to the main one by itself.
      add('--no-track', '-b', branch, copy, again ? `origin/${branch}` : core.baseOf(profile));
    }
    core.record(f, { type: 'work', branch, dir, ...(again && { again }) });
    return [`Branch ${branch}${again ? ' is back' : ''}, copy: ${core.slash(copy)}`, ...saveHistory(plugin, f, 'work')];
  },

  check({ plugin, f }) {
    const copy = core.copyOf(f) ?? fail('there is no copy: step.js work');
    const log = path.join(f.dir, 'check.log'), profile = profileOf(f.root);
    fs.writeFileSync(log, '');
    const fd = fs.openSync(log, 'a+');
    try {
      const seen = core.changes(copy), told = core.tells(f, seen).map(t => `Noticed: ${t}`);
      const missing = [...core.proven(f), ...core.unready(f, seen), ...(profile.remote === 'github' ? personalData(copy, seen) : [])];
      for (const { failed, line, printed } of profile.checks.map(line => runCheck(line, copy, fd))) if (failed) missing.push([`failed: ${line}`, ...printed.slice(-60)].join('\n').trimEnd());
      if (core.treeOf(copy) !== seen.tree) missing.push('files changed while the check ran, one that a tool writes for example: run it again');
      if (profileOf(f.root).t !== profile.t) missing.push('the profile was approved anew while the check ran: run it again');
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
    return [`${merged ? `${branch} is merged` : 'The user gives it up'}, the feature is closed.`, ...saveHistory(plugin, f, 'close')];
  },

  status({ root, plugin, chat, f }) {
    const { trial } = profileOf(root), copies = [...new Set(f.events.filter(e => e.type === 'work' && fs.existsSync(path.resolve(root, e.dir))).map(e => `Copy: ${core.slash(path.resolve(root, e.dir))}, branch ${e.branch}`))];
    return [...core.planLacks(f), ...core.results(f).map(s => `${s.Id}, ${s.result}: ${s.Do}`), ...(copies.length ? copies : ['Copy: none']), ...(trial ? [`Trial build: ${trial}`] : []), core.standing(f, plugin, chat?.id)];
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

// Refuses unless the branch is merged: GitHub says so of its pull request, without GitHub the main branch holds it.
function onlyMerged(root, f, branch) {
  const no = why => fail(why, ...(own.size ? [`Its branches: ${[...own].join(', ')}. One of them: step.js close <branch>`] : []),
    `Given up: ask in the question dialog whether to close ${f.name}, with this name in the question. The answer "Закрыть" closes it as it is`);
  const own = new Set(f.events.filter(core.isWork).map(e => e.branch)), [gh, ...args] = core.programs.gh;
  if (!branch) no('there is no branch yet: step.js work');
  if (!own.has(branch)) no(`${branch} is no branch of this feature`);
  const { remote, main } = profileOf(root);
  if (remote === 'none') {
    if (!core.git(root, ['branch', '--list', branch])) no(`the branch ${branch} is gone, so nobody can see whether ${main} holds it: close comes before it is deleted`);
    const [tip, tree] = core.git(root, ['rev-parse', `refs/heads/${branch}`, `refs/heads/${branch}^{tree}`]).split('\n');
    if (core.git(root, ['merge-base', tip, `refs/heads/${main}`]) !== tip) no(`${branch} is not in ${main}: git merge --ff-only ${branch}`);
    if (!f.events.some(e => e.type === 'check' && e.tree === tree)) no(`No check has seen what ${branch} holds`);
    return;
  }
  const r = spawnSync(gh, [...args, 'pr', 'view', branch, '--json', 'state'], { cwd: root, encoding: 'utf8', windowsHide: true });
  if (r.error || r.status) no(`gh pr view ${branch}: ${r.error?.message ?? r.stderr.trim()}`);
  const { state } = JSON.parse(r.stdout);
  if (state !== 'MERGED') no(`the pull request of ${branch} is ${state}, not MERGED`);
}

// One command of the profile through the shell. What it prints goes to the open file `fd`.
function runCheck(line, cwd, fd) {
  fs.writeSync(fd, `\n$ ${line}\n`);
  const at = fs.fstatSync(fd).size, r = spawnSync(line, { shell: true, cwd, stdio: ['ignore', fd, fd], windowsHide: true });
  const text = Buffer.alloc(fs.fstatSync(fd).size - at);
  fs.readSync(fd, text, 0, text.length, at);
  return { failed: Boolean(r.error) || r.status !== 0, line, printed: [...(r.error ? [r.error.message] : []), ...text.toString().trimEnd().split(/\r?\n/)] };
}

// The project's own .gitignore stays the user's: what the workflow makes is ignored on this PC only.
function exclude(root) {
  const file = path.join(root, '.git', 'info', 'exclude'), text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '', lines = text.split(/\r?\n/);
  const more = ['/specs/features/', '/specs/project.json', '/.claude/worktrees/'].filter(line => !lines.includes(line));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (more.length) fs.appendFileSync(file, `${text && !text.endsWith('\n') ? '\n' : ''}${more.join('\n')}\n`);
}

function personalData(copy, { from, tree }) {
  const added = core.git(copy, ['diff', '--no-ext-diff', '--no-color', '--no-renames', '-U0', from, tree]).split('\n').filter(l => l.startsWith('+'));
  return core.personal(copy, [...added, ...core.git(copy, ['log', '--format=%B', `${from}..HEAD`]).split('\n')]);
}

function saveHistory(plugin, f, command) {
  const history = path.join(plugin, 'history', `${f.root.replace(/[:\\/]/g, '-')}.git`);
  const git = (...args) => core.git(f.root, [`--git-dir=${history}`, `--work-tree=${f.root}`, ...args]);
  try {
    fs.mkdirSync(path.dirname(history), { recursive: true });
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
    if (root === null) fail(`no git at ${core.slash(cwd)}, and a project needs it: propose git init to the user, the skill projector:connect says how to begin`);
    if (name !== 'profile' && !core.connected(root)) fail(`no project with features at ${core.slash(root)}: run this in the project's folder, or connect this one first with the skill projector:connect`);
    if (!/^(profile|start)$/.test(name) && !fs.existsSync(core.featuresDir(root))) fail(`no project with features at ${core.slash(root)}: run this in the project's folder`);
    const chat = at >= 0 && core.chat(root, id);
    const f = /^(profile|start|resume)$/.test(name) ? undefined : pick(root, chat, cwd, lost);
    return { ok: true, lines: [...COMMANDS[name]({ root, plugin, chat, f, lost, rest }), ...lost] };
  } catch (e) {
    return { ok: false, lines: [...e.lines ?? [e.message], ...lost] };
  }
}

module.exports = { run };

if (require.main === module) {
  const { ok, lines } = run(process.argv.slice(2), { cwd: process.cwd(), plugin: path.join(__dirname, '..') });
  console.log(lines.join('\n'));
  process.exitCode = ok ? 0 : 1;
}
