'use strict';
// What lock.js and step.js share: where things lie, the event files, the shell parser, the refusals, the plan and the proof.
// The contract is docs/contract.md.
const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { BEFORE, START, baseName, connected, hits, matches, profileOf, recordFile, slash } = require('./profile.js');

// No code in any project. What else is none stands in the profile and in .gitignore.
const FREE = /\.md$|(^|\/)\.git(ignore|attributes)$|^\.claude\/|^specs\/(features\/|project\.json$)/i;
const TEXTS = /(^|\/)(agents?|claude)\.md$/i;
// An object, so that the tests can put something fast in its place.
const programs = {
  gh: ['C:/Program Files/GitHub CLI/gh.exe'], // not in the PATH of Git Bash on this PC
};

// ---- Paths and files

// The main checkout, null without git. An error while looking is no answer.
function findRoot(from) {
  for (let dir = path.resolve(from); ; dir = path.dirname(dir)) {
    const git = path.join(dir, '.git'), found = fs.statSync(git, { throwIfNoEntry: false });
    if (found?.isDirectory()) return dir;
    if (found) {
      const text = fs.readFileSync(git, 'utf8'), main = /^gitdir: (.+)[\\/]\.git[\\/]worktrees[\\/]/.exec(text);
      if (main) return path.resolve(dir, main[1]);
      if (!text.startsWith('gitdir: ')) throw Error(`${git} cannot be read`); // a submodule belongs to the project around it
    }
    if (dir === path.dirname(dir)) return null;
  }
}

// shortcut: links and 8.3 names are not followed, when a tool starts to send them use fs.realpathSync.native.
const toPath = (dir, p) => path.resolve(dir, p.replace(/^\/([a-z])(?=\/|$)/i, '$1:/').replace(/^~(?=[\\/]|$)/, () => os.homedir()));

// `file` seen from `dir`, or null if it lies outside. path.relative ignores letter case on Windows.
function inside(dir, file) {
  const rel = slash(path.relative(dir, file));
  return rel === '..' || rel.startsWith('../') || path.isAbsolute(rel) ? null : rel;
}

const isCode = (profile, name) => !FREE.test(name) && !matches(profile.free, name);
// Code that tools write asks for no agent, no guide and no test.
const written = (profile, name) => isCode(profile, name) && !matches(profile.generated, name);

