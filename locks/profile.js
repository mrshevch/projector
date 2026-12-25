'use strict';
// What is true of one project: the draft Claude writes, the record the user has approved, and how its paths and commands are matched. See docs/contract.md.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const slash = p => p.replace(/\\/g, '/');
const baseName = word => slash(word).split('/').pop().toLowerCase().replace(/\.(exe|cmd|bat)$/, '');
const START = /^(start-process|saps|start|invoke-item|ii)$/;
// What may stand before a program in a line.
const BEFORE = /^(\w+=.*|if|then|else|elif|do|while|until|!|time|env|command|exec|nohup|sudo|timeout|\d+[smh]?|xargs|-.*)$/s;

// ---- The form

const LINE = /^\S.*$/;
const list = (what, fits) => ({ what: `must be a list of ${what}`, fits: v => Array.isArray(v) && v.every(e => typeof e === 'string' && LINE.test(e) && fits(e)) });
const PATHS = list('paths from the root with "/": a folder ends in "/", a "*" stands only in a name without "/"', e => !/^\.{0,2}\/|\\|(^|\/)\.\.(\/|$)|\*.*\/|\/.*\*/.test(e));
const COMMANDS = list('commands, one line each', () => true);
// An entry that no command can ever match would leave that command unguarded.
const PROGRAMS = list('commands, each a program and plain words like `npm run deploy`: no quotes, variables, assignments or operators, nothing before the program such as sudo, env or time, and a "*" only at the end of the program. For the rest write a script and name it', entry => {
  const [first, ...words] = entry.trim().split(/\s+/), name = baseName(first);
  return !/["'`$&|;<>(){}]/.test(entry) && !/^#|=/.test(first) && !/\*./.test(first) && !words.some(w => /\*|^#/.test(w)) && name !== '' && ![first, name].some(w => BEFORE.test(w)) && !START.test(name);
});
const FIELDS = {
  main: { what: 'must be the name of the main branch', fits: v => typeof v === 'string' && /^[^\s:*?[\\~^-][^\s:*?[\\~^]*$/.test(v) },
  remote: { what: 'must be "github" or "none"', fits: v => v === 'github' || v === 'none' },
  free: PATHS, generated: PATHS, beside: PATHS, tests: PATHS, checks: COMMANDS, documents: PATHS,
  trial: { what: 'must be a text, it may be empty', fits: v => typeof v === 'string' },
  start: PROGRAMS, install: PROGRAMS, release: PROGRAMS,
};

// What is wrong with the form of a profile.
function lacks(draft) {
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) return ['the profile must be one JSON object'];
  return [
    ...Object.entries(FIELDS).flatMap(([name, { what, fits }]) => !Object.hasOwn(draft, name) ? `the field "${name}" is missing` : fits(draft[name]) ? [] : `"${name}" ${what}`),
    ...Object.keys(draft).filter(name => !Object.hasOwn(FIELDS, name)).map(name => `there is no field "${name}"`),
  ];
}

function draftOf(root) {
  const file = path.join(root, 'specs', 'project.json');
  if (!fs.existsSync(file)) throw Error(`there is no draft ${slash(file)}: the skill projector:connect says how to write it`);
  const bytes = fs.readFileSync(file);
  try {
    return { file, hash: crypto.createHash('sha256').update(bytes).digest('hex'), draft: JSON.parse(bytes.toString().replace(/^\uFEFF/, '')) };
  } catch (e) { throw Error(`${slash(file)} is not valid JSON: ${e.message}`); }
}

// ---- The record. In .git it is never published, all copies share it, and `git clean -xdf` leaves it.

const recordFile = (root, name) => path.join(root, '.git', 'projector', name);

// Through a rename, so that nobody reads half a file.
function writeWhole(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.${process.pid}`, JSON.stringify(value));
  fs.renameSync(`${file}.${process.pid}`, file);
}

const unusable = why => Object.assign(Error(`${why}. Load the skill projector:connect: write the draft specs/project.json, try it with step.js profile --chat <id>, then the user says "Утверждаю профиль". `
  + 'Until then only step.js, lines that only read, and the draft are free. The user can also say "Сними замки"'), { unusable: true });

function profileOf(root) {
  const file = recordFile(root, 'profile.json');
  let record;
  try { record = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {
    throw unusable(e.code === 'ENOENT' ? 'This project has no approved profile' : `The approved profile ${slash(file)} cannot be read`);
  }
  const wrong = [...(Date.parse(record?.t) ? [] : ['it has no time']), ...lacks(record?.profile)];
  if (wrong.length) throw unusable(`The approved profile ${slash(file)} is damaged: ${wrong.join(', ')}`);
  return { t: record.t, hash: record.hash, ...record.profile };
}

// Whether the locks hold here. Throws when they should but cannot.
function connected(root) {
  if (root === null) return false;
  // Not existsSync: it takes a file it may not read for none.
  if (fs.statSync(recordFile(root, 'profile.json'), { throwIfNoEntry: false })) return Boolean(profileOf(root));
  const features = path.join(root, 'specs', 'features');
  if (fs.existsSync(features) && fs.readdirSync(features).some(name => fs.existsSync(path.join(features, name, 'events.jsonl'))))
    throw unusable('This project has features, but no approved profile');
  return false;
}

// ---- Matching

const glob = text => text.split('*').map(RegExp.escape).join('[^/]*');
// "docs/": everything in it. "*.test.ts": a file name in any folder. Otherwise one file from the root.
const matches = (patterns, rel) => patterns.some(p => new RegExp(p.endsWith('/') ? `^${RegExp.escape(p)}` : p.includes('*') ? `(^|/)${glob(p)}$` : `^${RegExp.escape(p)}$`, 'i').test(rel));

// Whether a command of the profile is started, by itself or through Start-Process: the program, and every other word among the arguments.
// `own`: the arguments without the text a shell is handed, the commands in it come here by themselves. `as`: such a command as an argument of its shell,
// for entries like `bash scripts/deploy.sh`; `script` is then its first word, and the entry must name it, not only something behind it.
function hits(patterns, { name, own: args, as }, script) {
  if (as && hits(patterns, { name: as.name, own: as.args }, as.word)) return true;
  const start = START.test(name), programs = start ? args.map(baseName) : [name];
  // Start-Process may be handed several words in one.
  const [before, after] = start ? ['(^|[\\s,:\'"/])', '[\\s,\'"]|$'] : ['(^|/)', '$'];
  // Behind "--" stand the words for another program, unless nothing has been said yet: `node -- a.js`.
  const end = args.findIndex((a, i) => a === '--' && args.slice(0, i).some(b => !b.startsWith('-'))), said = end < 0 ? args : args.slice(0, end);
  return patterns.some(pattern => {
    const [first, ...words] = pattern.trim().split(/\s+/), program = baseName(first);
    const fits = (word, arg) => new RegExp(`${before}${RegExp.escape(slash(word).replace(/^(\.\/)+/, ''))}(${after}${word.startsWith('-') ? '|=' : ''})`, 'i').test(slash(arg));
    return programs.some(p => program.endsWith('*') ? p.startsWith(program.slice(0, -1)) : p === program)
      && words.every(word => (word.startsWith('-') || words.includes('--') ? args : said).some(arg => fits(word, arg)))
      && (script === undefined || words.some(word => fits(word, script)));
  });
}

module.exports = { BEFORE, FIELDS, START, baseName, connected, draftOf, hits, lacks, matches, profileOf, recordFile, slash, writeWhole };
