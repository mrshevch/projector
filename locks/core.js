'use strict';
// What lock.js and step.js share: where things lie, the event files, the shell parser, the refusals, the checks of the steps.
// The contract is docs/contract.md.
const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// ---- TrueStart

const PRODUCT = /^((src|installer|tests|\.github|\.cargo)\/.+|build\.rs|cargo\.toml|cargo\.lock|truestart\.rc|app\.manifest)$/i;
const TEXTS = /(^|\/)(agents?|claude)\.md$/i;
const PROGRAM = 'truestart';
const SETUP = /^(truestart-setup.*|unins000)$/;
// An object, so that the tests can put something fast in its place.
const programs = {
  checks: [['cargo', 'test', '--lib'], ['cargo', 'clippy', '--all-targets', '--', '-D', 'warnings'], ['cargo', 'build', '--release']],
  gh: ['C:/Program Files/GitHub CLI/gh.exe'], // not in the PATH of Git Bash on this PC
};

// ---- Paths and files

const slash = p => p.replace(/\\/g, '/');

function findRoot(from) {
  for (let dir = path.resolve(from); ; dir = path.dirname(dir)) {
    const git = path.join(dir, '.git');
    if (fs.existsSync(git)) {
      if (fs.statSync(git).isDirectory()) return dir;
      const main = /^gitdir: (.+)[\\/]\.git[\\/]worktrees[\\/]/.exec(fs.readFileSync(git, 'utf8'));
      if (main) return path.resolve(dir, main[1]);
    }
    if (dir === path.dirname(dir)) throw Error(`no git repository at ${from}`);
  }
}

// shortcut: links and 8.3 names are not followed, when a tool starts to send them use fs.realpathSync.native.
const toPath = (dir, p) => path.resolve(dir, p.replace(/^\/([a-z])(?=\/|$)/i, '$1:/').replace(/^~(?=[\\/]|$)/, () => os.homedir()));

// `file` seen from `dir`, or null if it lies outside. path.relative ignores letter case on Windows.
function inside(dir, file) {
  const rel = slash(path.relative(dir, file));
  return rel === '..' || rel.startsWith('../') || path.isAbsolute(rel) ? null : rel;
}

// The path of a product file seen from the root or from its copy, null for everything else.
function product(root, file) {
  const rel = inside(root, file)?.replace(/^\.claude\/worktrees\/[^/]+\//i, '');
  return rel && PRODUCT.test(rel) && !TEXTS.test(rel) ? rel : null;
}

// Cargo.lock is product code that cargo writes, not the coder.
const written = (copy, name) => product(copy, path.join(copy, name)) && !/^cargo\.lock$/i.test(name);

const sha = file => fs.existsSync(file) ? crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') : null;

// ---- Events

function readEvents(file) {
  const events = [];
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    if (!line.trim()) return;
    let event;
    try { event = JSON.parse(line); } catch { /* refused below */ }
    if (!event?.type) throw Error(`${file}, line ${i + 1} cannot be read`);
    events.push(event);
  });
  return events;
}

// `log` is a feature or a chat: { file, events }.
function record(log, event) {
  const full = { t: new Date().toISOString(), ...event };
  fs.appendFileSync(log.file, `${JSON.stringify(full)}\n`);
  log.events.push(full);
}

const featuresDir = root => path.join(root, 'specs', 'features');

function feature(root, folder) {
  const dir = path.join(featuresDir(root), folder), file = path.join(dir, 'events.jsonl');
  const events = readEvents(file);
  const { kind, name } = events.find(e => e.type === 'start') ?? {};
  return { root, folder, dir, file, events, kind, name };
}

const features = root => !fs.existsSync(featuresDir(root)) ? [] : fs.readdirSync(featuresDir(root))
  .filter(folder => fs.existsSync(path.join(featuresDir(root), folder, 'events.jsonl'))).map(folder => feature(root, folder));

// One chat: its own events and, in `feature`, { dir } of the feature it works on.
function chat(root, id) {
  if (!/^[\w-]+$/.test(id ?? '')) throw Error(`not the id of a chat: ${id}`);
  const file = path.join(featuresDir(root), 'chats', `${id}.jsonl`);
  const events = fs.existsSync(file) ? readEvents(file) : [];
  return { id, file, events, feature: events.findLast(e => e.type === 'feature') };
}

const unlocked = log => log.events.some(e => e.type === 'unlock');

function recordChat(log, event) {
  fs.mkdirSync(path.dirname(log.file), { recursive: true });
  record(log, event);
}