// The path of a product file seen from the root or from its copy, null for everything else.
function product(root, file) {
  const rel = inside(root, file)?.replace(/^\.claude\/worktrees\/[^/]+\//i, '');
  return rel && isCode(profileOf(root), rel) ? rel : null;
}

// Whether git ignores the file, asked in the copy it lies in: from the root every file of a copy looks ignored. An error of git is no yes.
function ignored(root, file) {
  const copy = /^\.claude\/worktrees\/[^/]+(?=\/)/i.exec(inside(root, file)), dir = path.join(root, copy?.[0] ?? '');
  return fs.existsSync(path.join(dir, '.git')) && spawnSync('git', ['check-ignore', '-q', '--', file], { cwd: dir, windowsHide: true }).status === 0;
}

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
  const full = JSON.parse(JSON.stringify({ t: new Date().toISOString(), ...event }, (_, value) => typeof value === 'string' ? hide(value) : value));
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

// A broken one is left out and named in `lost`, so that it does not stop the others.
const features = (root, lost) => !fs.existsSync(featuresDir(root)) ? [] : fs.readdirSync(featuresDir(root))
  .filter(folder => fs.existsSync(path.join(featuresDir(root), folder, 'events.jsonl'))).flatMap(folder => {
    try { return feature(root, folder); } catch (e) { lost.push(`Left out, this feature is broken: ${e.message}`); return []; }
  });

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

const approval = f => f.events.findLastIndex(e => e.type === 'approve' && e.what === 'plan');
const planHash = f => sha(path.join(f.dir, 'plan.md'));
const approved = f => approval(f) >= 0 && f.events[approval(f)].hash === planHash(f);
// A copy of proto/ is thrown away, so it is never the copy of the feature.
const isWork = e => e.type === 'work' && !e.branch.startsWith('proto/');
const lastWork = f => f.events.findLast(isWork);
const isOpen = f => f.events.findLast(e => e.type === 'close' || isWork(e))?.type !== 'close';
// Where the work on the code last began, -1 for never: a release adds none, a removed copy that came back goes on.
const since = f => f.events.findLastIndex(e => e.type === 'work' && !e.again && !/^(proto|release)\//.test(e.branch));
const latest = (f, type) => f.events.slice(since(f) + 1).findLast(e => e.type === type);
// The code the user has accepted with their last "Принимаю".
const accepted = f => f.events.slice(since(f) + 1).findLast(e => e.type === 'approve' && e.what === 'result')?.code;
// A check with an older profile may have run other commands.
const lastCheck = f => f.events.findLast(e => e.type === 'check' && Date.parse(e.t) >= Date.parse(profileOf(f.root).t))?.tree;
// The last work whose copy still exists.
const currentWork = f => f.events.findLast(e => isWork(e) && fs.existsSync(path.resolve(f.root, e.dir)));
const copyOf = f => {
  const work = currentWork(f);
  return work && path.resolve(f.root, work.dir);
};
// Whether the user's last answer to a question that fits is exactly this word, given in small letters.
const answered = (f, fits, word) => plain(f.events.findLast(e => e.type === 'user' && e.q && fits(e.q))?.text ?? '') === word;

// ---- git

function git(dir, args, env = process.env) {
  const r = spawnSync('git', args, { cwd: dir, env, encoding: 'utf8', maxBuffer: 1 << 30, windowsHide: true });
  if (r.error || r.status) throw Error(`git ${args.join(' ')}: ${r.error?.message ?? r.stderr.trim()}`);
  return r.stdout.trim();
}

const profileIn = copy => profileOf(findRoot(copy));
// Where a branch begins and what it is compared with.
const baseOf = ({ remote, main }) => remote === 'github' ? `origin/${main}` : `refs/heads/${main}`;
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
  // With several commits git takes the base of the first one and of a merge of the others: so it sees the merge that is under way as made.
  const merging = fs.existsSync(path.join(gitDir(copy), 'MERGE_HEAD')) ? ['MERGE_HEAD'] : [];
  const from = git(copy, ['merge-base', baseOf(profileIn(copy)), 'HEAD', ...merging]), tree = treeOf(copy);
  const files = git(copy, ['diff', '--name-only', '-z', '--no-renames', '--diff-filter=d', from, tree]).split('\0').filter(Boolean);
  return { from, tree, files };
}

// The changed code of the program itself as one hash, null if there is none. A new test changes nothing the user could try.
function programCode(copy, { from, tree } = changes(copy)) {
  const raw = git(copy, ['diff', '--raw', '-z', '--no-abbrev', '--no-renames', from, tree]).split('\0'), files = [], profile = profileIn(copy);
  for (let i = 0; i + 1 < raw.length; i += 2) if (written(profile, raw[i + 1]) && !matches(profile.beside, raw[i + 1])) files.push(`${raw[i].split(' ')[3]} ${raw[i + 1]}`);
  return files.length ? crypto.createHash('sha256').update(files.join('\n')).digest('hex') : null;
}

// ---- Personal data

// The lines that would tell the world who the user is.
function personal(dir, lines) {
  const secrets = [['the account name', os.userInfo().username], ['the home folder', os.homedir()], ['the home folder', slash(os.homedir())],
    ['the e-mail', git(dir, ['config', '--global', '--get', '--default', '', 'user.email'])]];
  return secrets.filter(([, text]) => text)
    .flatMap(([what, text]) => lines.filter(l => l.toLowerCase().includes(text.toLowerCase())).map(l => `personal data, ${what}: ${hide(l).slice(0, 160)}`));
}

// ---- Keys and passwords

// All with "g" for `hide`.
const KEYS = [['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY(?: BLOCK)?-----(?:[^]{0,20000}?-----END [A-Z ]*PRIVATE KEY(?: BLOCK)?-----|(?:(?:\s|\\[rn])+[A-Za-z0-9+/=]{20,})*)/g], ['a password in an address', /\b\w+:\/\/[^\s:/@]*:[^\s:/@{}$<]{6,}@[\w.-]+/g],
  ...[/\bA[KS]IA[0-9A-Z]{16}\b/g, /\bgh[pousr]_[A-Za-z0-9]{36,}/g, /\bgithub_pat_\w{60,}/g, /\bglpat-[\w-]{20,}/g, /\bxox[abprs]-[\w-]{20,}/g, /\b[rs]k_live_\w{20,}/g, /\bAIza[\w-]{35,}/g, /\bnpm_[A-Za-z0-9]{36,}/g, /\bpypi-AgE[\w-]{50,}/g,
    /\bsk-(?:(?:proj|ant|svcacct|admin)-[\w-]{40,}|[A-Za-z0-9]{40,})/g, /\b\d{8,10}:AA[\w-]{33,}/g, /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{20,}/g].map(form => ['a key', form])];
// A name that says "secret", perhaps a type, and a value: in quotes all of it, without them no type, call, index or `a.b`. The value counts when it holds a letter and a digit.
const NAMED = new RegExp(/(?:password|passwd|secret|api_?key|access_?key|auth_?token)\w{0,40}\\?["']?[ \t]*(?:=>|:=|={1,3}|:|:[\w \t.:<>[\]&'|?]{1,40}=)[ \t]*/.source
  + /(?:[a-z]{0,2}\\?["'`](?![${<])([^\s"'`]{10,2000})["'`]|(?!\$|[\w$]+(?:\??\.[\w$]+)+(?:[\s,;)}]|$))([^\s"'`,;(){}<>[\]]{10,2000})(?=[\s"'`,;)}\]]|$)(?![ \t]*=))/.source, 'gi');
const mixed = value => /[a-z]/i.test(value) && /\d/.test(value);

// What the line gives away, undefined for nothing.
// shortcut: known forms and names only, a password in a sentence is not seen; add the form when one slips through.
const secret = line => KEYS.find(([, form]) => line.search(form) >= 0)?.[0] ?? ([...line.matchAll(NAMED)].some(([, quoted, bare]) => mixed(quoted ?? bare)) ? 'a password or key by its name' : undefined);
// For whatever a lock prints or writes down.
const hide = text => KEYS.reduce((t, [, form]) => t.replace(form, '[secret]'), text).replace(NAMED, (all, quoted, bare) => mixed(quoted ?? bare) ? all.replace(quoted ?? bare, () => '[secret]') : all);

// So many lines around a change show the first and last line of a private key of which only the middle is new.
const AROUND = '-U120';
// The commits of a range, each { hash, tree, message, patch }, with one call of git: two take the hook too long. Of a merge only what it holds beyond its two sides.
function commits(dir, range) {
  const mark = crypto.randomBytes(16).toString('hex'); // no file can hold it
  const [, ...parts] = git(dir, ['-c', 'core.quotePath=false', 'log', '-p', AROUND, '--diff-merges=remerge', '--no-ext-diff', '--no-textconv', '--no-color', '--no-renames', '--no-prefix', `--format=${mark}%h %T%n%B${mark}`, range]).split(mark);
  return Array.from({ length: parts.length / 2 }, (_, i) => { const [, hash, tree, message] = /^(\w+) (\w+)\n([^]*)$/.exec(parts[2 * i]); return { hash, tree, message, patch: parts[2 * i + 1] }; });
}
// All the branch changes, committed or not, as if it were one commit without a name.
const uncommitted = (copy, { from, tree }) => ({ message: '', patch: diff(copy, from, tree, AROUND) });

// The keys and passwords the commits add, but those of which the user says that they are none. Never the line itself: what is printed stays in the chat.
function leaks(f, all) {
  const places = all.flatMap(({ hash, message, patch }) => [...message.split('\n').map(text => ({ where: `commit ${hash}, its message`, text, added: true, source: hash })),
    ...patched(patch).filter(l => l.line).map(({ file, line, text, around }) => ({ where: `${hash ? `commit ${hash}, ` : ''}${file}:${line}`, text, added: !around, source: `${hash} ${file}` }))]);
  const found = places.flatMap(({ text, added, source }, i) => {
    const what = secret(text);
    let block = [places[i]];
    if (what === 'a private key') { // its first line is the same in every such file, so all of them count
      const rest = places.slice(i, i + 200).filter(p => p.source === source), end = rest.findIndex(p => p.text.includes('-----END'));
      if (end < 0 && !added) return [];
      block = end < 0 ? rest : rest.slice(0, end + 1);
    }
    const label = what && crypto.createHash('sha256').update(block.map(p => p.text.trim()).join('\n')).digest('hex').slice(0, 8), fresh = block.find(p => p.added);
    return !what || !fresh || answered(f, q => named(q, label), 'оставить') ? [] : [`${fresh.where}, ${what}, label ${label}`];
  });
  return !found.length ? [] : [`${found.join('\n')}\nNever repeat the line itself, in the chat neither. A real one: the user revokes it first, then take it out; out of a commit with git reset --soft to the one before it and a new commit. None? The user answers "Оставить" to a question that names the place and the label`];
}

// ---- What is unfinished

const diff = (copy, from, tree, around) => git(copy, ['-c', 'core.quotePath=false', 'diff', '--no-ext-diff', '--no-color', '--no-renames', '--no-prefix', around, from, tree]);

// The lines of a patch of git: those it adds, those `around` them, and without a number those it takes away.
function patched(patch) {
  const all = [];
  // Every line of a file stands behind "+" or "-", so only git itself begins one with "diff" or "@@".
  // Not with ^ and $ of a RegExp: for them a line ends at \r and U+2028 too, which a file may hold.
  for (const part of `\n${patch}`.split('\ndiff --git ')) {
    const [head, ...hunks] = part.split('\n@@ ');
    const file = head.split('\n').map(l => /^(?:---|\+\+\+) (?!\/dev\/null)([^]+?)\t?$/.exec(l)?.[1]).find(Boolean);
    if (!file) continue;
    for (const hunk of hunks) {
      let line = +/\+(\d+)/.exec(hunk)[1];
      for (const text of hunk.split(/\r?\n/).slice(1)) {
        if (text[0] === '+') all.push({ file, line: line++, text: text.slice(1) });
        else if (text[0] === '-') all.push({ file, text: text.slice(1) });
        else if (text[0] === ' ') all.push({ file, line: line++, text: text.slice(1), around: true });
      }
    }
  }
  return all;
}

// What the branch adds to the code, or to the files that fit, and what it takes away, line by line.
function added(copy, { from, tree } = changes(copy), fits) {
  const profile = profileIn(copy);
  fits ??= file => written(profile, file);
  const all = patched(diff(copy, from, tree, '-U0')).filter(l => fits(l.file));
  return { lines: all.filter(l => l.line), gone: all.filter(l => !l.line).map(l => l.text) };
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
  const old = gone.flatMap(text => stub(hide(text)) ?? []).map(s => plain(s.words));
  return lines.flatMap(({ file, line, text }) => {
    const { kind, words } = stub(hide(text)) ?? {};
    if (!kind) return [];
    const said = plain(words), at = old.indexOf(said), may = kind !== 'marker' && said.length >= 10;
    if (at >= 0) old.splice(at, 1); // a line that is gone excuses one that is new, so a copy of a moved line asks
    if (at >= 0 || (may && answered(f, q => plain(q).includes(said), 'оставить'))) return [];
    return [`${file}:${line}, ${kind}: ${words} -> finish it${may ? ', or the user answers "Оставить" to a question that holds this line' : ''}`];
  });
}

// ---- The guides

// The folders of these files, those above them too.
function foldersOf(files) {
  const found = new Set();
  for (let dir of files) do found.add(dir = path.posix.dirname(dir)); while (dir !== '.');
  return found;
}

// Whether a folder lacks AGENTS.md or a CLAUDE.md that loads it. `text` reads one of `files`.
const unguided = (files, text) => dir => {
  const [guide, loader] = ['AGENTS.md', 'CLAUDE.md'].map(name => path.posix.join(dir, name));
  return !files.includes(guide) || !files.includes(loader) || !/^@AGENTS\.md\s*$/m.test(text(loader));
};

// `bare`: new or touched folders without their guide; the old name AGENT.md is enough for an old folder. `stale`: folders where a file has changed and the guide has not.
function guides(copy, { from, tree } = changes(copy)) {
  const { dirname, join } = path.posix, profile = profileIn(copy);
  const list = (...args) => git(copy, [...args, '--name-only', '-z']).split('\0').filter(Boolean);
  const before = list('ls-tree', '-r', from), now = list('ls-tree', '-r', tree), changed = list('diff', '--no-renames', from, tree);
  const lacking = unguided(now, name => git(copy, ['show', `${tree}:${name}`]));
  const guide = dir => ['AGENTS.md', 'AGENT.md'].map(name => join(dir, name)).find(name => now.includes(name));
  const touched = new Set(changed.filter(name => !TEXTS.test(name) && !/(^|\/)(changelog|readme[^/]*)\.md$/i.test(name) && !matches([...profile.generated, ...profile.documents], name)).map(dirname));
  const here = foldersOf(now), fresh = foldersOf(now.filter(name => !matches(profile.generated, name))).difference(foldersOf(before));
  const old = [...touched].filter(dir => here.has(dir) && !guide(dir)?.endsWith('AGENT.md'));
  return {
    bare: [...fresh.union(new Set(old))].filter(lacking).sort(),
    stale: [...touched].filter(dir => guide(dir) && !changed.includes(guide(dir))),
  };
}

// ---- The shell line

// Where the quoted text or the bracket that begins before `i` ends, with everything nested in it; the end of the text if it does not.
function closing(text, i, until, escape) {
  for (; i < text.length && text[i] !== until; i++) {
    const c = text[i];
    if (c === escape) i++;
    else if (c === '"') i = closing(text, i + 1, '"', escape);
    else if (c === "'" && until === ')') i = (text.indexOf("'", i + 1) + 1 || text.length + 1) - 1;
    else if (until === ')' ? c === '(' : text.startsWith('$(', i)) i = closing(text, text.indexOf('(', i) + 1, ')', escape);
  }
  return i;
}

// PowerShell: "$name =" with a command after it, not a value (a text, a number, a variable, a type or an operator).
const RESULT = (() => {
  const target = String.raw`(?:\[[\w.]+(?:\[[\w.,]*\])?\]\s*)*\$(?:\{[\p{L}\w:]+\}|[\p{L}\w:]+)(?:\.[\p{L}\w]+|\[[^\]()]*\])*`;
  return new RegExp(String.raw`(?:${target}(?:\s*,\s*${target})*\s*(?:[-+*/%]|\?\?)?=\s*)+(?![\s'"$@[+!,=-]|\d[\w.]*(?![\w.\\/]))`, 'uy');
})();

// The commands of a shell line, each a list of words without quotes and redirections, and "(" and ")" where a subshell begins and ends.
// `vars`: a Map that collects the variables the line sets to a plain text, and puts them in. Without it they stay as they are written.
// shortcut: a text is read, not run: other variables, aliases, `cd -`, `popd`, `bash <<EOF` and scripts stay unseen, when Claude slips through that way
// for real refuse that form. Of PowerShell also: `try{...}` and `else{...}` without a space, `@{ }`, `. program`, `[Type]::Start(...)`, `${C:\file}=command`,
// and a command after `return $x=`, `($x)=`, `[ValidateSet(...)]$x=`, `[A[B,C[]]]$x=`, `$a[(1)]=`, `$x=!` or `$x=<# #>`.
function split(text, bash, vars) {
  text = text
    .replace(/(?<!<)<<-?\s*(['"]?)(\w+)\1(.*)\n(?:[^]*?\n)?\s*\2[ \t]*(?=[\r\n)]|$)/g, '$3') // the body of a heredoc is data
    .replace(/@(['"])\r?\n[^]*?\n\1@/g, "''"); // so is a here-string of PowerShell
  const all = [], escape = bash ? '\\' : '`', NAME = /\$(?:\{(\w+)\}|(\w+)\b(?!\s*=))/y; // PowerShell sets `$name = ...`
  // The value of the variable that is named at `i`, and the end of its name.
  const variable = i => {
    NAME.lastIndex = i;
    const name = vars && NAME.exec(text), value = name && vars.get((name[1] ?? name[2]).toLowerCase());
    return value && { value, end: NAME.lastIndex - 1 };
  };
  let words = [], word = null, dropped = false, target = null;
  const endWord = () => {
    if (word !== null && !dropped) words.push(word);
    if (word !== null) dropped = false;
    word = null;
  };
  const endCommand = () => {
    endWord();
    dropped = false;
    const sets = (words[1] === '=' && words.length === 3 ? [words.join('')] : words.filter(w => !/^(export|then|else|do)$/.test(w)))
      .map(w => /^\$?(\w+)=([^$`]+)$/.exec(w));
    if (vars && sets.every(Boolean)) for (const [, name, value] of sets) vars.set(name.toLowerCase(), value);
    else if (words.length) all.push(words);
    if (vars && target && words.length === 1) vars.set(target, words[0]);
    words = [];
    target = null;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (!bash && word === null && words.every(w => BEFORE.test(w))) {
      RESULT.lastIndex = i;
      const [set] = RESULT.exec(text) ?? [];
      if (set) {
        target = /\$(\w+)\s*=\s*$/.exec(set)?.[1].toLowerCase();
        words = []; // only `if`, `-Command` and the like stood before it
        i += set.length - 1;
        continue;
      }
    }
    if (c === "'") {
      const end = text.indexOf("'", i + 1);
      word = (word ?? '') + text.slice(i + 1, end < 0 ? undefined : end);
      i = end < 0 ? text.length : end;
    } else if (c === '"') {
      let quoted = '';
      for (i++; i < text.length && text[i] !== '"'; i++) {
        if (text.startsWith('$(', i)) {
          const end = closing(text, i + 2, ')', escape);
          all.push(['('], ...split(text.slice(i + 2, end), bash, vars), [')']);
          quoted += text.slice(i, end + 1);
          i = end;
          continue;
        }
        const known = variable(i);
        if (text[i] === escape && (!bash || '"\\$`\n'.includes(text[i + 1]))) i++;
        quoted += known ? known.value : text[i] ?? '';
        i = known?.end ?? i;
      }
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
    } else if (variable(i)) {
      const { value, end } = variable(i);
      // Only bash makes several words of a value.
      for (const [n, part] of (bash ? value.split(/\s+/) : [value]).entries()) {
        if (n) endWord();
        if (part) word = (word ?? '') + part;
      }
      i = end;
    } else {
      word = (word ?? '') + c;
    }
  }
  endCommand();
  return all;
}


// Where the text begins that a shell is told to run, -1 without one.
function handed(name, args) {
  if (/^(pwsh|powershell)$/.test(name)) {
    const at = args.findIndex(a => a.length > 1 && '-command'.startsWith(a.toLowerCase()));
    return at >= 0 ? at + 1 : name === 'powershell' && !args.some(a => /^-f/i.test(a)) ? args.findIndex(a => /\s/.test(a)) : -1;
  }
  return args.findIndex(a => (name === 'cmd' ? /^\/\/?[ck]$/i : /^-[a-z]*c$/i).test(a)) + 1 || -1;
}

// Every command a shell line starts: { name, args, dir }, `dir` being the folder it runs in; `word`, `own` and `as` are for hits. `vars`: see split.
function commandsOf(text, bash, dir, vars) {
  const all = [], outer = [];
  for (let words of split(text, bash, vars)) {
    // A `cd` in ( ) ends with it.
    if (words[0] === '(') outer.push(dir);
    if (words[0] === ')') dir = outer.pop() ?? dir;
    if (/^[()]$/.test(words[0])) continue;
    while (words.length && (BEFORE.test(words[0]) || words[1] === '=')) words = words.slice(words[1] === '=' ? 2 : 1);
    if (!words.length) continue;
    const name = baseName(words[0]), args = words.slice(1);
    if (/^(cd|chdir|pushd|set-location|sl|push-location)$/.test(name)) dir = toPath(dir, args.findLast(a => !a.startsWith('-')) ?? '.');
    const shell = /^((ba|z|da)?sh|pwsh|powershell|cmd)$/.test(name), at = shell ? handed(name, args) : name === 'eval' ? 0 : -1;
    let inner = [], own = args;
    if (at >= 0) {
      // What follows the text of a sh is its arguments.
      const rest = /sh$/.test(name) && name !== 'pwsh' ? args.slice(at, at + 1) : args.slice(at);
      inner = [rest.length > 1 ? rest.map(a => `"${a}"`).join(' ') : rest[0] ?? ''];
      if (shell) own = args.slice(0, at);
    } else if (START.test(name)) {
      inner = args.filter(a => /\s/.test(a));
    }
    for (const line of inner) for (const c of commandsOf(line, /sh$|eval/.test(name) && name !== 'pwsh', dir, vars)) all.push(shell && !c.as ? { ...c, as: { name, args: [...own, c.word, ...c.args], word: c.word } } : c);
    all.push({ name, args, own, dir, word: words[0] });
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
    if (/^(-C|-c|--git-dir|--work-tree|--namespace|--config-env|--attr-source|--super-prefix)$/.test(args[i])) i++;
  }
  return { sub: args[i], args: args.slice(i + 1), dir };
}

// What a `git push` sends. `main`: the name of the main branch.
function pushed(args, main) {
  const refs = positional(args, /^(-o|--push-option|--repo|--receive-pack|--exec)$/).slice(1);
  const targets = refs.map(r => r.replace(/^.*:/, '').replace(/^(refs\/)?heads\//, ''));
  const isTag = t => t === 'tag' || /^(refs\/)?tags\/|^v?\d+\.\d/.test(t);
  const has = re => args.some(a => re.test(a));
  const gone = has(/^(--delete|-[^-o]*d.*)$/); // what follows an "o" is its value
  return {
    forced: has(/^(--force|--force-with-lease.*|--all|--branches|--mirror|-[a-z]*f[a-z]*)$/i) || refs.some(r => r.startsWith('+')),
    main: targets.some(t => t.toLowerCase() === main.toLowerCase() || t.includes('*')),
    unnamed: (!refs.length && !has(/^--tags$/)) || targets.some(t => /^(HEAD|@|)$|\$/.test(t)),
    tag: has(/^--(tags|follow-tags)$/) || targets.some(isTag),
    // `src` is empty for a branch that is deleted.
    branches: targets.map((name, i) => ({ name, src: gone ? '' : refs[i].replace(/:[^:]*$/, '') })).filter(b => !isTag(b.name)),
  };
}

// How a git command moves the main branch of a project without GitHub: true wherever it runs, 'here' only where main is checked out, false not at all.
// A name with a variable in it may be main.
function movesMain({ sub, args }, isMain) {
  const has = re => args.some(a => re.test(a)), after = re => { const i = args.findIndex(a => re.test(a)); return i < 0 ? undefined : re.exec(args[i])[1] || args[i + 1]; };
  // git takes a long option by its beginning too.
  if (sub === 'branch') {
    const names = positional(args, /^(-u|--set-upstream-to)$/);
    if (has(/^(-[a-z]*d[a-z]*|--de.*)$/i)) return names.some(isMain);
    if (has(/^(-[a-z]*m[a-z]*|--mo.*)$/i)) return names.some(isMain) || (names.length < 2 && 'here');
    if (has(/^(-[a-z]*c[a-z]*|--cop.*)$/i)) return isMain(names.at(-1));
    return has(/^(-[a-z]*f[a-z]*|--forc.*)$/i) && isMain(names[0]);
  }
  if (sub === 'checkout' || sub === 'worktree') return isMain(after(/^-[a-zA-Z]*?B(.*)$/));
  if (sub === 'switch') return isMain(after(/^-[a-zA-Z]*?C(.*)$/)) || isMain(after(/^--force-c[a-z]*=?(.*)$/));
  if (sub === 'update-ref') {
    const [name] = positional(args, /^-m$/);
    return has(/^--st/) || isMain(name) || (/^(HEAD|@)$/i.test(name) && 'here');
  }
  if (sub === 'symbolic-ref') return positional(args, /^-m$/).some(isMain);
  if (sub === 'fetch' || sub === 'pull') {
    const into = args.filter(a => !a.startsWith('-') && a.includes(':')).map(a => a.replace(/^.*:/, ''));
    return into.some(ref => isMain(ref) || (ref.includes('*') && !/^refs\/(?!heads\/)/.test(ref))) || (sub === 'pull' && 'here');
  }
  if (sub === 'rebase') {
    const names = positional(args, /^(--onto|-x|--exec|-s|--strategy|-X|--strategy-option)$/);
    return ((names.length > 1 || has(/^--root$/)) && isMain(names.at(-1))) || 'here';
  }
  if (sub === 'merge' && /^--(abort|quit)$/.test(args.join(' '))) return false;
  if (sub === 'reset') {
    const end = args.indexOf('--'), [name = 'HEAD'] = positional(end < 0 ? args : args.slice(0, end), /^$/);
    if ((end >= 0 && end + 1 < args.length) || /^(HEAD|@)$/.test(name)) return false; // files, or the commit it is on
  }
  return /^(merge|reset|cherry-pick|revert|am)$/.test(sub) && 'here';
}

// Whether the command checks main out, so that what follows in the line runs there. "-" is the branch before, whichever that was.
function turnsToMain({ sub, args }, isMain) {
  if (sub === 'worktree') return args[0] === 'add' && !args.some(a => /^-[a-z]*[bB]/.test(a)) && (names => isMain(names[2] ?? baseName(names[1] ?? '')))(positional(args, /^--reason$/));
  if (!/^(checkout|switch)$/.test(sub) || args.includes('--') || args.some(a => /^(-[a-zA-Z]*[bBcC]|--orphan|--(force-)?create)/.test(a))) return false;
  const [name, file] = args.filter(a => a === '-' || !a.startsWith('-'));
  return !file && (isMain(name) || /^(-|@\{-)/.test(name));
}

// Where a command of git runs: { ours, top, branch }. A folder that git cannot read may be one with main checked out, so may one that does not exist yet:
// inside the project, behind a variable, or when the line itself makes a copy (`grown`).
function standsOn(root, dir, main, grown) {
  const found = fs.existsSync(dir) ? findRoot(dir) : grown || dir.includes('$') || inside(root, dir) !== null ? root : null;
  if (found === null || inside(root, found) !== '') return { ours: false };
  try {
    const [top, common, branch] = git(dir, ['rev-parse', '--show-toplevel', '--git-common-dir', '--abbrev-ref', 'HEAD']).split('\n');
    if (/\.git\/(worktrees\/[^/]+\/)?modules\//.test(slash(common))) return { ours: false }; // a submodule has a main of its own
    return { ours: true, top, branch };
  } catch { return { ours: true, branch: main }; }
}

function ghCall(args) {
  const [topic, action] = positional(args, /^(-R|--repo)$/);
  const method = args.findIndex(a => /^(-X|--method)/.test(a));
  // An explicit GET turns -f and -F into the query, so it reads.
  const writes = method >= 0 ? !/(^|=|^-X)get$/i.test(/^(-X|--method)$/.test(args[method]) ? args[method + 1] : args[method])
    : args.some(a => /^(-f|-F|--field|--raw-field|--input)/.test(a));
  return { topic, action, writes: topic === 'api' && writes };
}

// ---- The refusals

const PHRASES = new Map([['утверждаю план', 'plan'], ['принимаю', 'result'], ['устанавливай', 'install'], ['выпускай', 'release'], ['сними замки', 'unlock'], ['утверждаю профиль', 'profile']]);
const phrase = text => PHRASES.get(text.trim().replace(/[.!]$/, '').trim().toLowerCase());
const strings = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];

const LOCKS = 'The locks, their settings and records (Projector, .claude/settings*, events.jsonl, review.md, specs/features/chats, .git/projector) are changed only by step.js, the hook or the user. '
  + 'Reading is free: with the Read tool, or in a line whose commands all only read (cat, ls, head, tail, grep, sed -n 1,9p) and which writes no file.';

// In a chat of its own folder the plugin is worked on, `free` is a project that is not connected.
const ownFolder = ({ root, plugin, free }) => free && root !== null && inside(plugin, root) === '';

function guarded(file, state) {
  const { root, plugin, free } = state;
  if (/[\\/]\.git[\\/]projector([\\/]|$)/i.test(file) || (inside(plugin, file) !== null && !ownFolder(state))) return true;
  const rel = !free && (inside(root, file) ?? '');
  return !free && (/^(\.claude\/settings|specs\/features\/(chats(\/|$)|[^/]+\/review\.md$))/i.test(rel) || /[\\/]events\.jsonl$/i.test(file));
}

// shortcut: only what the text names, `rm -r specs` or a variable passes, when it happens compare the records with the private history.
function mentionsLocks(text, state) {
  const flat = slash(text.replace(/\\ /g, ' ')).replace(/\/+/g, '/').toLowerCase()
    .replace(/\bnode(\.exe)?["']?\s+(["']?)[^"'\n;|&<>]*\/locks\/step\.js\2/g, '');
  const [parent, own] = slash(state.plugin).toLowerCase().split('/').slice(-2);
  // Where the name goes on, it is another one: ../projector-ui.
  const ends = String.raw`(?![\p{L}\p{N}_-]|\.[\p{L}\p{N}_])`;
  return ['.git/projector', ...(ownFolder(state) ? [] : [`${parent}/${own}`, `../${own}`]),
    ...(state.free ? [] : ['events.jsonl', 'specs/features/chats'])].some(name => new RegExp(RegExp.escape(name) + ends, 'u').test(flat)) || (!state.free && flat.includes('.claude/settings'));
}

// The text without the messages of its commits that name the record: they are data. Only in a line of git and of readers, a shell or an eval could run them.
function withoutMessages(text, commands) {
  if (!commands.every(c => c.name === 'git' || READERS.test(c.name))) return text;
  text = text.replace(/(\bcommit [^\n"']*-[a-z]*m )"\$\(cat <<'(\w+)'\n(?:(?!\2\n)[^\n]*\n)*\2\n\s*\)"/g, '$1');
  for (const c of commands) {
    const { sub, args } = c.name === 'git' ? gitCall(c) : {};
    if (sub === 'commit') args.forEach((a, i) => { if (/^(-[a-z]*m|--message)$/.test(args[i - 1]) && a.includes('.git/projector') && !/[$`]/.test(a)) text = text.replace(a, () => ''); });
  }
  return text;
}

const READERS = /^(cat|ls|dir|head|tail|grep|rg|wc|echo|pwd|stat|cd|get-content|gc|type|get-childitem|gci|select-string|select-object|set-location)$/;

// Whether a line only reads: every command does (step.js may stand among them), and nothing goes into a file.
function onlyReads(text, commands, plugin) {
  if (/>/.test(text.replace(/\d?>&\d|[\d&*]?>>? *(\/dev\/null|\$null)(?=[\s;|&)]|$)/g, ''))) return false;
  if (/\$\{[^}:]+:[^}=+?-][^}]*\}/.test(text)) return false; // PowerShell writes a file with `${C:\file} = ...`; `${X:-a}` is bash
  return commands.every(({ name, args, dir }) => {
    if (args.some(a => /^--(output|pre)\b/.test(a))) return false;
    if (name === 'node') return inside(plugin, toPath(dir, args[0] ?? ''))?.toLowerCase() === 'locks/step.js';
    if (name === 'sed') return args[0] === '-n' && /^\d+(,\d+)?p$/.test(args[1]) && !args.slice(2).some(a => a.startsWith('-'));
    if (name !== 'git') return READERS.test(name);
    const { sub, args: rest } = gitCall({ args, dir });
    return /^(log|show|status|diff)$/.test(sub) || (sub === 'worktree' && rest[0] === 'list') || (sub === 'branch' && rest.every(a => /^(-[arv]+|--show-current)$/.test(a)));
  });
}

// Whether a tool call starts step.js and nothing else. It reads the text itself: the parser drops what a line redirects.
function onlyStep({ tool_input = {}, cwd }, plugin) {
  const [, double, single] = /^\s*(?:& *)?node(?:\.exe)? +(?:"([^"$`\n]+)"|'([^'\n]+)')(?: +[\w./-]+)*\s*$/.exec(tool_input.command) ?? [], script = double ?? single;
  return Boolean(script) && inside(plugin, toPath(tool_input.cwd ?? cwd, script))?.toLowerCase() === 'locks/step.js';
}

// What goes on while the profile cannot be read: step.js, reading, and the draft.
function repairs(input, { root, plugin }) {
  const { tool_name, tool_input = {}, cwd } = input, { command } = tool_input;
  if (/^(Edit|Write)$/.test(tool_name)) return inside(root, toPath(cwd, tool_input.file_path ?? ''))?.toLowerCase() === 'specs/project.json';
  return typeof command === 'string' && (onlyStep(input, plugin) || onlyReads(command, commandsOf(command, /^(Bash|Monitor)$/.test(tool_name), tool_input.cwd ?? cwd), plugin));
}

// Whether a tool call goes on: { refuse: the reason, uses: the approvals it uses up }.
// `state`: { root, plugin, chat, f, profile }, f being the feature of the chat or undefined, or { root, plugin, free: true } in a project that is not connected.
// Without a profile its record is broken: then only what `repairs`, or an unlocked chat, comes here.
function decide(input, state) {
  const { tool_name, tool_input = {}, cwd } = input, shell = tool_input.command;
  const read = vars => typeof shell === 'string' ? commandsOf(shell, /^(Bash|Monitor)$/.test(tool_name), tool_input.cwd ?? cwd, vars) : [];
  const judge = commands => { const uses = []; return { refuse: refusal(input, state, commands, uses), uses }; };
  const written = read(), filled = read(new Map()), first = judge(written);
  // What is refused as it is written stays refused, so a variable read wrongly lets nothing through.
  if (first.refuse || JSON.stringify(filled) === JSON.stringify(written)) return first;
  const second = judge(filled);
  return second.refuse || second.uses.length > first.uses.length ? second : first;
}

// What a push sends beside main, the last commit first; nothing if git cannot read it.
function sent(dir, src, base) {
  try { return commits(dir, `${base}..${src}`); } catch { return []; }
}

const NOT_FOR_AGENTS = 'Not for an agent: commits, branches, GitHub and starting the program belong to the chat, so report what is needed. Somebody else\'s code is read outside this project.';

function refusal({ tool_name, tool_input = {}, cwd, agent_id }, state, commands, uses) {
  const { root, plugin, chat, f, profile, free } = state;
  const step = `node "${slash(plugin)}/locks/step.js"`;

  if (strings(tool_input).some(phrase)) return 'Only the user says "Утверждаю профиль", "Утверждаю план", "Принимаю", "Устанавливай", "Выпускай" or "Сними замки", in their own message. Ask them and wait.';

  const fileTool = /^(Edit|Write|NotebookEdit)$/.test(tool_name);
  const file = fileTool && toPath(cwd, tool_input.file_path ?? tool_input.notebook_path ?? '');
  const shell = typeof tool_input.command === 'string' && tool_input.command;

  if (fileTool && guarded(file, state)) return LOCKS;
  // The record also by where the words lead: after a `cd` nothing names its folder. Where a line redirects to is not among the words, so in .git the name is enough.
  const kept = root !== null && recordFile(root, ''), near = kept && commands.some(c => (inside(path.dirname(kept), c.dir) !== null && /projector/i.test(shell))
    || (c.name !== 'git' || gitCall(c).sub !== 'commit' ? [c.dir, ...c.args.map(a => toPath(c.dir, a))] : [c.dir]).some(p => inside(kept, p) !== null));
  if (shell && (near || mentionsLocks(free ? withoutMessages(shell, commands) : shell, state)) && !onlyReads(shell, commands, plugin)) return `${LOCKS} The one command that changes them: ${step} ...`;
  if (free) return;

  const needs = (what, word, action) => {
    uses.push(what);
    const count = type => chat.events.filter(e => e.type === type && e.what === what).length;
    if (count('approve') - count('used') < uses.filter(u => u === what).length)
      return `${action} needs the user's message "${word}", one for each time. Say what will happen and ask for it.`;
  };
  for (const c of commands) {
    let no;
    if (c.name === 'claude' && /^plugins?$/.test(c.args[0])) return LOCKS;
    // Without .git the project would count as not connected.
    if (/^(rm|rmdir|rd|del|erase|mv|move|ren|remove-item|ri|move-item|mi|rename-item|rni)$/.test(c.name)
      && c.args.some(a => ['', '*'].includes(inside(path.join(root, '.git'), toPath(c.dir, a))))) return LOCKS;
    let publishes = profile && hits(profile.release, c);
    if (c.name === 'git') {
      const { sub, args } = gitCall(c);
      if (sub === 'push' && !profile) return 'Never: a push while the profile cannot be read, nobody knows which branch is the main one.';
      const push = sub === 'push' && pushed(args, profile.main);
      if (push?.forced) return 'Never: a forced push or a push of everything. Push one branch by its name.';
      if (push?.main) return `Never: a push to ${profile.main}. ${profile.remote === 'github' ? 'It is reached only through a pull request.' : 'The user pushes it.'}`;
      if (push?.unnamed) return 'Never: a push without a named branch, it could reach the main branch. Write it out: git push -u origin <branch>.';
      if (push?.tag) publishes = true;
    }
    if (c.name === 'gh') {
      const { topic, action, writes } = ghCall(c.args);
      if (topic === 'pr' && action === 'merge' && c.args.some(a => a.startsWith('--admin'))) return 'Never: --admin goes past the checks. Wait until they are green.';
      if (writes) return 'Never: gh api that writes. Use the gh command made for it.';
      if ((topic === 'release' && /^(create|edit|delete|upload)$/.test(action)) || (topic === 'workflow' && action === 'run')) publishes = true;
    }
    if (publishes) no = needs('release', 'Выпускай', 'Publishing');
    if (profile && hits(profile.install, c)) no ??= needs('install', 'Устанавливай', 'Installing or uninstalling');
    if (no) return no;
  }

  if (unlocked(chat) || !profile) return;

  if (fileTool && product(root, file)) {
    const no = codeRefusal(file, { f, step, who: agent_id || chat.id, chat });
    return no && !ignored(root, file) ? no : undefined;
  }
  if (/__set_auto_merge$/.test(tool_name)) {
    if (agent_id) return NOT_FOR_AGENTS;
    if (tool_input.enabled !== false) return 'GitHub would merge later what no check has seen. Wait until the checks are green, then: gh pr merge <number> --squash --match-head-commit <sha>.';
  }
  const { main } = profile, own = f && currentWork(f)?.branch;
  const isMain = ref => ref !== undefined && (ref.replace(/^\+?(refs\/)?(heads\/)?/, '').toLowerCase() === main.toLowerCase() || ref.includes('$'));
  const only = `Without GitHub ${main} moves in one way: git merge --ff-only ${own ?? '<branch of the feature>'}, in ${slash(root)} with ${main} checked out, in a line of its own. If ${main} has moved on, merge it into the branch in the copy, check, commit, then again. `
    + 'Write names out, without variables. Everything else that moves it the user does.';
  let grown = false, turned = /\bGIT_(DIR|COMMON_DIR|WORK_TREE)\b/.test(shell); // then the folder does not tell where a command runs
  for (const c of commands) {
    const { sub, args, dir } = c.name === 'git' ? gitCall(c) : {};
    const merge = c.name === 'gh' && ghCall(c.args).topic === 'pr' && ghCall(c.args).action === 'merge';
    const branches = sub === 'push' ? pushed(args, profile.main).branches : [];
    if (agent_id && (c.name === 'gh' || hits([...profile.start, ...profile.install, ...profile.release], c) || sub === 'push' || (/^(commit|tag|merge|rebase|reset|checkout|switch|stash|cherry-pick|revert|pull|am|restore|clean)$/.test(sub) && inside(root, dir) !== null)))
      return NOT_FOR_AGENTS;
    let local = false;
    if (sub && profile.remote === 'none') {
      const how = movesMain({ sub, args }, isMain), turns = turnsToMain({ sub, args }, isMain);
      const at = (how || turns || /^(commit|worktree)$/.test(sub)) && standsOn(root, dir, main, grown), there = turned || (at.ours && isMain(at.branch));
      if ((how === true && (turned || at.ours)) || ((how === 'here' || sub === 'commit') && there)) {
        const words = args.filter(a => !/^(-q|--quiet)$/.test(a)).sort();
        local = sub === 'merge' && at.top && inside(root, path.resolve(at.top)) === '' && commands.every(o => o === c || READERS.test(o.name));
        if (!local || (f && words.join(' ') !== `--ff-only ${own}`)) return only;
      }
      turned ||= turns && at.ours;
      grown ||= sub === 'worktree' && args[0] === 'add' && at.ours;
      if (sub === 'commit' && !turned && !at.ours) continue;
    }
    if (agent_id || (sub !== 'commit' && !merge && !local && !branches.length)) continue;
    if (!f) return `No feature is open in this chat, so nothing is committed or pushed. Start or resume one: ${step} start|resume ...`;
    const unread = (sub === 'commit' ? ['work', 'ship'] : ['ship']).filter(name => !loaded(f, chat.id, name));
    if (unread.length) return unread.map(load).join(' ');
    if (sub === 'push') {
      // shortcut: what the same line commits before the push is not seen, when that sends something unchecked refuse the two in one line. The merge looks again.
      for (const { name, src } of branches) {
        if (!src && !f.events.some(e => e.type === 'work' && e.branch === name)) return `${name} is no branch of this feature, so it is not deleted. If it has to go, the user does it.`;
        if (!src) continue;
        if ([src, name].some(n => /(^|\/)proto\//i.test(n))) return 'A prototype (proto/) is never pushed. Bring what is worth keeping into the copy of the feature.';
        const all = sent(dir, src, baseOf(profile)), tree = all[0]?.tree;
        if (!tree || !f.events.some(e => e.type === 'check' && e.tree === tree))
          return `No check has seen what ${src} holds. Run ${step} check --chat ${chat.id}, commit, then push in a command of its own from the copy.`;
        const tells = personal(dir, all.flatMap(c => c.message.split('\n')));
        if (tells.length) return `The messages of the commits would be public for ever:\n${tells.join('\n')}\nRewrite the last one with git commit --amend, an older one after git reset --soft to the commit before it. The files stay the same, so no new check is needed.`;
        const secrets = leaks(f, all);
        if (secrets.length) return `Once pushed it is out for good:\n${secrets.join('\n')}`;
      }
      continue;
    }
    const copy = copyOf(f);
    if (!copy) return `The feature has no copy, and a prototype is never committed: ${step} work --chat ${chat.id}`;
    if (sub === 'commit' && inside(copy, dir) === null) return `Commit in the feature's copy: git -C "${slash(copy)}" commit ...`;
    const lacks = proven(f);
    if (lacks.length) return `Not everything is proven. Repair this, then ${step} check --chat ${chat.id}\n${lacks.join('\n')}`;
    const [tree, head] = sub === 'commit' ? [treeOf(copy)] : git(copy, ['rev-parse', ...(local ? [`${own}^{tree}`] : ['HEAD^{tree}', 'HEAD'])]).split('\n');
    if (tree !== lastCheck(f)) return `${local ? `The commit ${own} points to does` : 'The files are'} not ${local ? 'hold ' : ''}what passed the last check, or the profile is newer than that check. Run it again: ${step} check --chat ${chat.id}`;
    const secrets = local ? leaks(f, commits(copy, `${baseOf(profile)}..${own}`)) : [];
    if (secrets.length) return `The history of ${main} keeps it for good:\n${secrets.join('\n')}`;
    // GitHub then refuses a pull request that holds anything else.
    if (merge && !c.args.some((a, i) => a === `--match-head-commit=${head}` || (a === '--match-head-commit' && c.args[i + 1] === head)))
      return `Merge exactly what the last check has seen: add --match-head-commit ${head} to gh pr merge, written out. If GitHub then refuses, the pull request holds something else: push first.`;
  }
}

// Whether the chat, or the agent, has loaded a skill of this plugin for this feature.
const loaded = (f, who, name) => f.events.some(e => e.type === 'skill' && e.name === name && e.agent === who);
const load = name => `Call the Skill tool in the chat: skill "projector:${name}". If it does not know the skill, the user has to type /reload-plugins once.`;
const stage = f => !isOpen(f) ? 'ship' : !approved(f) ? 'plan' : latest(f, 'check') ? 'ship' : 'work';

// `who`: the agent, or the chat itself.
function codeRefusal(file, { f, step, who, chat }) {
  if (!f) return `No feature is open in this chat, so the code stays as it is. Start or resume one: ${step} start|resume ...`;
  const holds = dir => fs.existsSync(dir) && inside(dir, file) !== null, copy = copyOf(f);
  const own = f.events.findLast(e => e.type === 'work' && holds(path.resolve(f.root, e.dir)));
  if (!own) return `This file lies outside the copies of the feature. ${copy ? `Work in ${slash(copy)}` : `Make one: ${step} work, or before the approval ${step} work proto/<name>`}`;
  if (!own.branch.startsWith('proto/') && !approved(f))
    return 'The plan is not approved, or plan.md was changed after the approval. Show the user the plan and what changed, and ask for "Утверждаю план".';
  if (!own.branch.startsWith('proto/') && !loaded(f, chat.id, 'work')) return load('work');
  if (!f.events.some(e => e.type === 'ponytail' && e.agent === who)) return 'First call the Skill tool: skill "ponytail:ponytail", args "ultra". Then try again.';
}

// ---- The Markdown of a feature

const read = (f, name) => {
  const file = path.join(f.dir, name);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n') : '';
};
const blocks = text => text.split(/^(?=## )/m).filter(b => b.startsWith('## '));
const title = block => block.split('\n')[0].trim();
const section = (text, name) => blocks(text).filter(b => title(b).toLowerCase() === `## ${name.toLowerCase()}`).map(b => b.replace(/^.*/, '')).join('\n').trim();
// `Label: value`; the value goes on until the next label, table or heading.
const field = (text, label) => (new RegExp(`^${label}:(.*(?:\\n(?!#|\\||[A-Z][\\w ]{0,30}:).*)*)`, 'm').exec(text)?.[1] ?? '').trim();
const holes = text => [...text.matchAll(/(?<!\$)\{\{[^}]*\}\}/g)].map(m => `the placeholder ${m[0]} is still there`);
const empty = (text, labels) => labels.filter(label => !field(text, label)).map(label => `"${label}:" is empty`);
// Words where a decision should be. The first two only in capitals: a text may speak of a todo list.
const HOLLOW = [/\bTBD\b|\bTODO:/g, /\b(to be (decided|determined|defined)|implement later|handle ((all|the) )*edge cases)\b/gi,
  /\b(appropriate|proper|necessary) (error handling|validation)\b/gi];
const hollow = text => [...new Set(HOLLOW.flatMap(r => text.replace(/\s+/g, ' ').match(r) ?? []))].map(words => `"${words}" decides nothing`);
const named = (text, words) => new RegExp(`(?<![\\p{L}\\p{N}_-])${RegExp.escape(words)}(?![\\p{L}\\p{N}_-])`, 'iu').test(text);
const oneOf = (row, name, values) => values.includes(row[name].toLowerCase()) ? [] : [`${row.Id}: ${name} must be ${values.join(', ')}`];

// The rows under a header line, as objects. What is wrong with their form goes to `missing`. `none`: there may be no row.
function rows(text, header, missing = [], { id, filled = header.split('|'), none } = {}) {
  const names = header.split('|'), lines = text.split('\n'), found = [], read = new Set(), bar = line => /^\s*\|/.test(line ?? '');
  const cells = line => line.trim().replace(/^\||(?<!\\)\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
  lines.forEach((line, i) => {
    if (cells(line).join('|').toLowerCase() !== header.toLowerCase()) return;
    read.add(i);
    for (let j = i + 1; bar(lines[j]); j++) {
      read.add(j);
      if (j > i + 1 || !/^[\s|:-]+$/.test(lines[j])) found.push(cells(lines[j]));
    }
  });
  const lost = lines.filter((line, i) => bar(line) && !read.has(i));
  if (!found.length && !(none && (read.size || !lost.length))) missing.push(`no row in a table "${names.join(' | ')}"`);
  if (read.size) missing.push(...lost.map(line => `this line belongs to no table, a table has no blank line or heading inside: ${line.trim()}`));
  return found.map((row, n) => {
    const who = row[0] || `row ${n + 1}`;
    if (row.length !== names.length) missing.push(`${who}: ${row.length} cells instead of ${names.length}`);
    else if (id && !RegExp(`^${id}\\d+$`).test(row[0])) missing.push(`${who}: the id must be ${id}<number>`);
    else for (const name of filled) missing.push(...(row[names.indexOf(name)] ? holes(row[names.indexOf(name)]) : ['it is empty']).map(m => `${who}, ${name}: ${m}`));
    return Object.fromEntries(names.map((name, i) => [name, row[i] ?? '']));
  });
}

const filesIn = dir => fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.join(e.parentPath, e.name)) : [];
const plain = text => text.toLowerCase().replace(/\(recommended\)/g, '').replace(/\s+/g, ' ').trim();

// ---- The plan

const SCENARIOS = 'Id|Do|See|From', DECISIONS = 'Id|Question|Chosen|Instead of', PROOF = 'Id|Result|Evidence|Kept as';
const RESULTS = ['pass', 'fail', 'not checked', 'left by user'];
const twice = table => [...new Set(table.map(r => r.Id).filter((id, i, all) => all.indexOf(id) !== i))].map(id => `${id} is there twice`);

// What is wrong with the form of a table of scenarios.
function malformed(text, from, none) {
  const wrong = [], table = rows(text, SCENARIOS, wrong, { id: 'S', filled: ['Do', 'See'], none });
  return wrong.length ? wrong : table.flatMap(s => oneOf(s, 'From', from));
}

// The path of a file in the feature's folder, undefined for everything else.
function ownFile(f, name) {
  const file = path.resolve(f.dir, name.replace(/^`|`$/g, ''));
  return inside(f.dir, file) && fs.existsSync(file) && fs.statSync(file).isFile() ? file : undefined;
}

// The pictures in mockups/ whose file name stands in the text, each with its hash. Undefined for none.
function shown(f, text) {
  const files = filesIn(path.join(f.dir, 'mockups')).filter(file => named(text, path.basename(file)));
  return files.length ? Object.fromEntries(files.map(file => [inside(f.dir, file), sha(file)])) : undefined;
}

// What is wrong with "Look:". That the user liked the picture is not seen, only that they answered a question about it.
function lookLacks(f, look) {
  if (/^unchanged, *\S/i.test(look)) return [];
  const file = ownFile(f, look), asked = f.events.flatMap((e, i) => Object.entries(e.shown ?? {}).map(([name, hash]) => [name, hash, i]));
  if (!file || !inside(path.join(f.dir, 'mockups'), file)) return [`"Look: ${look}" must be "unchanged, <reason>" or a file in mockups/ of the feature's folder`];
  const same = asked.filter(([, hash]) => hash === sha(file)), first = name => f.events.findIndex(e => e.type === 'skill' && e.name === name);
  const late = ['mockup', 'apple-design'].filter(name => first(name) < 0 || !same.some(([, , i]) => i > first(name)));
  if (same.length && !late.length) return [];
  if (same.length) return [`Look: ${look}: the user was asked before this was loaded. ${late.map(load).join(' ')} Bring the picture in line with it, show it and ask again`];
  return [asked.some(([name]) => path.join(f.dir, name) === file) ? `Look: ${look}: the picture was changed after the user's answer, show it and ask again`
    : `Look: ${look}: the user was never asked about this picture. Show it and ask in the question dialog, with its file name in the question`];
}

const label = (f, name) => field(read(f, 'plan.md'), name).split('\n')[0];

function planLacks(f) {
  const text = read(f, 'plan.md'), left = holes(text);
  if (left.length) return left.map(m => `plan.md: ${m}`);
  // Without the two labels: below the last heading they would fill its part.
  const part = name => section(text.replace(/^(Look|Checker):.*$/gm, ''), name);
  const bare = (...names) => names.filter(name => !part(name)).map(name => `"## ${name}" is empty`);
  const orNone = (name, found, what) => found.length || /^None: *\S/m.test(part(name)) ? [] : [`"## ${name}" needs ${what}, or the line "None: <reason>"`];
  const items = name => part(name).split(/^(?=- )/m).filter(i => i.startsWith('- '));
  const promises = items('Promised before'), found = items('Research');
  const wrong = [], choices = rows(part('Your decisions'), DECISIONS, wrong, { none: true });
  const said = f.events.filter(e => e.type === 'user').map(e => plain(e.text));
  const unsaid = r => r.Chosen && !(plain(r.Chosen) && said.some(s => named(s, plain(hide(r.Chosen)))));
  return [
    ...empty(part('Goal'), ['Was', 'Will be']),
    ...(f.kind === 'bug' ? bare('Cause') : []),
    ...orNone('Promised before', promises, 'a "- " item'),
    ...promises.filter(i => !/\(source: *[^\s)]/i.test(i)).map(i => `no "(source: ...)" in "${i.split('\n')[0]}"`),
    ...(found.length ? [] : ['"## Research" needs a "- " item: what was found on the web, and what follows from it']),
    ...found.filter(i => !/\(source: *https?:\/\/[^\s)]/i.test(i)).map(i => `no "(source: https://...)" in "${i.split('\n')[0]}"`),
    ...(f.events.some(e => e.type === 'search') ? [] : ['nobody has searched the web for this feature: use the WebSearch tool, then bring "## Research" in line with what it found']),
    ...malformed(part('Scenarios'), ['user', 'assumption']), ...twice(rows(part('Scenarios'), SCENARIOS)),
    ...orNone('Your decisions', choices, `a row in a table "${DECISIONS.replaceAll('|', ' | ')}"`),
    ...wrong,
    ...choices.filter(unsaid).map(r => `${r.Id}: the user has not said "${r.Chosen}" in this feature, Chosen repeats their answer letter for letter`),
    ...bare('Decided by Claude', 'May get worse', 'Will not be'),
    ...lookLacks(f, label(f, 'Look')),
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

// Each scenario with its result, "open" without one that can be read.
function results(f) {
  const table = rows(section(read(f, 'proof.md'), 'Proof'), PROOF);
  return scenarios(f).map(s => {
    const result = table.find(r => r.Id === s.Id)?.Result.toLowerCase();
    return { ...s, result: RESULTS.includes(result) ? result : 'open' };
  });
}

// What the report of the checker says: `lacks` are the scenarios without a verdict that can be read, `failed` those it saw failing,
// `unseen` those it could not try.
function report(f, text) {
  const table = rows(text.replace(/[`*]/g, ''), 'Id|Verdict|Evidence|Note');
  const all = scenarios(f).map(({ Id }) => ({ Id, verdicts: table.filter(r => r.Id === Id).map(r => r.Verdict.toLowerCase()) }));
  const ids = test => all.filter(test).map(s => s.Id);
  return { lacks: ids(s => !s.verdicts.length || s.verdicts.some(v => !['pass', 'fail', 'not seen'].includes(v))), failed: ids(s => s.verdicts.includes('fail')),
    unseen: ids(s => s.verdicts.includes('not seen')) };
}

const unreviewed = f => /^yes$/i.test(label(f, 'Checker')) && !latest(f, 'review');
// Why only a person can check it, `MT-7 (by hand: the real key (Win), nothing else)`: commas and one level of brackets are part of the reason.
const BY_HAND = /\(by hand:((?:[^()]|\([^()]*\))*)\)/gi;
const byHand = row => [...row['Kept as'].matchAll(BY_HAND)].some(([, why]) => /\p{L}/u.test(why));
// The names of the tests that keep a scenario, `tests::opens` as `opens`; "-" is none.
const kept = row => row['Kept as'].replace(BY_HAND, '').split(',').map(name => name.split('::').pop().replace(/`/g, '').trim()).filter(name => /\w/.test(name));
const modified = file => fs.statSync(file).mtimeMs;

// What keeps the plan from being proven. It runs in the hook, so it reads files and asks git once for their list.
function proven(f) {
  const text = read(f, 'proof.md'), all = scenarios(f), copy = copyOf(f), review = latest(f, 'review');
  const missing = [...malformed(section(text, 'Added'), ['user', 'bug', 'assumption'], true), ...twice(all)];
  const table = rows(section(text, 'Proof'), PROOF, missing, { filled: ['Evidence', 'Kept as'] });
  const places = profileOf(f.root).tests;
  // Only what git lists: a name in node_modules keeps nothing.
  const files = !copy || !table.some(r => kept(r).length) ? [] : git(copy, ['ls-files', '-z', '-c', '-o', '--exclude-standard']).split('\0')
    .filter(name => name && matches(places, name)).map(name => path.join(copy, name)).filter(file => fs.statSync(file, { throwIfNoEntry: false })?.isFile());
  const [code, prose] = [false, true].map(is => files.filter(file => /\.(md|txt)$/i.test(file) === is).map(file => fs.readFileSync(file, 'utf8')).join('\n'));
  for (const r of table) {
    const scenario = all.find(s => s.Id === r.Id), result = r.Result.toLowerCase(), file = ownFile(f, r.Evidence), names = kept(r);
    if (!scenario) {
      missing.push(`"${r.Id}" is no scenario of plan.md or "## Added"`);
      continue;
    }
    missing.push(...oneOf(r, 'Result', RESULTS));
    if (result === 'fail') missing.push(`${r.Id} fails: repair it and see it work`);
    if (result === 'pass' && r.Evidence && !file) missing.push(`${r.Id}: the evidence ${r.Evidence} is not a file in the feature's folder`);
    if (result === 'left by user' && !answered(f, q => named(q, r.Id), 'оставить')) missing.push(`only the user leaves ${r.Id}: ask in the question dialog with its id, the last answer is exactly "Оставить"`);
    if (review?.failed.includes(r.Id) && (result === 'not checked' || (result === 'pass' && file && modified(file) <= Date.parse(review.t))))
      missing.push(`${r.Id}: the checker saw it fail, it needs evidence newer than review.md`);
    const bug = scenario.From.toLowerCase() === 'bug', lost = copy ? names.filter(name => !named(code, name) && !named(prose, name)) : [];
    if (bug && r['Kept as'] && !names.length) missing.push(`${r.Id} is a bug: "Kept as" needs the test that keeps it`);
    missing.push(...lost.map(name => `${r.Id}: ${name} is not found in ${places.join(', ') || 'any place, the profile names none under "tests",'} of the copy`));
    if (bug && copy && names.length && !lost.length && !byHand(r) && !names.some(name => named(code, name)))
      missing.push(`${r.Id} is a bug: only .md or .txt files hold ${names.join(', ')}, and nothing runs them. Keep it as a test that runs, or say why only a person can check it: "${names[0]} (by hand: <reason>)"`);
  }
  missing.push(...all.filter(s => !table.some(r => r.Id === s.Id)).map(s => `${s.Id} has no row in "## Proof"`));
  return [
    ...(approved(f) ? [] : ['the plan is not approved, or plan.md was changed since: the user says "Утверждаю план"']),
    ...missing.map(m => `proof.md: ${m}`),
    ...(copy ? [] : ['there is no copy: step.js work']),
    ...(unreviewed(f) ? ['no checker has reported since the last step.js work: start a new projector:checker with its second job, or ask the last one for its table (SendMessage). '
      + 'If the trial build cannot start, its verdict on those scenarios is "not seen". Without a checker: "Checker: no, <reason>" in plan.md, and a new approval'] : []),
  ];
}

// What `check` refuses beside the proof. `seen`: the changes of the copy.
function unready(f, seen) {
  const copy = copyOf(f), profile = profileOf(f.root), text = read(f, 'proof.md'), { bare, stale } = guides(copy, seen);
  // Deleted code counts too, `seen.files` leaves it out.
  const changed = git(copy, ['diff', '--name-only', '-z', '--no-renames', seen.from, seen.tree]).split('\0').filter(Boolean), code = changed.some(name => written(profile, name));
  const release = currentWork(f).branch.startsWith('release/'), program = programCode(copy, seen);
  // A release brings nothing new. Otherwise the lines in which a new test could stand.
  const news = code && !release
    && added(copy, seen, file => matches(profile.tests, file)).lines.map(l => l.text).join('\n');
  const where = profile.tests.join(', ') || 'a place the profile names under "tests", it names none';
  const still = [...section(text, 'Guides').matchAll(/^- *`?(.+?)[`/]* *: *\S/gm)].map(m => m[1]);
  return [
    ...(!profile.checks.length && changed.some(name => isCode(profile, name))
      ? ['the profile has no checks, and code is not committed without: put the commands into specs/project.json, try them with step.js profile, the user says "Утверждаю профиль". The skill projector:connect says how'] : []),
    ...(code && !latest(f, 'ponytail')
      ? ['product code has changed, but ponytail ultra was not started since the last step.js work: call the Skill tool, skill "ponytail:ponytail", args "ultra", and go through the change with it'] : []),
    ...(news !== false && !rows(section(text, 'Proof'), PROOF).flatMap(kept).some(name => named(news, name))
      ? [`proof.md: product code has changed, so this branch brings at least one new test: a name under "Kept as" stands in a line it adds in ${where}`] : []),
    ...(program && !release && accepted(f) !== program
      ? ['the user has not accepted this code: show them a demo of the version in the copy, repair what they say. "Принимаю" accepts the code the copy then holds, a later change of the program needs both again'] : []),
    ...unfinished(f, seen),
    ...bare.map(dir => `${dir}: a new or touched folder needs an AGENTS.md, and a CLAUDE.md with the line "@AGENTS.md"`),
    ...stale.filter(dir => !still.includes(dir)).map(dir => `${dir}: files have changed here, the guide (AGENTS.md or AGENT.md) has not. Bring it in line, or write "- ${dir}: <reason>" under "## Guides" of proof.md`),
    ...profile.documents.filter(doc => !seen.files.some(name => matches([doc], name))).map(doc => `${doc} has not changed: write what the user will notice`),
  ];
}

// What the coding agent should know before it commits. `seen`: the changes of the copy.
function tells(f, seen) {
  const copy = copyOf(f), profile = profileOf(f.root), table = rows(section(read(f, 'proof.md'), 'Proof'), PROOF), review = latest(f, 'review');
  const time = name => modified(path.join(copy, name)), ids = test => table.filter(test).map(r => r.Id);
  const code = Math.max(...seen.files.filter(name => written(profile, name)).map(time));
  const old = r => { const file = ownFile(f, r.Evidence); return file && modified(file) < code; };
  const readmes = f.kind === 'bug' ? [] : fs.readdirSync(copy).filter(name => /^readme.*\.md$/i.test(name) && !seen.files.includes(name));
  return [
    ['The evidence is older than the code', ids(old), 'After repairs the scripts run whole, by hand and by eye only what failed runs again. Name the others in the pull request.'],
    ['The checker has not seen', review?.unseen ?? [], 'Say so to the user and in the pull request.'],
    ['Changed since the report of the checker', review ? seen.files.filter(name => time(name) > Date.parse(review.t)) : [], 'It has not seen this.'],
    ['Not changed', readmes, 'Right only if a reader of them learns nothing new.'],
    ['Result "not checked"', ids(r => r.Result.toLowerCase() === 'not checked'), 'Say so to the user and in the pull request.'],
    ['Not kept as a test', ids(r => !kept(r).length), 'Keep what somebody could break later.'],
    ['Kept by hand, at least in part', ids(byHand), 'No script runs that part. Say so to the user and in the pull request.'],
  ].filter(([, names]) => names.length).map(([what, names, hint]) => `${what}: ${names.join(', ')}. ${hint}`);
}

// ---- Where a feature stands. It runs at every message of the user, so a half-written file must not make it throw.

function state(f) {
  if (!isOpen(f)) return `${f.events.findLast(e => e.type === 'close').merged === false ? '' : 'merged and '}closed. Something new gets a new chat.`;
  if (!approved(f)) return 'the plan is not approved.';
  const all = results(f), counts = [...RESULTS, 'open'].map(r => [all.filter(s => s.result === r).length, r]).filter(([n]) => n);
  return `plan approved; ${all.length} scenarios: ${counts.map(c => c.join(' ')).join(', ')}${unreviewed(f) ? "; no checker's report yet" : ''}.`;
}

function standing(f, plugin, chatId) {
  const dir = slash(plugin), name = stage(f), missing = chatId && !loaded(f, chatId, name);
  return `Feature ${f.name}: ${state(f)} Skill: projector:${name}${missing ? ', not loaded in this chat yet, load it now' : ''}. Commands: node "${dir}/locks/step.js" status|work|check|close${chatId ? ` --chat ${chatId}` : ''}`;
}

module.exports = { TEXTS, added, answered, approved, baseOf, changes, chat, commandsOf, commits, connected, copyOf, decide, feature, features, featuresDir, findRoot, foldersOf, git, gitDir, guides, hide, hollow, inside, isOpen, isWork, lastWork,
  leaks, load, loaded, named, onlyStep, personal, phrase, planHash, planLacks, product, programCode, programs, proven, readEvents, record, recordChat, repairs, report, results, scenarios, secret, sha, shown, since, slash, standing, state, stub, tells, toPath, treeOf, uncommitted, unfinished,
  unguided, unlocked, unready };