const finished = (f, step) => f.events.findLastIndex(e => (e.type === 'done' || e.type === 'skip') && e.step === step);
const current = f => STEPS.find(s => finished(f, s.id) < 0);
const approval = f => f.events.findLastIndex(e => e.type === 'approve' && e.what === 'plan');
const planHash = f => sha(path.join(f.dir, 'plan.md'));
const approved = f => approval(f) >= 0 && f.events[approval(f)].hash === planHash(f);
// A copy of proto/ is thrown away, so it is never the copy of the feature.
const lastWork = f => f.events.findLast(e => e.type === 'work' && !e.branch.startsWith('proto/'));
// Where the work on the code last began, -1 for never: a release adds none.
const since = f => f.events.findLastIndex(e => e.type === 'work' && !/^(proto|release)\//.test(e.branch));
const lastCheck = f => f.events.findLast(e => e.type === 'check')?.tree;
const copyOf = f => {
  const work = lastWork(f);
  const dir = work && path.resolve(f.root, work.dir);
  return dir && fs.existsSync(dir) ? dir : undefined;
};

// ---- git

function git(dir, args, env = process.env) {
  const r = spawnSync('git', args, { cwd: dir, env, encoding: 'utf8', maxBuffer: 1 << 30, windowsHide: true });
  if (r.error || r.status) throw Error(`git ${args.join(' ')}: ${r.error?.message ?? r.stderr.trim()}`);
  return r.stdout.trim();
}

const gitDir = copy => path.resolve(copy, fs.readFileSync(path.join(copy, '.git'), 'utf8').replace(/^gitdir: /, '').trim());

// The tree id of all files of a copy as they are now. A temporary index, so that the real one is not touched.
function treeOf(copy) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'projector-'));
  try {
    const index = path.join(tmp, 'index');
    fs.copyFileSync(path.join(gitDir(copy), 'index'), index); // git then reads only the files that changed
    const env = { ...process.env, GIT_INDEX_FILE: index };
    git(copy, ['add', '-A'], env);
    return git(copy, ['write-tree'], env);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// What the branch changes, committed or not, new files too, deleted ones not.
function changes(copy) {
  const from = git(copy, ['merge-base', 'HEAD', 'origin/main']), tree = treeOf(copy);
  const files = git(copy, ['diff', '--name-only', '-z', '--no-renames', '--diff-filter=d', from, tree]).split('\0').filter(Boolean);
  return { from, tree, files };
}

// ---- What is unfinished

// What the branch adds to the code and what it takes away, line by line.
function added(copy, { from, tree } = changes(copy)) {
  const lines = [], gone = [];
  const diff = git(copy, ['-c', 'core.quotePath=false', 'diff', '--no-ext-diff', '--no-color', '--no-renames', '--no-prefix', '-U0', from, tree]);
  // Every line of a file stands behind "+" or "-", so only git itself begins one with "diff" or "@@".
  for (const part of diff.split('\ndiff --git ')) {
    const [head, ...hunks] = part.split('\n@@ ');
    const file = /^(?:---|\+\+\+) (?!\/dev\/null)(.+?)\t?$/m.exec(head)?.[1];
    if (!file || !written(copy, file)) continue;
    for (const hunk of hunks) {
      let line = +/\+(\d+)/.exec(hunk)[1];
      for (const text of hunk.split(/\r?\n/).slice(1)) {
        if (text[0] === '+') lines.push({ file, line: line++, text: text.slice(1) });
        else if (text[0] === '-') gone.push(text.slice(1));
      }
    }
  }
  return { lines, gone };
}

// Seen by the line alone: "//" in a string opens a comment too, and the text inside a block comment is only seen on its first line or behind "*".
const comment = line => /(\/\/|\/\*|^\s*[*;]|#(?![[!])|-- |<!--).*/s.exec(line)?.[0] ?? '';
const EMPTY_BODY = /\b(todo|unimplemented)![([{]|\b(raise|throw) (new )?(\w+\.)*NotImplemented(Error|Exception)\b|\bnot (yet )?implemented\b/i;
const DISABLED = [/#\[(cfg_attr\(.*,\s*)?ignore\b/, /\bmark\.(skip(if)?|xfail)\b/, /@(unittest\.)?skip(If|Unless)?\b/, /\b(pytest\.skip|skipTest|t\.Skip(Now)?)\(/,
  /@(Disabled|Ignore)\b/, /\[Ignore[\](]/, /\bskip:\s*true\b/, /\b(it|test|describe)\.(skip|only)\.each\b/,
  /\b((it|test|describe)\.(skip|only|todo|fixme)|x(it|test|describe))\(\s*["'`]/];

// `words`: what the user must have seen to leave it.
function stub(line) {
  const note = comment(line), words = line.trim(), limit = /\bshortcut:(.*)/s.exec(note);
  if (/\b(TODO|FIXME|HACK|XXX|TBD)\b/.test(note)) return { kind: 'marker', words };
  if (EMPTY_BODY.test(line)) return { kind: 'empty body', words };
  if (DISABLED.some(r => r.test(line))) return { kind: 'disabled test', words };
  if (limit) return { kind: 'shortcut', words: limit[1].trim() };
}

// `seen`: the changes of the copy, if the caller has them already.
function unfinished(f, seen) {
  const { lines, gone } = added(copyOf(f), seen);
  const old = gone.flatMap(text => stub(text) ?? []).map(s => plain(s.words));
  // The last word of the user on a line counts.
  const leaves = said => plain(f.events.findLast(e => e.type === 'user' && e.q && plain(e.q).includes(said))?.text ?? '') === 'оставить';
  return lines.flatMap(({ file, line, text }) => {
    const { kind, words } = stub(text) ?? {};
    if (!kind) return [];
    const said = plain(words), at = old.indexOf(said), may = kind !== 'marker' && said.length >= 10;
    if (at >= 0) old.splice(at, 1); // a line that is gone excuses one that is new, so a copy of a moved line asks
    if (at >= 0 || (may && leaves(said))) return [];
    return [`${file}:${line}, ${kind}: ${words} -> finish it${may ? ', or the user answers "Оставить" to a question that holds this line' : ''}`];
  });
}

// ---- The guides

// `bare`: new folders without AGENTS.md or a CLAUDE.md that loads it. `stale`: folders where a file has changed and the guide has not.
function guides(copy, { from, tree } = changes(copy)) {
  const { dirname, join } = path.posix;
  const list = (...args) => git(copy, [...args, '--name-only', '-z']).split('\0').filter(Boolean);
  const before = list('ls-tree', '-r', from), now = list('ls-tree', '-r', tree), changed = list('diff', '--no-renames', from, tree);
  const folders = files => {
    const found = new Set();
    for (let dir of files) do found.add(dir = dirname(dir)); while (dir !== '.');
    return found;
  };
  const loads = dir => now.includes(join(dir, 'CLAUDE.md')) && /^@AGENTS\.md\s*$/m.test(git(copy, ['show', `${tree}:${join(dir, 'CLAUDE.md')}`]));
  const guide = dir => ['AGENTS.md', 'AGENT.md'].map(name => join(dir, name)).find(name => now.includes(name));
  const touched = new Set(changed.filter(name => !TEXTS.test(name) && !/(^|\/)(changelog\.md|readme[^/]*\.md|cargo\.lock)$/i.test(name)).map(dirname));
  return {
    bare: [...folders(now).difference(folders(before))].filter(dir => !now.includes(join(dir, 'AGENTS.md')) || !loads(dir)).sort(),
    stale: [...touched].filter(dir => guide(dir) && !changed.includes(guide(dir))),
  };
}

// ---- The shell line

// The commands of a shell line, each a list of words without quotes and redirections, and "(" and ")" where a subshell begins and ends.
// shortcut: a text is read, not run: variables, aliases, `cd -`, `popd`, `bash <<EOF` and scripts stay unseen, when Claude slips through that way
// for real refuse that form.
function split(text, bash) {
  text = text
    .replace(/(?<!<)<<-?\s*(['"]?)(\w+)\1(.*)\n(?:[^]*?\n)?\s*\2[ \t]*(?=[\r\n)]|$)/g, '$3') // the body of a heredoc is data
    .replace(/@(['"])\r?\n[^]*?\n\1@/g, "''"); // so is a here-string of PowerShell
  const all = [], escape = bash ? '\\' : '`';
  let words = [], word = null, dropped = false;
  const endWord = () => {
    if (word !== null && !dropped) words.push(word);
    if (word !== null) dropped = false;
    word = null;
  };
  const endCommand = () => {
    endWord();
    dropped = false;
    if (words.length) all.push(words);
    words = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "'") {
      const end = text.indexOf("'", i + 1);
      word = (word ?? '') + text.slice(i + 1, end < 0 ? undefined : end);
      i = end < 0 ? text.length : end;
    } else if (c === '"') {
      let quoted = '';
      for (i++; i < text.length && text[i] !== '"'; i++) {
        if (text[i] === escape && (!bash || '"\\$`\n'.includes(text[i + 1]))) i++;
        quoted += text[i] ?? '';
      }
      const inner = quoted.indexOf('$(');
      if (inner >= 0) all.push(['('], ...split(quoted.slice(inner + 2, quoted.lastIndexOf(')')), bash), [')']);
      word = (word ?? '') + quoted;
    } else if (c === escape) {
      i++;
      if (text[i] === '\r') i++;
      if (text[i] !== '\n') word = (word ?? '') + (text[i] ?? '');
    } else if (c === '\n' || ';|&()'.includes(c) || c === '`' || ('{}'.includes(c) && word === null)) {
      endCommand();
      if ('()'.includes(c)) all.push([c]);
    } else if (/\s/.test(c)) {
      endWord();
    } else if (c === '#' && word === null) {
      while (i + 1 < text.length && text[i + 1] !== '\n') i++;
    } else if (c === '>' || c === '<') {
      if (/^[\d*]$/.test(word)) word = null; // 2>
      endWord();
      while ('>&|'.includes(text[i + 1] ?? ' ')) i++;
      dropped = true;
    } else if (c === '{') { // HEAD^{tree}, ${NAME}
      const end = text.indexOf('}', i);
      word += text.slice(i, end < 0 ? undefined : end + 1);
      i = end < 0 ? text.length : end;
    } else if (c === '}') {
      endCommand();
    } else {
      word = (word ?? '') + c;
    }
  }
  endCommand();
  return all;
}

const BEFORE = /^(\w+=.*|if|then|else|elif|do|while|until|!|time|env|command|exec|nohup|sudo|timeout|\d+[smh]?|xargs|-.*)$/s;
const START = /^(start-process|saps|start|invoke-item|ii)$/;
const baseName = word => slash(word).split('/').pop().toLowerCase().replace(/\.(exe|cmd|bat)$/, '');

// Every command a shell line starts: { name, args, dir }, `dir` being the folder it runs in.
function commandsOf(text, bash, dir) {
  const all = [], outer = [];
  for (let words of split(text, bash)) {
    // A `cd` in ( ) ends with it.
    if (words[0] === '(') outer.push(dir);
    if (words[0] === ')') dir = outer.pop() ?? dir;
    if (/^[()]$/.test(words[0])) continue;
    while (words.length && (BEFORE.test(words[0]) || words[1] === '=')) words = words.slice(words[1] === '=' ? 2 : 1);
    if (!words.length) continue;
    const name = baseName(words[0]), args = words.slice(1);
    if (/^(cd|chdir|pushd|set-location|sl|push-location)$/.test(name)) dir = toPath(dir, args.findLast(a => !a.startsWith('-')) ?? '.');
    let inner = [];
    if (/^((ba|z|da)?sh|pwsh|powershell|cmd|eval)$/.test(name)) {
      const rest = name === 'eval' ? args : args.slice((args.findIndex(a => /^(-l?c|-command|\/\/?c)$/i.test(a)) + 1) || args.length);
      inner = [rest.length > 1 ? rest.map(a => `"${a}"`).join(' ') : rest[0] ?? ''];
    } else if (START.test(name)) {
      inner = args.filter(a => /\s/.test(a));
    }
    for (const line of inner) all.push(...commandsOf(line, /sh$|eval/.test(name) && name !== 'pwsh', dir));
    all.push({ name, args, dir });
  }
  return all;
}

// Arguments that are not options; `valued` are the options that take the next word.
function positional(args, valued) {
  const all = [];
  for (let i = 0; i < args.length; i++) {
    if (valued.test(args[i])) i++;
    else if (!args[i].startsWith('-')) all.push(args[i]);
  }
  return all;
}

function gitCall({ args, dir }) {
  let i = 0;
  for (; args[i]?.startsWith('-'); i++) {
    const at = /^(?:-C$|--git-dir(?:=|$))(.*)/s.exec(args[i]);
    if (at) dir = toPath(dir, at[1] || (args[i + 1] ?? '.'));
    if (/^(-C|-c|--git-dir|--work-tree|--namespace)$/.test(args[i])) i++;
  }
  return { sub: args[i], args: args.slice(i + 1), dir };
}

// What a `git push` sends.
function pushed(args) {
  const refs = positional(args, /^(-o|--push-option|--repo|--receive-pack|--exec)$/).slice(1);
  const targets = refs.map(r => r.replace(/^.*:/, '').replace(/^(refs\/)?heads\//, ''));
  const isTag = t => t === 'tag' || /^(refs\/)?tags\/|^v?\d+\.\d/.test(t);
  const has = re => args.some(a => re.test(a));
  const gone = has(/^(--delete|-[^-o]*d.*)$/); // what follows an "o" is its value
  return {
    forced: has(/^(--force|--force-with-lease.*|--all|--branches|--mirror|-[a-z]*f[a-z]*)$/i) || refs.some(r => r.startsWith('+')),
    main: targets.some(t => /^main$/i.test(t) || t.includes('*')),
    unnamed: (!refs.length && !has(/^--tags$/)) || targets.some(t => /^(HEAD|@|)$|\$/.test(t)),
    tag: has(/^--(tags|follow-tags)$/) || targets.some(isTag),
    // `src` is empty for a branch that is deleted.
    branches: targets.map((name, i) => ({ name, src: gone ? '' : refs[i].replace(/:[^:]*$/, '') })).filter(b => !isTag(b.name)),
  };
}

function ghCall(args) {
  const [topic, action] = positional(args, /^(-R|--repo)$/);
  const method = args.findIndex(a => /^(-X|--method)/.test(a));
  // An explicit GET turns -f and -F into the query, so it reads.
  const writes = method >= 0 ? !/(^|=|^-X)get$/i.test(/^(-X|--method)$/.test(args[method]) ? args[method + 1] : args[method])
    : args.some(a => /^(-f|-F|--field|--raw-field|--input)/.test(a));
  return { topic, action, writes: topic === 'api' && writes };
}

// The program of TrueStart a command starts, by itself or through Start-Process or cargo: its name, or undefined.
function launched({ name, args }) {
  if (name === 'cargo' && args[0] === 'run') return PROGRAM;
  return (START.test(name) ? args.map(baseName) : [name]).find(n => n === PROGRAM || SETUP.test(n));
}

// ---- The refusals

const PHRASES = new Map([['утверждаю план', 'plan'], ['устанавливай', 'install'], ['выпускай', 'release'], ['сними замки', 'unlock']]);
const phrase = text => PHRASES.get(text.trim().replace(/[.!]$/, '').trim().toLowerCase());
const strings = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];

const LOCKS = 'The locks, their settings and records (Projector, .claude/settings*, events.jsonl, review.md, specs/features/chats) are changed only by step.js, the hook or the user. '
  + 'Read them with the Read tool.';

function guarded(file, { root, plugin }) {
  const rel = inside(root, file) ?? '';
  return inside(plugin, file) !== null || /^(\.claude\/settings|specs\/features\/(chats(\/|$)|[^/]+\/review\.md$))/i.test(rel) || /[\\/]events\.jsonl$/i.test(file);
}

// shortcut: only what the text names, `rm -r specs` or a variable passes, when it happens compare the records with the private history.
function mentionsLocks(text, { plugin }) {
  const flat = slash(text.replace(/\\ /g, ' ')).replace(/\/+/g, '/').toLowerCase()
    .replace(/\bnode(\.exe)?["']?\s+(["']?)[^"'\n;|&<>]*\/locks\/step\.js\2/g, '');
  const [parent, own] = slash(plugin).toLowerCase().split('/').slice(-2);
  return [`${parent}/${own}`, `../${own}`, '.claude/settings', 'events.jsonl', 'specs/features/chats'].some(name => flat.includes(name));
}

// Whether a tool call goes on: { refuse: the reason, uses: the approvals it uses up }.
// `state`: { root, plugin, chat, f }, f being the feature of the chat or undefined.
function decide(input, state) {
  const uses = [];
  return { refuse: refusal(input, state, uses), uses };
}

// The tree of a commit, null if git cannot read it.
function treeAt(dir, commit) {
  try { return git(dir, ['rev-parse', '--verify', `${commit}^{tree}`]); } catch { return null; }
}

function refusal({ tool_name, tool_input = {}, cwd, agent_id }, state, uses) {
  const { root, plugin, chat, f } = state;
  const step = `node "${slash(plugin)}/locks/step.js"`;

  if (strings(tool_input).some(phrase)) return 'Only the user says "Утверждаю план", "Устанавливай", "Выпускай" or "Сними замки", in their own message. Ask them and wait.';

  const fileTool = /^(Edit|Write|NotebookEdit)$/.test(tool_name);
  const file = fileTool && toPath(cwd, tool_input.file_path ?? tool_input.notebook_path ?? '');
  const shell = typeof tool_input.command === 'string' && tool_input.command;
  const commands = shell ? commandsOf(shell, tool_name === 'Bash', tool_input.cwd ?? cwd) : [];

  if (fileTool && guarded(file, state)) return LOCKS;
  if (shell && mentionsLocks(shell, state)) return `${LOCKS} The one command allowed: ${step} ...`;

  const needs = (what, word, action) => {
    uses.push(what);
    const count = type => chat.events.filter(e => e.type === type && e.what === what).length;
    if (count('approve') - count('used') < uses.filter(u => u === what).length)
      return `${action} needs the user's message "${word}", one for each time. Say what will happen and ask for it.`;
  };
  for (const c of commands) {
    let no;
    if (c.name === 'claude' && /^plugins?$/.test(c.args[0])) return LOCKS;
    if (c.name === 'git') {
      const { sub, args } = gitCall(c);
      const push = sub === 'push' && pushed(args);
      if (push?.forced) return 'Never: a forced push or a push of everything. Push one branch by its name.';
      if (push?.main) return 'Never: a push to main. It is reached only through a pull request.';
      if (push?.unnamed) return 'Never: a push without a named branch, it could reach main. Write it out: git push -u origin <branch>.';
      if (push?.tag) no = needs('release', 'Выпускай', 'Publishing');
    }
    if (c.name === 'gh') {
      const { topic, action, writes } = ghCall(c.args);
      if (topic === 'pr' && action === 'merge' && c.args.some(a => a.startsWith('--admin'))) return 'Never: --admin goes past the checks. Wait until they are green.';
      if (writes) return 'Never: gh api that writes. Use the gh command made for it.';
      if ((topic === 'release' && /^(create|edit|delete|upload)$/.test(action)) || (topic === 'workflow' && action === 'run')) no = needs('release', 'Выпускай', 'Publishing');
    }
    const program = launched(c);
    if (program && (SETUP.test(program) || c.args.some(a => /--(un)?install\b/.test(a)))) no = needs('install', 'Устанавливай', 'Installing or uninstalling');
    if (no) return no;
  }

  if (unlocked(chat)) return;

  if (fileTool && product(root, file)) return codeRefusal(file, { f, step, who: agent_id || chat.id });
  for (const c of commands) {
    const { sub, args, dir } = c.name === 'git' ? gitCall(c) : {};
    const merge = c.name === 'gh' && ghCall(c.args).topic === 'pr' && ghCall(c.args).action === 'merge';
    const branches = sub === 'push' ? pushed(args).branches : [];
    if (agent_id && (c.name === 'gh' || launched(c) || sub === 'push' || (/^(commit|tag|merge|rebase|reset|checkout|switch|stash)$/.test(sub) && inside(root, dir) !== null)))
      return 'Not for an agent: commits, branches, GitHub and starting TrueStart belong to the chat, so report what is needed. Somebody else\'s code is read outside this project.';
    if (agent_id || (sub !== 'commit' && !merge && !branches.length)) continue;
    if (!f) return `No feature is open in this chat, so nothing is committed or pushed. Start or resume one: ${step} start|resume ...`;
    if (sub === 'push') {
      // shortcut: what the same line commits before the push is not seen, when that sends something unchecked refuse the two in one line. The merge looks again.
      for (const { name, src } of branches) {
        if (!src && !f.events.some(e => e.type === 'work' && e.branch === name)) return `${name} is no branch of this feature, so it is not deleted. If it has to go, the user does it.`;
        if (!src) continue;
        if ([src, name].some(n => /(^|\/)proto\//i.test(n))) return 'A prototype (proto/) is never pushed. Bring what is worth keeping into the copy of the feature.';
        const tree = treeAt(dir, src);
        if (!tree || !f.events.some(e => e.type === 'check' && e.tree === tree))
          return `No check has seen what ${src} holds. Run ${step} check --chat ${chat.id}, commit, then push in a command of its own from the copy.`;
      }
      continue;
    }
    const copy = copyOf(f);
    if (!copy) return `The feature has no copy, and a prototype is never committed: ${step} work --chat ${chat.id}`;
    if (sub === 'commit' && inside(copy, dir) === null) return `Commit in the feature's copy: git -C "${slash(copy)}" commit ...`;
    const lacks = proven(f);
    if (lacks.length) return `Not everything is proven. Repair this, then ${step} check --chat ${chat.id}\n${lacks.join('\n')}`;
    // shortcut: that the pull request is this branch is not checked, a lock starts no slow program, the end of the feature looks at the right one.
    if ((sub === 'commit' ? treeOf(copy) : git(copy, ['rev-parse', 'HEAD^{tree}'])) !== lastCheck(f))
      return `The files are not the ones that passed the last check. Run it again: ${step} check --chat ${chat.id}`;
  }
}

// `who`: the agent, or the chat itself.
function codeRefusal(file, { f, step, who }) {
  if (!f) return `No feature is open in this chat, so the code stays as it is. Start or resume one: ${step} start|resume ...`;
  const holds = dir => fs.existsSync(dir) && inside(dir, file) !== null, copy = copyOf(f);
  const own = f.events.findLast(e => e.type === 'work' && holds(path.resolve(f.root, e.dir)));
  if (!own) return `This file lies outside the copies of the feature. ${copy ? `Work in ${slash(copy)}` : `Make one: ${step} work, or before the approval ${step} work proto/<name>`}`;
  if (!own.branch.startsWith('proto/') && !approved(f))
    return 'The plan is not approved, or plan.md was changed after the approval. Show the user the plan and what changed, and ask for "Утверждаю план".';
  if (!f.events.some(e => e.type === 'ponytail' && e.agent === who)) return 'First call the Skill tool: skill "ponytail:ponytail", args "ultra". Then try again.';
}

// ---- The Markdown of a feature

const read = (f, name) => {
  const file = path.join(f.dir, name);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n') : '';
};
const blocks = text => text.split(/^(?=## )/m).filter(b => b.startsWith('## '));
const title = block => block.split('\n')[0].trim();
const section = (text, name) => (blocks(text).find(b => title(b).toLowerCase() === `## ${name.toLowerCase()}`) ?? '').replace(/^.*/, '').trim();
// `Label: value`; the value goes on until the next label, table or heading.
const field = (text, label) => (new RegExp(`^${label}:(.*(?:\\n(?!#|\\||[A-Z][\\w ]{0,30}:).*)*)`, 'm').exec(text)?.[1] ?? '').trim();
const holes = text => [...text.matchAll(/(?<!\$)\{\{[^}]*\}\}/g)].map(m => `the placeholder ${m[0]} is still there`);
const empty = (text, labels) => labels.filter(label => !field(text, label)).map(label => `"${label}:" is empty`);
// Words where a decision should be. The first two only in capitals: a text may speak of a todo list.
const HOLLOW = [/\bTBD\b|\bTODO:/g, /\b(to be (decided|determined|defined)|implement later|handle ((all|the) )*edge cases)\b/gi,
  /\b(appropriate|proper|necessary) (error handling|validation)\b/gi];
const hollow = text => [...new Set(HOLLOW.flatMap(r => text.replace(/\s+/g, ' ').match(r) ?? []))].map(words => `"${words}" decides nothing`);
const named = (text, id) => new RegExp(`(?<![\\w-])${RegExp.escape(id)}(?![\\w-])`, 'i').test(text);
const oneOf = (row, name, values) => values.includes(row[name].toLowerCase()) ? [] : [`${row.Id}: ${name} must be ${values.join(', ')}`];

// The rows under a header line, as objects. What is wrong with their form goes to `missing`.
function rows(text, header, missing = [], { id, filled = header.split('|') } = {}) {
  const names = header.split('|'), lines = text.split('\n'), found = [];
  const cells = line => line.trim().replace(/^\||(?<!\\)\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
  lines.forEach((line, i) => {
    if (cells(line).join('|').toLowerCase() !== header.toLowerCase()) return;
    for (let j = i + 2; /^\s*\|/.test(lines[j] ?? ''); j++) found.push(cells(lines[j]));
  });
  if (!found.length) missing.push(`no row in a table "${names.join(' | ')}"`);
  return found.map((row, n) => {
    const who = row[0] || `row ${n + 1}`;
    if (row.length !== names.length) missing.push(`${who}: ${row.length} cells instead of ${names.length}`);
    else if (id && !RegExp(`^${id}\\d+$`).test(row[0])) missing.push(`${who}: the id must be ${id}<number>`);
    else for (const name of filled) missing.push(...(row[names.indexOf(name)] ? holes(row[names.indexOf(name)]) : ['it is empty']).map(m => `${who}, ${name}: ${m}`));
    return Object.fromEntries(names.map((name, i) => [name, row[i] ?? '']));
  });
}

const REQUIREMENTS = 'Id|Kind|Action|Result|From', RESULTS = 'Id|Closes|Kind|Result|Evidence', BUGS = 'Id|Seen|Expected|Test|From|Tries|Status';
const requirements = f => rows(read(f, 'requirements.md'), REQUIREMENTS);
const unclosed = (f, table) => requirements(f).filter(r => !table.some(row => named(row.Closes, r.Id))).map(r => `${r.Id} is closed by no row`);
const openBugs = f => rows(read(f, 'bugs.md'), BUGS).filter(b => b.Status.toLowerCase() === 'open');
const filesIn = dir => fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.join(e.parentPath, e.name)) : [];
const later = (f, index, test) => f.events.slice(index + 1).some(test);
const isCode = e => e.type === 'code';
const plain = text => text.toLowerCase().replace(/\(recommended\)/g, '').replace(/\s+/g, ' ').trim();

// ---- The plan

const SCENARIOS = 'Id|Do|See|From', DECISIONS = 'Id|Question|Chosen|Instead of', PROOF = 'Id|Result|Evidence|Kept as';
const twice = table => [...new Set(table.map(r => r.Id).filter((id, i, all) => all.indexOf(id) !== i))].map(id => `${id} is there twice`);

// What is wrong with the form of a table of scenarios.
function malformed(text, from) {
  const wrong = [], table = rows(text, SCENARIOS, wrong, { id: 'S', filled: ['Do', 'See'] });
  return wrong.length ? wrong : table.flatMap(s => oneOf(s, 'From', from));
}

// The path of a file in the feature's folder, undefined for everything else.
function ownFile(f, name) {
  const file = path.resolve(f.dir, name.replace(/^`|`$/g, ''));
  return inside(f.dir, file) && fs.existsSync(file) && fs.statSync(file).isFile() ? file : undefined;
}

const label = (f, name) => field(read(f, 'plan.md'), name).split('\n')[0];

function planLacks(f) {
  const text = read(f, 'plan.md'), left = holes(text);
  if (left.length) return left.map(m => `plan.md: ${m}`);
  // Without the two labels: below the last heading they would fill its part.
  const part = name => section(text.replace(/^(Look|Checker):.*$/gm, ''), name);
  const bare = (...names) => names.filter(name => !part(name)).map(name => `"## ${name}" is empty`);
  const orNone = (name, found, what) => found.length || /^None: *\S/m.test(part(name)) ? [] : [`"## ${name}" needs ${what}, or the line "None: <reason>"`];
  const promises = part('Promised before').split(/^(?=- )/m).filter(i => i.startsWith('- '));
  const wrong = [], choices = rows(part('Your decisions'), DECISIONS, wrong);
  const said = f.events.filter(e => e.type === 'user').map(e => plain(e.text));
  const unsaid = r => r.Chosen && !(plain(r.Chosen) && said.some(s => s.includes(plain(r.Chosen))));
  const look = label(f, 'Look');
  return [
    ...empty(part('Goal'), ['Was', 'Will be']),
    ...(f.kind === 'bug' ? bare('Cause') : []),
    ...orNone('Promised before', promises, 'a "- " item'),
    ...promises.filter(i => !/\(source: *[^\s)]/i.test(i)).map(i => `no "(source: ...)" in "${i.split('\n')[0]}"`),
    ...malformed(part('Scenarios'), ['user', 'assumption']), ...twice(rows(part('Scenarios'), SCENARIOS)),
    ...orNone('Your decisions', choices, `a row in a table "${DECISIONS.replaceAll('|', ' | ')}"`),
    ...(choices.length ? wrong : []),
    ...choices.filter(unsaid).map(r => `${r.Id}: the user has not said "${r.Chosen}" in this feature, Chosen repeats their answer letter for letter`),
    ...bare('Decided by Claude', 'May get worse', 'Will not be'),
    ...(/^unchanged$/i.test(look) || ownFile(f, look) ? [] : [`"Look: ${look}" must be "unchanged" or a file in the feature's folder`]),
    ...(/^(yes|no, *\S.*)$/i.test(label(f, 'Checker')) ? [] : ['"Checker:" must be "yes" or "no, <reason>"']),
    ...hollow(text),
  ].map(m => `plan.md: ${m}`);
}

// ---- The proof

// Of the plan and those added later. The first one of a bug is the bug itself.
function scenarios(f) {
  const table = (file, name) => rows(section(read(f, file), name), SCENARIOS);
  return [...table('plan.md', 'Scenarios').map(s => f.kind === 'bug' && s.Id === 'S1' ? { ...s, From: 'bug' } : s), ...table('proof.md', 'Added')];
}

// What the report of the checker says: `lacks` are the scenarios without a verdict that can be read, `failed` those it saw failing.
function report(f, text) {
  const table = rows(text.replace(/[`*]/g, ''), 'Id|Verdict|Evidence|Note');
  const all = scenarios(f).map(({ Id }) => ({ Id, verdicts: table.filter(r => r.Id === Id).map(r => r.Verdict.toLowerCase()) }));
  const ids = test => all.filter(test).map(s => s.Id);
  return { lacks: ids(s => !s.verdicts.length || s.verdicts.some(v => !['pass', 'fail', 'not seen'].includes(v))), failed: ids(s => s.verdicts.includes('fail')) };
}

const lastReview = f => f.events.slice(since(f) + 1).findLast(e => e.type === 'review');
// The names of the tests that keep a scenario, `tests::opens` as `opens`; "-" is none.
const kept = row => row['Kept as'].split(',').map(name => name.split('::').pop().replace(/`/g, '').trim()).filter(name => /\w/.test(name));
const modified = file => fs.statSync(file).mtimeMs;

// What keeps the plan from being proven. It runs in the hook, so it reads files and starts no program.
function proven(f) {
  const text = read(f, 'proof.md'), added = section(text, 'Added'), all = scenarios(f), copy = copyOf(f), review = lastReview(f);
  // More than a header and its line: a table that cannot be read must not pass as an empty one.
  const missing = added.match(/^ *\|/gm)?.length > 2 ? malformed(added, ['user', 'bug', 'assumption']) : [];
  missing.push(...twice(all));
  const table = rows(section(text, 'Proof'), PROOF, missing, { filled: ['Evidence', 'Kept as'] });
  const tests = copy && [...['src', 'tests'].flatMap(dir => filesIn(path.join(copy, dir))), path.join(copy, 'docs/manual-checks.md')]
    .filter(file => fs.existsSync(file)).map(file => fs.readFileSync(file, 'utf8')).join('\n');
  for (const r of table) {
    const scenario = all.find(s => s.Id === r.Id), result = r.Result.toLowerCase(), file = ownFile(f, r.Evidence);
    if (!scenario) {
      missing.push(`"${r.Id}" is no scenario of plan.md or "## Added"`);
      continue;
    }
    missing.push(...oneOf(r, 'Result', ['pass', 'fail', 'not checked', 'left by user']));
    if (result === 'fail') missing.push(`${r.Id} fails: repair it and see it work`);
    if (result === 'pass' && r.Evidence && !file) missing.push(`${r.Id}: the evidence ${r.Evidence} is not a file in the feature's folder`);
    if (result === 'left by user' && !f.events.some(e => e.type === 'user' && named(`${e.q ?? ''}\n${e.text}`, r.Id))) missing.push(`only the user leaves ${r.Id}: ask with its id`);
    if (review?.failed.includes(r.Id) && (result === 'not checked' || (result === 'pass' && file && modified(file) <= Date.parse(review.t))))
      missing.push(`${r.Id}: the checker saw it fail, it needs evidence newer than review.md`);
    if (scenario.From.toLowerCase() === 'bug' && r['Kept as'] && !kept(r).length) missing.push(`${r.Id} is a bug: "Kept as" needs the test that keeps it`);
    if (copy) missing.push(...kept(r).filter(name => !named(tests, name)).map(name => `${r.Id}: ${name} is not found in src, tests or docs/manual-checks.md of the copy`));
  }
  missing.push(...all.filter(s => !table.some(r => r.Id === s.Id)).map(s => `${s.Id} has no row in "## Proof"`));
  return [
    ...(approved(f) ? [] : ['the plan is not approved, or plan.md was changed since: the user says "Утверждаю план"']),
    ...missing.map(m => `proof.md: ${m}`),
    ...(copy ? [] : ['there is no copy: step.js work']),
    ...(/^yes$/i.test(label(f, 'Checker')) && !review ? ['no checker has reported since the last step.js work: start a new projector:checker with its second job'] : []),
  ];
}

// What the coding agent should know before it commits. `seen`: the changes of the copy.
function tells(f, seen) {
  const copy = copyOf(f), table = rows(section(read(f, 'proof.md'), 'Proof'), PROOF), review = lastReview(f);
  const time = name => modified(path.join(copy, name)), ids = test => table.filter(test).map(r => r.Id);
  const code = Math.max(...seen.files.filter(name => written(copy, name)).map(time));
  const old = r => { const file = ownFile(f, r.Evidence); return file && modified(file) < code; };
  const readmes = f.kind === 'bug' ? [] : fs.readdirSync(copy).filter(name => /^readme.*\.md$/i.test(name) && !seen.files.includes(name));
  return [
    ['The evidence is older than the code', ids(old), 'Run them again, unless the last changes cannot touch them.'],
    ['Changed since the report of the checker', review ? seen.files.filter(name => time(name) > Date.parse(review.t)) : [], 'It has not seen this.'],
    ['Not changed', readmes, 'Right only if a reader of them learns nothing new.'],
    ['Result "not checked"', ids(r => r.Result.toLowerCase() === 'not checked'), 'Say so to the user and in the pull request.'],
    ['Not kept as a test', ids(r => !kept(r).length), 'Keep what somebody could break later.'],
  ].filter(([, names]) => names.length).map(([what, names, hint]) => `${what}: ${names.join(', ')}. ${hint}`);
}

// ---- The steps. `missing(f, text, note)` lists what the result lacks, `text` being the content of `file`;
// `user`: the user must have said something since the step before.

const STEPS = [
  { id: '1.1', name: 'promised before', chapter: '1-brainstorm', file: 'requirements.md', missing(f, text) {
    const part = section(text, 'Promised before');
    if (/^None: *\S/m.test(part)) return holes(part);
    const items = part.split(/^(?=- )/m).filter(i => i.startsWith('- '));
    return [...holes(part), ...(items.length ? [] : ['"## Promised before" needs a "- " item, or the line "None: <reason>"']),
      ...items.filter(i => !/\(source: *[^\s)]/i.test(i)).map(i => `no "(source: ...)" in "${i.split('\n')[0]}"`)];
  } },
  { id: '1.2', name: 'retelling', chapter: '1-brainstorm', file: 'requirements.md', user: true, missing(f, text) {
    const goal = section(text, 'Goal'), bug = f.kind === 'bug' ? section(text, 'Bug') : '';
    return [...holes(goal + bug), ...empty(goal, ['Was', 'Will be']), ...(f.kind === 'bug' ? empty(bug, ['Steps', 'Seen', 'Expected', 'Test', 'Evidence']) : [])];
  } },
  { id: '1.3', name: 'requirements', chapter: '1-brainstorm', file: 'requirements.md', user: true, missing(f, text) {
    const missing = [], table = rows(text, REQUIREMENTS, missing, { id: 'R' });
    if (missing.length) return missing;
    const kinds = ['functional', 'quality'], ids = table.map(r => r.Id);
    missing.push(...new Set(ids.filter((id, i) => ids.indexOf(id) !== i).map(id => `${id} is there twice`)));
    for (const r of table) missing.push(...oneOf(r, 'Kind', kinds), ...oneOf(r, 'From', ['user', 'assumption']));
    if (f.kind === 'feature' && !missing.length) missing.push(...kinds.filter(k => !table.some(r => r.Kind.toLowerCase() === k)).map(k => `no requirement of the kind ${k}`));
    return missing;
  } },
  { id: '1.4', name: 'golden path', chapter: '1-brainstorm', file: 'golden-path.md', user: true, missing(f, text) {
    const screens = blocks(text);
    return screens.length ? screens.flatMap(s => [...holes(s), ...empty(s, ['Sees', 'Does', 'Error', 'Undo'])].map(m => `${title(s)}: ${m}`)) : ['no screen, each is a "## " heading'];
  } },
  { id: '1.5', name: 'mockup', chapter: '1-brainstorm', file: 'mockups/', user: true,
    missing: f => filesIn(path.join(f.dir, 'mockups')).length < 2 ? ['at least two files, or skip the step with a reason'] : [] },
  { id: '1.6', name: 'research', chapter: '1-brainstorm', file: 'research.md', missing(f, text) {
    if (f.kind === 'bug') return ['Cause', 'Evidence'].flatMap(l => field(text, l) ? holes(field(text, l)) : [`"${l}:" is empty`]);
    const missing = ['Lower bound', 'Now'].flatMap(l => field(text, l) ? holes(field(text, l)) : [`"${l}:" is empty`]);
    const table = rows(text, 'Id|Candidate|Numbers|Basis|Source', missing);
    if (table.length < 3) missing.push('at least three candidates');
    if (table.filter(r => r.Id === 'C0').length !== 1) missing.push('one candidate must be C0, "do without it"');
    for (const r of table) {
      missing.push(...oneOf(r, 'Basis', ['measured', 'forecast']));
      if (r.Basis.toLowerCase() === 'measured' && !/\d/.test(r.Numbers)) missing.push(`${r.Id} is measured, but Numbers holds no digit`);
    }
    const similar = section(text, 'Similar projects');
    return [...missing, ...holes(similar), ...(/https?:\/\/\S/.test(similar) ? [] : ['"## Similar projects" holds no link'])];
  } },
  { id: '1.7', name: 'decisions', chapter: '1-brainstorm', file: 'decisions.md', missing(f, text) {
    const said = f.events.slice(finished(f, '1.6') + 1).filter(e => e.type === 'user').map(e => plain(e.text));
    const cards = blocks(text);
    const missing = cards.flatMap(card => {
      if (/^Not touched:/m.test(card)) return field(card, 'Not touched') ? holes(field(card, 'Not touched')) : [`${title(card)}: "Not touched:" needs a reason`];
      const lacks = [...holes(card), ...empty(card, ['Topic', 'Recommended', 'Chosen'])];
      if (rows(card, 'Option|Result|Price and risk|Basis').length < 2) lacks.push('a table "Option | Result | Price and risk | Basis" with two rows or more');
      const chosen = field(card, 'Chosen').split('\n')[0];
      if (chosen && !said.some(s => s.includes(plain(chosen)))) lacks.push(`the user has not said "${chosen}" since step 1.6`);
      return lacks.map(m => `${title(card)}: ${m}`);
    });
    const about = card => (field(card, 'Topic') || title(card)).toLowerCase();
    if (f.kind === 'feature') missing.push(...['structure', 'render', 'libraries', 'algorithms', 'practices'].filter(t => !cards.some(c => about(c).includes(t))).map(t => `no card for the topic ${t}`));
    else if (!cards.length) missing.push('at least one card');
    return missing;
  } },
  { id: '1.8', name: 'tasks', chapter: '1-brainstorm', file: 'plan.md', missing(f, text) {
    const missing = [], table = rows(text, 'Id|Change|Files|Closes|Test|After', missing, { id: 'T' });
    return [...missing, ...unclosed(f, table)];
  } },
  { id: '1.9', name: 'plan', chapter: '1-brainstorm', file: 'plan.md', missing(f, text) {
    const parts = ['Will be', 'Will not be', 'May get worse', 'Assumptions'].flatMap(name => {
      const part = section(text, name);
      return (part ? holes(part) : ['it is empty']).map(m => `"## ${name}": ${m}`);
    });
    const unnamed = requirements(f).filter(r => r.From.toLowerCase() === 'assumption' && !named(section(text, 'Assumptions'), r.Id));
    return [...stepOf('1.8').missing(f, text), ...parts, ...unnamed.map(r => `${r.Id} is an assumption and is not named under "## Assumptions"`)];
  } },
  { id: '2', name: 'code', chapter: '2-code', missing: f => [
    ...(copyOf(f) ? [] : ['there is no copy: step.js work']),
    ...(later(f, approval(f), isCode) ? [] : ['the coding agent has changed nothing since the plan was approved'])] },
  { id: '3', name: 'new tests', chapter: '2-code', file: 'results.md', missing(f, text) {
    const copy = copyOf(f), missing = [], table = rows(text, RESULTS, missing, { filled: ['Id', 'Closes', 'Kind'] });
    if (!copy) return ['there is no copy: step.js work'];
    const holding = (...places) => places.flatMap(p => filesIn(path.join(copy, p))).map(file => fs.readFileSync(file, 'utf8')).join('\n');
    const places = { code: holding('src', 'tests'), manual: `${holding('tests/manual')}\n${fs.readFileSync(path.join(copy, 'docs/manual-checks.md'), 'utf8')}` };
    for (const r of table) {
      const where = places[r.Kind.toLowerCase()];
      if (where === undefined) missing.push(...oneOf(r, 'Kind', Object.keys(places)));
      else if (r.Id && !named(where, r.Id)) missing.push(`${r.Id} is not found in ${r.Kind.toLowerCase() === 'code' ? 'src or tests' : 'docs/manual-checks.md or tests/manual'} of the copy`);
    }
    return [...missing, ...unclosed(f, table)];
  } },
  { id: '4', name: 'run', chapter: '2-code', file: 'results.md', missing(f, text) {
    const missing = [], table = rows(text, RESULTS, missing, { filled: ['Evidence'] });
    for (const r of table) {
      missing.push(...oneOf(r, 'Result', ['pass', 'fail', 'not checked']));
      const file = path.resolve(f.dir, r.Evidence.replace(/^`|`$/g, ''));
      if (/^(pass|fail)$/i.test(r.Result) && r.Evidence && !(inside(f.dir, file) && fs.existsSync(file))) missing.push(`${r.Id}: the evidence ${r.Evidence} is not a file in the feature's folder`);
    }
    return missing;
  } },
  { id: '5', name: 'bug list', chapter: '3-bugs', file: 'bugs.md', missing(f, text) {
    const missing = [], table = rows(text, BUGS, missing, { id: 'B', filled: ['Seen', 'Expected', 'Test'] });
    if (!table.length) missing.splice(0, 1, ...(/^None\.$/m.test(text) ? [] : [`${missing[0]}, or the line "None."`]));
    for (const b of table) missing.push(...oneOf(b, 'Status', ['open', 'fixed', 'left by user', 'not repeated']));
    const failed = rows(read(f, 'results.md'), RESULTS).filter(r => r.Result.toLowerCase() === 'fail');
    return [...missing, ...failed.filter(r => !table.some(b => named(b.Test, r.Id))).map(r => `the failed test ${r.Id} belongs to no bug`)];
  } },
  { id: '6', name: 'audit', chapter: '3-bugs', file: 'audit.md', missing: (f, text) => [
    ...(text.trim() ? holes(text) : ['it is empty']),
    ...(later(f, finished(f, '5'), e => e.type === 'skill' && e.skill === 'ponytail:ponytail-audit') ? [] : ['the skill ponytail:ponytail-audit has not run since step 5'])] },
  { id: '7', name: 'fix', chapter: '3-bugs', file: 'bugs.md', missing: f => later(f, finished(f, '6'), isCode) ? [] :
    openBugs(f).map(b => `${b.Id} is open, and the coding agent has changed nothing since step 6`) },
  { id: '8', name: 'check again', chapter: '3-bugs', file: 'bugs.md', missing(f, text) {
    const results = rows(read(f, 'results.md'), RESULTS);
    return rows(text, BUGS).flatMap(b => {
      const status = b.Status.toLowerCase(), tests = results.filter(r => named(b.Test, r.Id));
      if (status === 'open') return [parseInt(b.Tries) >= 3 ? `${b.Id} is open after ${b.Tries} tries: stop and show the user` : `${b.Id} is open: back to step 7`];
      if (status === 'fixed' && !(tests.length && tests.every(r => r.Result.toLowerCase() === 'pass'))) return [`${b.Id} is fixed, but its test ${b.Test} has no pass in results.md`];
      if (status === 'left by user' && !f.events.some(e => e.type === 'user' && named(`${e.q ?? ''}\n${e.text}`, b.Id))) return [`only the user leaves ${b.Id} open: ask with its id`];
      return [];
    });
  } },
  { id: '9', name: 'documents', chapter: '4-github', missing(f, text, note) {
    const copy = copyOf(f);
    if (!copy) return ['there is no copy: step.js work'];
    const { files } = changes(copy);
    return ['CHANGELOG.md', ...(f.kind === 'feature' && !note ? ['README.md', 'README.ru.md'] : [])].filter(name => !files.includes(name))
      .map(name => `${name} has not changed${name.startsWith('README') ? ', or give a reason: done 9 <reason>' : ''}`);
  } },
  { id: '10', name: 'local commit', chapter: '4-github', missing(f) {
    const copy = copyOf(f);
    if (!copy) return ['there is no copy: step.js work'];
    return [...(git(copy, ['status', '--porcelain']) ? ['something in the copy is uncommitted'] : []),
      ...(git(copy, ['rev-parse', 'HEAD^{tree}']) === lastCheck(f) ? [] : ['the commit is not what the last check has seen: check again']),
      ...['4', '8'].flatMap(id => result(f, id))];
  } },
  { id: '11', name: 'GitHub', chapter: '4-github', missing(f) {
    const branch = lastWork(f)?.branch, [gh, ...args] = programs.gh;
    const r = spawnSync(gh, [...args, 'pr', 'view', branch, '--json', 'state'], { cwd: f.root, encoding: 'utf8', windowsHide: true });
    if (r.error || r.status) return [`gh pr view ${branch}: ${r.error?.message ?? r.stderr.trim()}`];
    const { state } = JSON.parse(r.stdout);
    return state === 'MERGED' ? [] : [`the pull request of ${branch} is ${state}, not MERGED`];
  } },
  { id: '12.1', name: 'installation', chapter: '5-release', user: true, missing: () => [] },
  { id: '12.2', name: 'release', chapter: '5-release', user: true, missing: () => [] },
];
const stepOf = id => STEPS.find(s => s.id === id);

function result(f, id, note) {
  const { file, missing } = stepOf(id);
  return missing(f, file && !file.endsWith('/') ? read(f, file) : '', note).map(m => file ? `${file}: ${m}` : m);
}

// The first step before `id` that is not finished.
function gap(f, id) {
  const first = current(f), at = STEPS.findIndex(s => s.id === id);
  return first && STEPS.indexOf(first) < at ? [`first comes step ${first.id}: ${first.name}`] : [];
}

// Everything that keeps a step from being finished.
function check(f, id, note) {
  if (gap(f, id).length) return gap(f, id);
  const before = STEPS[STEPS.findIndex(s => s.id === id) - 1];
  const silent = stepOf(id).user && !later(f, finished(f, before.id), e => e.type === 'user');
  return [...result(f, id, note), ...(silent ? [`the user has said nothing since step ${before.id}: show it to them and wait for the answer`] : [])];
}

// Where a feature stands, in one line.
function standing(f, plugin, chatId) {
  const step = current(f), dir = slash(plugin);
  if (!step) return `Feature ${f.name}: all steps are finished. Something new gets a new chat.`;
  const finish = step.id === '1.9' ? 'Only the user finishes it, with the message "Утверждаю план"; what the plan still lacks says' : 'Finish it with';
  return `Feature ${f.name}, step ${step.id}: ${step.name}. Chapter: ${dir}/skills/feature/${step.chapter}.md. ${finish}: node "${dir}/locks/step.js" done ${step.id}${chatId ? ` --chat ${chatId}` : ''}`;
}

module.exports = { STEPS, TEXTS, added, approved, changes, chat, check, commandsOf, copyOf, current, decide, feature, features, featuresDir, findRoot, finished, gap, git, gitDir,
  guides, hollow, inside, lastWork, openBugs, phrase, planHash, planLacks, product, programs, proven, readEvents, record, recordChat, report,
  scenarios, sha, since, slash, standing, stepOf, stub, tells, toPath, treeOf, unfinished, unlocked };
