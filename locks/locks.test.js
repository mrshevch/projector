'use strict';
// Run: node --test "locks/*.test.js" (Node 24 takes no folder). Everything happens in throwaway repositories; `cargo` and `gh` are never called.
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const core = require('./core.js');
const { handle } = require('./lock.js');
const { run, unitTests } = require('./step.js');

const REAL_PLUGIN = path.join(__dirname, '..');
const CODER = { agent_id: 'a1', agent_type: 'projector:coder' }, OTHER = { agent_id: 'a9', agent_type: 'general-purpose' };
let base, root, plugin, copy, count = 0;

const sh = (dir, ...args) => {
  const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
};
const write = (dir, name, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
  fs.writeFileSync(path.join(dir, name), text);
};

before(() => {
  base = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), 'projector test-'));
  write(base, 'gitconfig', '[user]\n\tname = Tester\n\temail = private@example.org\n[init]\n\tdefaultBranch = main\n[core]\n\tautocrlf = false\n');
  process.env.GIT_CONFIG_GLOBAL = path.join(base, 'gitconfig');
  delete process.env.CLAUDE_PROJECT_DIR;
  root = path.join(base, 'True Start');
  plugin = path.join(base, 'Claude projects', 'Projector');
  fs.cpSync(path.join(REAL_PLUGIN, 'skills', 'feature', 'templates'), path.join(plugin, 'skills', 'feature', 'templates'), { recursive: true });
  sh(base, 'init', '-q', '--bare', 'origin.git');
  sh(base, 'clone', '-q', 'origin.git', root);
  for (const name of ['src/app.rs', 'src/AGENTS.md', 'old/AGENT.md', 'old/a.rs', 'old/b.rs', 'Cargo.toml', 'Cargo.lock', 'CHANGELOG.md', 'README.md', 'README.ru.md']) write(root, name, `${name}\n`);
  write(root, 'src/old.rs', '// shortcut: one language, add more when asked\n// TODO: an old one\n');
  write(root, 'docs/manual-checks.md', '- MT-7. Rest on the list.\n');
  write(root, '.gitignore', '/specs/\n/TODOS.md\n/.claude/\n');
  write(root, 'TODOS.md', 'private\n');
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '-m', 'first');
  sh(root, 'push', '-q', 'origin', 'main');
  core.programs.checks = [[process.execPath, '-e', 'console.log("checked")']];
});
after(() => fs.rmSync(base, { recursive: true, force: true, maxRetries: 5 }));

// One chat with its own feature and copy. `upTo`: steps before it count as finished.
let chat, f, folder;
const go = (...args) => run([...args, '--chat', chat], { cwd: root, plugin });
const reload = () => (f = core.feature(root, folder));
function open(kind = 'feature') {
  chat = `chat-${++count}`;
  folder = null;
  const r = run(['start', kind, `f${count}`, '--chat', chat], { cwd: root, plugin });
  assert.ok(r.ok, r.lines.join('\n'));
  folder = core.chat(root, chat).feature.dir;
  reload();
}
const add = (...events) => events.forEach(e => core.record(f, e));
const say = (text, more) => handle({ hook_event_name: 'UserPromptSubmit', session_id: chat, cwd: root, prompt: text, ...more }, { root, plugin });
const upTo = id => {
  reload();
  for (const s of core.STEPS) {
    if (s.id === id) return;
    if (core.finished(f, s.id) < 0) add({ type: 'done', step: s.id });
  }
};
const put = (name, text) => write(f.dir, name, text);
const tool = (tool_name, tool_input, more = {}) =>
  handle({ hook_event_name: 'PreToolUse', session_id: chat, cwd: root, tool_name, tool_input, ...more }, { root, plugin });
const bash = (command, more) => tool('Bash', { command }, more);
const refused = (r, why) => { assert.equal(r.code, 2, `should be refused: ${why}`); assert.match(r.err, why); };
const allowed = r => assert.equal(r.code, 0, r.err);
const missing = (id, note) => core.check(reload(), id, note);
const approve = () => { if (!fs.existsSync(path.join(f.dir, 'plan.md'))) put('plan.md', 'x'); add({ type: 'approve', what: 'plan', hash: core.sha(path.join(f.dir, 'plan.md')) }); };
// A feature with an approved plan and a real copy.
function work() {
  approve();
  const r = run(['work', '--chat', chat], { cwd: root, plugin });
  assert.ok(r.ok, r.lines.join('\n'));
  reload();
  copy = core.copyOf(f);
}
// What `check` writes when it passes.
const checked = (tree = core.treeOf(copy)) => { reload(); add({ type: 'check', tree }); };
const post = (tool_name, tool_input, more) => handle({ hook_event_name: 'PostToolUse', session_id: chat, cwd: root, tool_name, tool_input, ...more }, { root, plugin });
const skill = (args, more) => post('Skill', { skill: 'ponytail:ponytail', args }, more);
// A copy that needs no approval.
function prototype() {
  const r = go('work', `proto/${f.name}`);
  assert.ok(r.ok, r.lines.join('\n'));
  reload();
  return path.join(root, '.claude', 'worktrees', `${f.name}-proto-${f.name}`);
}
const events = type => core.readEvents(path.join(f.dir, 'events.jsonl')).filter(e => e.type === type);
const chatEvents = type => core.chat(root, chat).events.filter(e => e.type === type);

// Filled files, from the real templates.
const fill = (name, values) => {
  const file = path.join(f.dir, name);
  let text = fs.readFileSync(file, 'utf8');
  for (const [from, to] of values) { assert.ok(text.includes(from), `${name} holds no ${from}`); text = text.replaceAll(from, to); }
  fs.writeFileSync(file, text.replace(/\{\{[^}]*\}\}/g, 'filled 1'));
};
const change = (name, from, to) => {
  const file = path.join(f.dir, name), text = fs.readFileSync(file, 'utf8');
  assert.ok(text.includes(from), `${name} holds no ${from}`);
  fs.writeFileSync(file, text.replace(from, to));
};
function fillPlanning() {
  const bug = f.kind === 'bug';
  fill('requirements.md', [['{{user or assumption}}', 'assumption']]);
  fill('golden-path.md', []);
  put('mockups/a.html', 'a'); put('mockups/b.html', 'b');
  fill('research.md', bug ? [] : [['{{measured or forecast}}', 'measured'], ['{{link}}', 'https://example.org']]);
  fill('decisions.md', [['{{measured or forecast}}', 'forecast'], ["{{the user's choice}}", 'Two Threads (Recommended)']]);
  fill('plan.md', [['{{R1, R2}}', 'R1, R2'], ['{{every requirement marked "assumption" by its id, every fact marked "forecast", everything not checked}}', 'R1 and R2']]);
}

// ---- The shell line

test('shell lines are taken apart', () => {
  const names = (text, isBash = true) => core.commandsOf(text, isBash, 'C:/x').map(p => [p.name, ...p.args].join(' '));
  assert.deepEqual(names('cd "a b" && git -C "a b" commit -m "x; git push" 2>&1 | tail -3'),
    ['cd a b', 'git -C a b commit -m x; git push', 'tail -3']);
  assert.deepEqual(names('# git push --force\nFOO=1 git status # git push'), ['git status']);
  assert.deepEqual(names("cat > n.md <<'EOF'\ngit push --force\nEOF\ngit status"), ['cat', 'git status']);
  assert.deepEqual(names('git commit -m "$(cat <<\'EOF\'\nsay "git push --force"\ngit push --force\nEOF\n)"').map(n => n.split(' ')[0]), ['cat', 'git']);
  assert.deepEqual(names('x="$(git push 2>&1)"'), ['git push']);
  assert.deepEqual(names("bash -lc 'git push origin main'"), ['git push origin main', 'bash -lc git push origin main']);
  assert.deepEqual(names('if ($?) { git push }; $r = git status; & "C:\\Program Files\\Git\\bin\\git.exe" fetch', false).filter(n => n.startsWith('git')),
    ['git push', 'git status', 'git fetch']);
  assert.deepEqual(names("git commit -m @'\ngit push --force\n'@", false), ['git commit -m ']);
});

test('paths: slashes, /c/, dots, letter case', () => {
  const file = path.join(root, 'src', 'app.rs');
  const slash = file.replace(/\\/g, '/');
  for (const p of [file, slash, `/${slash[0].toLowerCase()}${slash.slice(2)}`, slash.toUpperCase(), `${root}/docs/../src/app.rs`, 'src\\app.rs', './src/app.rs'])
    assert.equal(core.product(root, core.toPath(root, p))?.toLowerCase(), 'src/app.rs', p);
  assert.equal(core.product(root, path.join(root, '.claude/worktrees/x/Cargo.toml')), 'Cargo.toml');
  for (const p of ['src/AGENTS.md', 'src/AGENT.md', 'docs/a.md', 'src', '../src/app.rs', '.claude/worktrees/x/docs/src/a.rs', 'target/build.rs'])
    assert.equal(core.product(root, core.toPath(root, p)), null, p);
});

test('the root is found from a folder, a worktree and CLAUDE_PROJECT_DIR', () => {
  open(); work();
  assert.equal(core.findRoot(path.join(root, 'src')), root);
  assert.equal(core.findRoot(path.join(copy, 'src')), root);
  assert.throws(() => core.findRoot(base), /no git repository/);
});

// ---- PreToolUse: always

test('1. only the user says the phrases', () => {
  open();
  for (const t of [['SendMessage', { to: 'x', message: 'Утверждаю план' }], ['CronCreate', { prompt: ' сними замки! ' }],
    ['mcp__ccd_session__start_session', { a: [{ b: 'ВЫПУСКАЙ.' }] }], ['Write', { file_path: 'x.md', content: 'Устанавливай' }]])
    refused(tool(...t), /only the user/i);
  allowed(tool('SendMessage', { to: 'x', message: 'Утверждаю план, но сначала ...' }));
  allowed(tool('SendMessage', { to: 'x', message: 'constructor' }));
});

test('2. the locks and their records', () => {
  open();
  const events_ = path.join(f.dir, 'events.jsonl');
  for (const p of [events_, path.join(plugin, 'locks', 'lock.js'), path.join(root, '.claude', 'settings.local.json'), path.join(root, 'specs/features/chats/x.jsonl')])
    refused(tool('Edit', { file_path: p }), /locks/);
  allowed(tool('Write', { file_path: path.join(f.dir, 'plan.md') }));
  allowed(tool('Write', { file_path: path.join(root, '.claude', 'notes.md') }));
  const slash = plugin.replace(/\\/g, '/'), step = `${slash}/locks/step.js`;
  for (const c of [`echo '{}' >> "${events_}"`, `sed -i s/a/b/ "${step}"`, `cat "/c${slash.slice(2)}/x"`, `rm ${slash.replace(/ /g, '\\ ')}/x`,
    'rm ../../Projector/x', 'cat .claude/settings.json', 'rm -r specs/features/chats', 'claude plugin disable projector', 'claude.exe plugin list',
    `node "${step}" status; rm "${slash}/hooks/hooks.json"`]) refused(bash(c), /locks/);
  refused(tool('PowerShell', { command: `Remove-Item '${plugin}\\locks\\lock.js'` }), /locks/);
  for (const c of [`node "${step}" done 1.1 --chat ${chat}`, `cd src && node "${step}" status`, 'claude --version', 'ls specs/features']) allowed(bash(c));
  allowed(tool('PowerShell', { command: `node '${plugin}\\locks\\step.js' status` }));
});

const NEVER = ['git push origin main', 'git push origin feat/x:main', 'git push origin HEAD:refs/heads/main', 'git push origin :main', 'git push --delete origin main',
  'git push', 'git push origin', 'git push -u origin HEAD', 'git push origin $(git branch --show-current)', 'git push origin "$B"', 'git push --follow-tags',
  'git push --force origin feat/x', 'git push -uf origin feat/x', 'git push --force-with-lease origin feat/x', 'git push --force-with-lease=a:b origin feat/x',
  'git push origin +feat/x', 'git push --all origin', 'git push --mirror', 'git -C "a b" -c x.y=z push origin main', 'git status && git push origin main 2>&1 | tail',
  'cd src; git push -f origin v1.2.3', '"C:/Program Files/Git/cmd/git.exe" push origin main', 'bash -c "git push origin main"',
  'gh pr merge 5 --squash --admin', 'gh api -X POST repos/a/b', 'gh api --method=DELETE repos/a/b', 'gh api repos/a/b -f x=y', 'gh api repos/a/b --input f.json',
  'gh api graphql -F query=@x'];
const ORDINARY = ['git log --grep commit', 'git status', 'git diff main', 'git log origin/main..HEAD', 'cargo test', 'grep -rn -- "--install" src', 'sha256sum TrueStart-Setup.exe',
  'gh run view 1 --log', 'gh pr view 5', 'gh pr create --title "git push --force" --body x', 'gh release view v1.2.3', 'gh release download v1.2.3 -p TrueStart-Setup.exe',
  'gh api repos/a/b', 'gh api -X GET search/issues -f q=x', 'git fetch origin main', 'git worktree list', 'git merge origin/main', 'git merge-base HEAD origin/main', 'git stash list',
  'echo "git push --force"', "cat > notes.md <<'EOF'\ngit push origin main\ntruestart.exe --install\nEOF", 'truestart.exe --status', 'git show HEAD^{tree}',
  'curl -LO https://example.org/TrueStart-Setup-0.1.0.exe', 'ls "C:/Program Files/TrueStart/unins000.exe"', 'python tests/manual/run.py MT-7', 'cargo run', 'rg "git commit" docs'];

test('3, 4. never, not even without locks', () => {
  open();
  say('Сними замки');
  for (const c of NEVER) refused(bash(c), /never/i);
});

test('ordinary commands pass, also in a new chat and in a new copy', () => {
  open(); work();
  for (const c of ORDINARY) { allowed(bash(c)); allowed(tool('mcp__terminal__run_in_terminal', { command: c }, { cwd: copy, session_id: 'new' })); }
});

test('5. publishing needs one "Выпускай" each time', () => {
  open();
  const publish = ['git push origin v1.2.3', 'git push --tags', 'git push origin --tags', 'git push origin refs/tags/x', 'git push origin tag v1.2.3', 'gh release create v1.2.3',
    'gh release edit v1.2.3 --draft=false', 'gh release delete v1.2.3', 'gh release upload v1.2.3 x', 'gh workflow run release.yml'];
  for (const c of publish) {
    refused(bash(c), /Выпускай/);
    say('Выпускай');
    refused(bash(`${c} && ${c}`), /Выпускай/);
    refused(bash('truestart.exe --install'), /Устанавливай/);
    allowed(bash(c));
  }
  refused(bash(publish[0]), /Выпускай/);
  assert.equal(chatEvents('used').length, publish.length);
});

test('6. installing needs one "Устанавливай" each time', () => {
  open();
  for (const [t, command] of [['Bash', './target/release/truestart.exe --install'], ['Bash', '"/c/Program Files/TrueStart/truestart.exe" --uninstall'], ['Bash', './TrueStart-Setup.exe /SILENT'],
    ['PowerShell', '& "C:\\x y\\TrueStart-Setup-0.2.0.exe"'], ['PowerShell', '& "C:\\Program Files\\TrueStart\\unins000.exe" /SILENT'], ['Bash', 'cargo run --release -- --install'],
    ['PowerShell', 'Start-Process -FilePath "C:\\x\\truestart.exe" -ArgumentList "--install" -Verb RunAs -Wait'], ['PowerShell', 'Start-Process .\\TrueStart-Setup.exe'],
    ['PowerShell', 'Start-Process pwsh -Verb RunAs -ArgumentList "-Command & \'C:\\x\\truestart.exe\' --install"'], ['Bash', 'cmd //c "truestart.exe --install"']]) {
    refused(tool(t, { command }), /Устанавливай/);
    say('Устанавливай');
    allowed(tool(t, { command }));
    refused(tool(t, { command }), /Устанавливай/);
  }
});

// ---- PreToolUse: unless unlocked

test('7. product code: feature, copy, plan, ponytail', () => {
  chat = 'without-feature';
  const edit = (file, who) => tool('Edit', { file_path: file }, who), main = path.join(root, 'src/app.rs');
  refused(edit(main), /no feature/i);
  open();
  refused(edit(main), /outside.*step\.js" work/);
  const proto = path.join(prototype(), 'src/app.rs');
  refused(edit(proto), /ponytail/); refused(edit(main), /outside/);
  skill('ultra');
  allowed(edit(proto)); refused(edit(main), /outside/);
  put('plan.md', 'the plan'); work();
  const file = path.join(copy, 'src', 'app.rs');
  allowed(edit(file)); allowed(edit(proto));
  refused(edit(main), /outside/); assert.ok(edit(main).err.includes(copy.replace(/\\/g, '/')));
  allowed(edit(path.join(root, 'docs/a.md'))); allowed(edit(path.join(copy, 'CHANGELOG.md'), OTHER)); allowed(edit(path.join(copy, 'src/AGENTS.md'), OTHER));
  put('plan.md', 'another plan');
  refused(edit(file), /not approved/); allowed(edit(proto));
  put('plan.md', 'the plan'); allowed(edit(file));

  for (const who of [CODER, OTHER]) {
    refused(edit(file, who), /ponytail/);
    skill('full', who); skill('ultra', { ...who, agent_id: 'a2' }); post('Skill', { skill: 'x', args: 'ultra' }, who);
    refused(edit(file, who), /ponytail/);
    skill('ultra', who);
    allowed(edit(file, who));
  }
  allowed(edit(file.replace(/\\/g, '/').toUpperCase(), CODER));
  const notebook = who => tool('NotebookEdit', { notebook_path: path.join(copy, 'tests/x.ipynb') }, who);
  allowed(notebook(CODER)); refused(notebook({ agent_id: 'a3' }), /ponytail/);

  assert.ok(run(['resume', folder, '--chat', 'reopened'], { cwd: root, plugin }).ok); chat = 'reopened';
  refused(edit(file), /ponytail/);
  skill('full'); refused(edit(file), /ponytail/);
  skill('ultra'); allowed(edit(file));

  const theirs = file;
  open(); work(); skill('ultra');
  refused(edit(theirs), /outside/);
  fs.renameSync(copy, `${copy}-gone`);
  refused(edit(path.join(copy, 'src/app.rs')), /outside.*step\.js" work/);
  say('Сними замки');
  allowed(edit(main, CODER));
});

test('8. commit: the copy, the proof, the checked files', () => {
  const commit = (c = 'git commit -m "feat: x"', more = { cwd: copy }) => bash(c, more);
  open(); refused(commit('git commit -m x', {}), /no copy/);
  chat = 'without-feature'; refused(commit('git commit -m x', {}), /no feature/i);
  prove();
  refused(commit(), /check/);
  checked();
  allowed(commit());
  allowed(commit(`git -C "${copy}" commit -m x`, {}));
  allowed(commit(`cd "${copy.replace(/\\/g, '/')}" && git add -A && git commit -m x`, {}));
  allowed(commit(`cd .claude/worktrees/${f.name}/src && git commit -m x`, {}));
  refused(commit('git commit -m x', {}), /copy/);
  refused(commit(`cd "${copy}" && cd "${root}" && git commit -m x`, {}), /copy/);
  refused(commit(`(cd "${copy}" && ls); git commit -m x`, {}), /copy/);
  refused(commit(`git --git-dir="${root}/.git" commit -m x`), /copy/);
  refused(commit('git commit -m x', { cwd: prototype() }), /copy/);
  for (const who of [CODER, OTHER]) refused(commit('git commit -m x', { cwd: copy, ...who }), /chat/);

  put('proof.md', PROOF.replace('| S1 | pass', '| S1 | fail')); refused(commit(), /S1/);
  put('proof.md', PROOF); allowed(commit());
  put('plan.md', `${GOOD}\n`); refused(commit(), /not approved/);
  put('plan.md', GOOD); allowed(commit());
  write(copy, 'src/app.rs', 'fn opens_at_once() { /* through the shell */ }\n');
  refused(commit(), /check/);
  say('Сними замки');
  allowed(commit('git commit -m x', {}));
});

test('9. push and merge: what check has seen', () => {
  prove();
  const own = `feat/${f.name}`, push = `git push -u origin ${own}`, merge = 'gh pr merge 5 --squash --delete-branch', at = { cwd: copy };
  const save = message => { sh(copy, 'add', '-A'); sh(copy, 'commit', '-q', '-m', message); return sh(copy, 'rev-parse', 'HEAD^{tree}'); };
  const first = save('first');
  refused(bash(push), /check/); refused(bash(merge), /check/);
  checked(first);
  allowed(bash(merge));
  for (const c of [push, `git -C "${copy}" push -u origin ${own}`, `git push origin ${own}:refs/heads/${own} 2>&1 | tail -3`, `git -C "${copy}" push origin HEAD:${own}`]) allowed(bash(c));
  allowed(bash(`git push origin HEAD:${own}`, at)); refused(bash(`git push origin HEAD:${own}`), /check/);
  for (const c of [`git -C "a b" push origin ${own}`, 'git push origin feat/none', `git push origin "$B:${own}"`]) { refused(bash(c), /check/); assert.doesNotMatch(bash(c).err, /broken/); }

  prototype();
  for (const c of [`git push origin proto/${f.name}`, `git push origin proto/${f.name}:${own}`, `git push origin ${own}:refs/heads/proto/x`]) refused(bash(c), /prototype/i);
  sh(root, 'branch', 'unseen');
  refused(bash(`git push origin ${own} unseen`), /unseen/); refused(bash(`git push origin unseen:${own}`), /unseen/);

  for (const c of [`git push origin --delete ${own}`, `git push -d origin ${own}`, `git push origin :${own}`, `git push origin --delete proto/${f.name}`]) allowed(bash(c));
  for (const c of ['git push origin --delete feat/other', 'git push origin :feat/other', `git push origin -d ${own} feat/other`, 'git push origin --delete unseen']) refused(bash(c), /feature/);

  refused(bash(`git push origin ${own} v1.2.3`), /Выпускай/);
  say('Выпускай');
  refused(bash('git push origin unseen v1.2.3'), /check/);
  allowed(bash(`git push origin ${own} v1.2.3`));
  assert.equal(chatEvents('used').length, 1, 'a refusal uses nothing up');

  write(copy, 'docs/new.md', 'x\n'); const second = save('second');
  refused(bash(push), /check/); refused(bash(`git push -odd origin ${own}`), /check/); refused(bash(merge), /check/);
  checked(second); allowed(bash(push)); allowed(bash(merge));
  sh(copy, 'reset', '-q', '--hard', 'HEAD~1');
  allowed(bash(push)); refused(bash(merge), /check/);
  sh(copy, 'reset', '-q', '--hard', 'HEAD@{1}');
  put('proof.md', PROOF.replace('| S3 | pass', '| S3 | fail')); refused(bash(merge), /S3/); allowed(bash(push));
  put('proof.md', PROOF);

  const cwd = base;
  for (const who of [CODER, OTHER]) for (const c of [push, merge, `git push origin --delete ${own}`]) { refused(bash(c, who), /chat/); refused(bash(c, { ...who, cwd }), /chat/); }
  fs.renameSync(copy, `${copy}-gone`);
  refused(bash(merge), /no copy/); allowed(bash(`git push origin --delete ${own}`));
  chat = 'without-feature';
  refused(bash(push), /no feature/i); refused(bash(merge), /no feature/i);
  open(); say('Сними замки');
  allowed(bash('git push origin feat/none')); allowed(bash(merge));
});

test('10. what an agent may not run', () => {
  open(); work();
  for (const who of [CODER, OTHER]) {
    for (const c of ['gh pr view 5', 'git commit -m x', 'git push origin feat/x', 'git tag', 'git merge x', 'git rebase x', 'git reset --hard', 'git checkout -- src', 'git switch x', 'git -C "a b" stash',
      'cargo run', 'cargo run --release', './target/debug/truestart.exe', 'Start-Process truestart.exe']) refused(bash(c, who), /chat/);
    for (const c of ['git status', 'git diff', 'git log --grep commit', 'git show HEAD', 'cargo test', 'cargo clippy --all-targets -- -D warnings', 'grep -rn truestart.exe src']) allowed(bash(c, who));
    const outside = { ...who, cwd: base };
    for (const c of ['git checkout x', 'git commit -m x', 'git stash']) allowed(bash(c, outside));
    for (const c of [`cd "${base}" && git checkout x`, `(cd "${base}" && git checkout x)`, `git -C "${base}/x y" reset --hard`]) allowed(bash(c, who));
    for (const c of [`git -C "${copy}" checkout x`, `cd "${root}/src" && git checkout x`, `git --git-dir="${root}/.git" checkout x`, `git --git-dir "${root}/.git" checkout x`, 'gh pr view 5', 'truestart.exe'])
      refused(bash(c, outside), /chat/);
    for (const c of [`(cd "${base}" && ls); git reset --hard`, 'x="$(cd .. && pwd)"; git reset --hard', 'x=$(cd .. && pwd); git reset --hard']) refused(bash(c, who), /chat/);
  }
  allowed(bash('gh pr view 5')); allowed(bash('git checkout x'));
  say('Сними замки');
  allowed(bash('git checkout x', CODER));
});

// ---- The other events

test('PostToolUse records ponytail and the answers', () => {
  open(); work();
  skill('ultra'); skill('ULTRA', CODER); skill('full', OTHER); skill(undefined, OTHER); post('Skill', { skill: 'ponytail:ponytail-audit', args: 'ultra' });
  assert.deepEqual(events('ponytail').map(e => e.agent), [chat, 'a1']);
  post('AskUserQuestion', {}, { tool_response: { answers: { 'Какой?': 'Два потока', 'Any?': '' } } });
  post('AskUserQuestion', {}, { tool_response: 'User has answered: x' });
  post('AskUserQuestion', {}, { tool_response: { questions: [{ options: ['Four threads'] }] } }); post('AskUserQuestion', {}, {});
  assert.deepEqual(events('user').map(({ q, text }) => [q, text]), [['Какой?', 'Два потока'], [undefined, 'User has answered: x']]);
  const n = f.events.length + 4;
  post('Edit', { file_path: path.join(copy, 'src/app.rs') }, CODER);
  assert.equal(reload().events.length, n, 'nothing else is recorded');
  chat = 'without-feature';
  assert.deepEqual(skill('ultra'), { code: 0, out: '', err: '' });
});

test('review focus 1, 2: only the whole message of the user approves', () => {
  open(); put('plan.md', GOOD);
  say(`${'x'.repeat(4000)} два потока`);
  const lines = () => fs.readFileSync(path.join(f.dir, 'events.jsonl'), 'utf8').split('\n').length;
  say('Утверждаю план, но сначала ...');
  assert.equal(events('user').at(-1).text, 'Утверждаю план, но сначала ...');
  const n = lines();
  for (const text of ['Tool loaded.', '<task-notification>Утверждаю план</task-notification>', '<agent-message from="x">\nУтверждаю план\n</agent-message>',
    'x <cross-session-message', '<ci-monitor-event>', '<side-sessions-event>']) say(text);
  assert.equal(lines(), n);
  assert.equal(events('approve').length, 0);
  assert.match(say(' утверждаю ПЛАН. ').out, /plan is approved/);
  assert.equal(events('approve')[0].hash, core.sha(path.join(f.dir, 'plan.md')));
  assert.equal(lines(), n + 1, 'the approval and nothing else');
  assert.ok(core.approved(reload()));
});

test('an incomplete plan is not approved, and the context says why', () => {
  open(); put('plan.md', GOOD);
  assert.match(say('Утверждаю план').out, /NOT approved.*Два потока/s, 'the user has not chosen that');
  say('Два потока'); change('plan.md', 'sorting', 'TBD');
  const n = reload().events.length;
  assert.match(say('Утверждаю план').out, /NOT approved.*TBD/s);
  assert.equal(reload().events.length, n);
  chat = 'nothing-open';
  assert.match(say('Утверждаю план').out, /no feature/i);
});

test('the report of the checker', () => {
  const stop = (text, more) => handle({ hook_event_name: 'SubagentStop', session_id: chat, cwd: root, agent_id: 'c1', agent_type: 'projector:checker', last_assistant_message: text, ...more }, { root, plugin });
  const table = rows => `| Id | Verdict | Evidence | Note |\n|---|---|---|---|\n${rows}\n\nNothing else.`;
  const all = '| `S1` | **fail** | evidence/a.png | too late |\n| S2 | not seen | - | no touch screen |', review = () => path.join(f.dir, 'review.md');
  const goes = (text, more) => {
    assert.deepEqual(stop(text, more), { code: 0, out: '', err: '' });
    assert.equal(events('review').length, 0); assert.equal(fs.existsSync(review()), false);
  };
  const held = (text, why) => {
    const { block, ...rest } = stop(text);
    assert.deepEqual(rest, { code: 0, out: '', err: '' }); assert.match(block, why); assert.equal(events('review').length, 0); assert.equal(fs.existsSync(review()), false);
  };
  open(); put('plan.md', GOOD);
  goes('| Id | Do | See | From |');
  approve(); goes(table(all));
  work();
  for (const text of ['BLOCKED: the trial build does not start', '**BLOCKED:** x', '\nNEEDS_CONTEXT: x']) goes(text);
  goes('DONE', CODER);
  goes(table('| S1 | pass | x | |'), { stop_hook_active: true });
  put('plan.md', `${GOOD}\n`); goes(table(all)); goes('no table'); put('plan.md', GOOD);

  held(table('| S1 | pass | x | |'), /S2/); assert.doesNotMatch(stop(table('| S1 | pass | x | |')).block, /S1/);
  held(table(all.replace('not seen', 'maybe')), /S2/);
  held(table(`${all}\n| S2 | failed | x | |`), /S2/);
  held('Everything works. BLOCKED: no', /S1.*S2/);
  put('proof.md', PROOF); held(table(all), /S3/); fs.rmSync(path.join(f.dir, 'proof.md'));

  const text = table(`${all}\n| S9 | fail | x | no scenario |`).replace(/\n/g, '\r\n');
  assert.deepEqual(stop(text, { stop_hook_active: true }), { code: 0, out: '', err: '' });
  assert.deepEqual(events('review').map(e => e.failed), [['S1']]);
  assert.equal(fs.readFileSync(review(), 'utf8'), text);
  stop(table('| S1 | PASS | x | |\n| S2 | Fail | x | |\n| S2 | pass | x | a | b |'), { agent_type: 'checker' });
  assert.deepEqual(events('review').at(-1).failed, ['S2'], 'the worse one counts');

  refused(tool('Write', { file_path: review() }), /review\.md/); refused(tool('Edit', { file_path: review().toUpperCase() }, CODER), /review\.md/);
  allowed(tool('Write', { file_path: path.join(f.dir, 'evidence/review.md') })); allowed(tool('Write', { file_path: path.join(copy, 'docs/review.md') }));
  allowed(bash(`cat "${review()}"`));

  say('Сними замки');
  refused(tool('Write', { file_path: review() }), /review\.md/);
  assert.deepEqual(stop('no table'), { code: 0, out: '', err: '' }); assert.equal(events('review').length, 2);
  const log = path.join(f.dir, 'events.jsonl'), good = fs.readFileSync(log);
  fs.appendFileSync(log, 'broken\n');
  const { code, out, err, block } = stop('no table');
  fs.writeFileSync(log, good);
  assert.deepEqual([code, out, block], [1, '', undefined]); assert.match(err, /The lock is broken/);
  chat = 'without-feature';
  assert.deepEqual(stop('no table'), { code: 0, out: '', err: '' });
});

test('the line of context', () => {
  open();
  const slash = plugin.replace(/\\/g, '/');
  const { out } = say('x'.repeat(6000));
  assert.ok(out.includes(`step 1.1: `) && out.includes(`${slash}/skills/feature/1-brainstorm.md`) && out.includes(`node "${slash}/locks/step.js" done 1.1 --chat ${chat}`), out);
  assert.equal(events('user').at(-1).text.length, 5000);
  chat = 'fresh';
  assert.ok(say('hello').out.includes(`start <feature|bug> <short-name> --chat fresh`));
  assert.equal(fs.existsSync(path.join(root, 'specs/features/chats/fresh.jsonl')), false);
});

test('review focus 4: a compacted, reopened or new chat', () => {
  open(); upTo('5');
  const start = (source, session_id = chat) => handle({ hook_event_name: 'SessionStart', session_id, cwd: root, source }, { root, plugin }).out;
  for (const source of ['resume', 'compact']) assert.match(start(source), /step 5: .*3-bugs\.md.*again/s);
  for (const text of [start('startup', 'n1'), start('clear', 'n2'), start('compact', 'n3')]) {
    assert.match(text, /projector:feature/);
    assert.match(text, new RegExp(`resume ${folder} --chat n\\d`));
  }
  add(...core.STEPS.map(s => ({ type: 'done', step: s.id })));
  assert.doesNotMatch(start('startup', 'n1'), new RegExp(`resume ${folder} `));
});

test('review focus 5: two chats, two features', () => {
  open(); const one = chat; open(); const two = chat; upTo('6');
  assert.match(say('x').out, /step 6/);
  chat = one;
  assert.match(say('x').out, /step 1\.1/);
  const r = run(['status'], { cwd: root, plugin });
  assert.ok(!r.ok && /--chat/.test(r.lines.join()));
  assert.ok(run(['resume', folder, '--chat', one], { cwd: root, plugin }).ok);
  assert.match(say('x').out, /step 6/);
  assert.notEqual(one, two);
});

test('a broken line refuses and names file and line', () => {
  open();
  for (const line of ['{"t":"x","type":', 'null', '{"t":"x"}']) {
    const file = path.join(f.dir, 'events.jsonl'), good = fs.readFileSync(file);
    fs.appendFileSync(file, `${line}\n`);
    refused(bash('ls'), /The lock is broken: .*events\.jsonl, line 2.*Projector folder/s);
    assert.match(say('x').out, /The lock is broken: .*line 2/s);
    fs.writeFileSync(file, good);
  }
  allowed(bash('ls'));
});

// ---- The real process, as hooks.json calls it

test('hooks.json through Git Bash, UTF-8 bytes, paths with spaces', () => {
  const { hooks } = JSON.parse(fs.readFileSync(path.join(REAL_PLUGIN, 'hooks', 'hooks.json'), 'utf8'));
  const git = spawnSync('where', ['git'], { encoding: 'utf8' }).stdout.split(/\r?\n/).find(p => /\\Git\\/.test(p));
  const shell = path.join(git.slice(0, git.indexOf('\\Git\\') + 5), 'bin', 'bash.exe');
  const call = (event, input, at = REAL_PLUGIN, input_ = JSON.stringify({ hook_event_name: event, session_id: chat, cwd: root, ...input })) => {
    const command = hooks[event][0].hooks[0].command.replaceAll('${CLAUDE_PLUGIN_ROOT}', at.replace(/\\/g, '/'));
    return spawnSync(shell, ['-c', command], { input: Buffer.from(input_, 'utf8'), env: { ...process.env, CLAUDE_PROJECT_DIR: root }, encoding: 'utf8' });
  };
  open(); work();
  call('UserPromptSubmit', { prompt: 'Выпускай' });
  assert.equal(chatEvents('approve')[0].what, 'release');
  const { hookSpecificOutput: out } = JSON.parse(call('UserPromptSubmit', { prompt: 'Привет, мир' }).stdout);
  assert.equal(out.hookEventName, 'UserPromptSubmit');
  assert.match(out.additionalContext, /step 1\.1/);
  assert.equal(events('user').at(-1).text, 'Привет, мир');
  assert.match(JSON.parse(call('SessionStart', { source: 'startup' }).stdout).hookSpecificOutput.additionalContext, /projector:feature/);
  assert.equal(call('PostToolUse', { tool_name: 'Skill', tool_input: { skill: 'ponytail:ponytail', args: 'ultra' }, ...CODER }).stdout, '');
  assert.equal(events('ponytail').length, 1);

  const edit = { tool_name: 'Edit', tool_input: { file_path: path.join(copy, 'src', 'app.rs') } };
  const no = call('PreToolUse', edit);
  assert.equal(no.status, 2); assert.match(no.stderr, /ponytail/);
  assert.equal(call('PreToolUse', { ...edit, ...CODER }).status, 0);
  const phrase = call('PreToolUse', { tool_name: 'SendMessage', tool_input: { message: 'Утверждаю план' } });
  assert.equal(phrase.status, 2); assert.match(phrase.stderr, /"Утверждаю план"/);
  assert.equal(call('PreToolUse', { tool_name: 'Bash', tool_input: { command: 'git status' }, cwd: copy }).status, 0);
  assert.equal(call('PreToolUse', edit, path.join(base, 'no such folder')).status, 2);
  assert.equal(call('PreToolUse', {}, REAL_PLUGIN, 'not json').status, 2);

  const hold = call('SubagentStop', { agent_type: 'projector:checker', last_assistant_message: 'Готово' });
  put('plan.md', GOOD); approve();
  const held = call('SubagentStop', { agent_type: 'projector:checker', last_assistant_message: 'Готово' }), { decision, reason, ...rest } = JSON.parse(held.stdout);
  assert.deepEqual([hold.status, hold.stdout, held.status, decision, rest], [0, '', 0, 'block', {}]); assert.match(reason, /S1, S2/);
  for (const r of [call('SubagentStop', {}, path.join(base, 'no such folder')), call('SubagentStop', {}, REAL_PLUGIN, 'not json')]) assert.deepEqual([r.status, r.stdout], [1, '']);
  for (const [agent, runs] of [['projector:checker', true], ['checker', true], ['projector:coder', false], ['fact-checker', false]])
    assert.equal(new RegExp(hooks.SubagentStop[0].matcher).test(agent), runs, agent);
  const matcher = new RegExp(`^(${hooks.PreToolUse[0].matcher})$`);
  for (const t of ['Edit', 'NotebookEdit', 'PowerShell', 'mcp__terminal__run_in_terminal', 'mcp__scheduled-tasks__create_scheduled_task']) assert.match(t, matcher);
});

// ---- step.js

test('start, resume, order, skip, status, private history', () => {
  chat = 'steps';
  for (const args of [['start', 'feature', 'Bad Name'], ['start', 'thing', 'x'], ['start', 'feature'], ['resume', 'nothing'], ['nonsense'], ['done', '1.1']]) assert.equal(go(...args).ok, false, args.join(' '));
  assert.equal(run(['start', 'feature', 'x'], { cwd: root, plugin }).ok, false);
  assert.equal(run(['start', 'feature', 'x', '--chat', '../x'], { cwd: root, plugin }).ok, false);
  open('bug');
  assert.equal(fs.readdirSync(f.dir).some(n => n.endsWith('.bug.md')), false);
  assert.equal(fs.readdirSync(f.dir).some(n => /^(AGENTS|CLAUDE)\.md$/.test(n)), false, 'the guides are no templates');
  assert.equal(fs.readFileSync(path.join(f.dir, 'research.md'), 'utf8'), fs.readFileSync(path.join(plugin, 'skills/feature/templates/research.bug.md'), 'utf8'));
  assert.match(go('done', '1.3').lines.join(), /step 1\.1/);
  put('requirements.md', '## Promised before\nNone: nothing near it\n');
  const done = go('done', '1.1');
  assert.ok(done.ok && !/Warning/.test(done.lines.join()), done.lines.join('\n'));
  assert.match(done.lines.join(), /step 1\.2/);
  const history = path.join(plugin, 'history.git');
  assert.equal(sh(root, `--git-dir=${history}`, 'log', '-1', '--format=%s'), `${f.name}: step 1.1`);
  assert.match(sh(root, `--git-dir=${history}`, 'ls-files'), /TODOS\.md[^]*events\.jsonl/);
  reload(); upTo('1.4');
  assert.equal(go('skip', '1.4').ok, false);
  assert.equal(go('skip', '1.6', 'why not').ok, false);
  assert.ok(go('skip', '1.4', 'no', 'screen').ok);
  assert.equal(events('skip')[0].note, 'no screen');
  assert.match(go('done', '1.9').lines.join('\n'), /step 1\.5/);
  assert.doesNotMatch(go('status').lines.join('\n'), /B1/, 'the row of the template is no bug');
  put('bugs.md', '| Id | Seen | Expected | Test | From | Tries | Status |\n|---|---|---|---|---|---|---|\n| B1 | x | y | MT-7 | run | 0 | open |\n');
  assert.match(go('status').lines.join('\n'), /1\.4 .*no screen[^]*B1/);
  open();
  assert.match(go('skip', '1.4', 'x').lines.join(), /only 1\.5/);
});

test('work: an approved plan, a copy from origin/main, a later branch, found from inside', () => {
  open();
  for (const branch of [[], ['release/0.2.0'], ['prototype']]) assert.match(go('work', ...branch).lines.join(), /not approved/);
  assert.equal(sh(prototype(), 'branch', '--show-current'), `proto/${f.name}`);
  assert.equal(core.copyOf(reload()), undefined);
  work();
  assert.equal(copy, path.join(root, '.claude', 'worktrees', f.name));
  assert.equal(sh(copy, 'branch', '--show-current'), `feat/${f.name}`);
  assert.equal(sh(copy, 'rev-parse', 'HEAD'), sh(root, 'rev-parse', 'origin/main'));
  assert.equal(spawnSync('git', ['config', `branch.feat/${f.name}.merge`], { cwd: copy }).status, 1, 'must not track origin/main');
  assert.match(run(['status'], { cwd: path.join(copy, 'src'), plugin }).lines.join('\n'), new RegExp(f.name));
  assert.match(run(['status'], { cwd: f.dir, plugin }).lines.join('\n'), new RegExp(f.name));
  assert.ok(go('work', 'release/0.2.0').ok);
  reload();
  assert.notEqual(core.copyOf(f), copy);
  assert.equal(sh(core.copyOf(f), 'branch', '--show-current'), 'release/0.2.0');
});

test('check also runs the unit tests in tests/, if there are any', () => {
  const dir = path.join(base, 'cargo');
  write(dir, 'tests/manual/run.py', 'x');
  assert.deepEqual(unitTests(dir), []);
  write(dir, 'tests/menu/main.rs', 'x');
  assert.deepEqual(unitTests(dir), [['cargo', 'test', '--test', '*']]);
});

test('review focus 3 and check: failed command, personal data, the tree', () => {
  open(); work();
  const check = () => run(['check', '--chat', chat], { cwd: root, plugin });
  write(copy, 'src/app.rs', 'new\n');
  write(copy, 'src/new.rs', 'new\n');
  write(copy, 'Cargo.lock', 'changed by cargo\n');
  write(copy, 'CHANGELOG.md', 'by the chat\n');
  const index = path.join(core.gitDir(copy), 'index'), real = fs.readFileSync(index);
  const good = check();
  assert.ok(good.ok, good.lines.join('\n'));
  assert.deepEqual(fs.readFileSync(index), real, 'the real index is untouched');
  assert.match(fs.readFileSync(path.join(f.dir, 'check.log'), 'utf8'), /checked/);
  sh(copy, 'add', '-A');
  assert.equal(events('check')[0].tree, sh(copy, 'write-tree'));

  for (const secret of [os.userInfo().username, os.homedir().toUpperCase(), os.homedir().replace(/\\/g, '/'), 'private@example.org']) {
    write(copy, 'docs/new.md', `by ${secret}\n`);
    assert.match(check().lines.join('\n'), /personal data/, secret);
  }
  fs.rmSync(path.join(copy, 'docs/new.md'));
  assert.ok(check().ok);
  sh(copy, 'commit', '-q', '-m', 'from private@example.org');
  assert.match(check().lines.join('\n'), /personal data/);
  sh(copy, 'commit', '-q', '--amend', '-m', 'clean');
  assert.ok(check().ok);

  const before_ = events('check').length, commands = core.programs.checks;
  core.programs.checks = [[process.execPath, '-e', 'process.exit(1)'], ['no-such-program']];
  const bad = check();
  core.programs.checks = [[process.execPath, '-e', 'fs.writeFileSync("made.txt", "x")']];
  const moving = check();
  core.programs.checks = commands;
  assert.equal(bad.lines.filter(l => /failed/.test(l)).length, 2);
  assert.match(moving.lines.join('\n'), /while the check ran/);
  assert.equal(events('check').length, before_);
});

// ---- What is unfinished

test('what counts as a stub and what does not', () => {
  const kinds = {
    marker: ['// TODO: later', '    # FIXME', '/* HACK */', '<!-- XXX -->', '<!--TODO-->', '-- TBD', '; TODO: sign the setup', ' * TODO: b', 'todo!() // TODO'],
    'empty body': ['todo!()', 'todo!{}', 'todo!["x"]', 'unimplemented!("x")', 'unimplemented!{}', 'raise NotImplementedError', 'throw new NotImplementedException();',
      'throw new System.NotImplementedException();', "throw new NotImplementedError('x')", 'throw NotImplementedError()', "throw new Error('not implemented')", 'warn!("not yet implemented")'],
    'disabled test': ['#[ignore]', '#[ignore = "slow"]', '#[cfg_attr(windows, ignore)]', '#[cfg_attr(not(feature = "x"), ignore = "slow")]',
      '@pytest.mark.skip', '@pytest.mark.xfail', 'pytest.skip("x")', 'self.skipTest("x")', '@unittest.skip("x")', "it.skip('x', () => {", 'describe.only("x"', "test.todo('x')",
      "test.fixme('x')", "xit('x'", 'xdescribe("x"', 'it.skip.each([1])("x"', 'describe.only.each`', "test('x', { skip: true }, () => {", 't.Skip()', 't.SkipNow()', '@Disabled', '@Ignore', '[Ignore]', '[Ignore("slow")]'],
    shortcut: ['/// shortcut: only the default folder', '// dropped. shortcut: no scrolling'],
    none: ['let todo = list.len();', 'open("TODOS.md")', '// see TODOS.md', 'shortcut: Option<Key>, // the key', '#[serde(default)] shortcut: String', '#![allow(unused)] // all', 'iter.skip(1)',
      'it.skip(1)', 'return NotImplemented', 'except NotImplementedError:', 'catch (NotImplementedException) {', '#[cfg_attr(windows, allow(unused))] // ignore', 'skip: bool,', '// closes it for now', 'let XXX = 1;', 'process.exit(1)', '[Ignore, Keep]'],
  };
  for (const [kind, lines] of Object.entries(kinds)) for (const line of lines) assert.equal(core.stub(line)?.kind ?? 'none', kind, line);
  assert.equal(core.stub('  // dropped. shortcut: no scrolling \r').words, 'no scrolling');
  assert.equal(core.stub('\ttodo!() // soon\r').words, 'todo!() // soon');
});

test('what is unfinished stays out, until the user leaves it', () => {
  open(); work();
  const left = () => core.unfinished(reload()).map(l => l.split(' -> ')[0]);
  const answer = (q, text) => add({ type: 'user', q, text });
  const [body, marker, limit] = ['src/меню.rs:2, empty body: todo!()', 'src/меню.rs:4, marker: // TODO: b', 'src/меню.rs:5, shortcut: only ten rows fit,'];
  assert.deepEqual(left(), []);
  write(copy, 'src/меню.rs', 'fn a() {\r\n    todo!()\r\n}\r\n// TODO: b\r\n/// shortcut: only ten rows fit,\r\n/// scroll when somebody has more\r\n');
  write(copy, 'docs/a.md', '// TODO\n');
  assert.deepEqual(core.added(copy).lines[1], { file: 'src/меню.rs', line: 2, text: '    todo!()' });
  assert.deepEqual(left(), [body, marker, limit]);

  const question = 'In the menu:  `/// shortcut: only ten rows fit, scroll when somebody has more`. Leave it?';
  answer(question, 'Доделать'); say('Оставить'); answer('shortcut: only two rows fit,', 'Оставить'); answer(question, 'Оставить всё');
  assert.equal(left().length, 3);
  answer(question, 'Оставить'); answer('// TODO: b, and todo!()', 'Оставить');
  assert.deepEqual(left(), [body, marker]);
  answer(question, 'Доделать');
  assert.deepEqual(left(), [body, marker, limit], 'the last answer counts');
  answer(question, 'Оставить');
  assert.deepEqual(left(), [body, marker]);
  write(copy, 'src/меню.rs', '#[ignore = "needs a real screen"]\n// shortcut: x\n');
  answer('#[ignore = "needs a real screen"], // shortcut: x', 'оставить (Recommended)');
  assert.deepEqual(left(), ['src/меню.rs:2, shortcut: x']);

  fs.rmSync(path.join(copy, 'src/меню.rs'));
  fs.renameSync(path.join(copy, 'src/old.rs'), path.join(copy, 'src/a new.rs'));
  assert.deepEqual(left(), [], 'moved');
  sh(copy, 'add', '-A'); sh(copy, 'commit', '-q', '-m', 'moved');
  write(copy, 'src/b c.rs', '\n// shortcut: one language, add more when asked\n');
  assert.deepEqual(left(), ['src/b c.rs:2, shortcut: one language, add more when asked']);
  fs.rmSync(path.join(copy, 'src/b c.rs'));
  assert.deepEqual(left(), []);
});

test('words that decide nothing', () => {
  for (const words of ['TBD', 'TODO: ask', 'To be determined', 'to be defined', 'Implement later', 'handle all the edge cases', 'appropriate error handling', 'necessary validation'])
    assert.deepEqual(core.hollow(`Undo: ${words}\n`), [`"${words.replace(' ask', '')}" decides nothing`]);
  assert.deepEqual(core.hollow('TBD, then TBD, then handle\nedge cases').map(m => m.split('"')[1]), ['TBD', 'handle edge cases']);
  for (const words of ['the list of TODO items comes back', 'the heading "todo: today" comes back']) assert.deepEqual(core.hollow(words), []);
});

// ---- The guides

test('a new folder needs its guide, a touched one a true guide', () => {
  open(); work();
  const is = (bare, stale) => assert.deepEqual(core.guides(copy), { bare, stale });
  is([], []);
  for (const name of ['CHANGELOG.md', 'README.md', 'Cargo.lock']) { write(copy, name, 'new\n'); write(copy, `src/${name}`, 'new\n'); }
  write(copy, 'src/CLAUDE.md', '@AGENTS.md\n'); is([], []);
  write(copy, 'src/app.rs', 'new\n'); is([], ['src']);
  write(copy, 'src/AGENTS.md', 'new\n'); is([], []);
  write(copy, 'src/new/deep/a.rs', 'x\n'); is(['src/new', 'src/new/deep'], []);
  for (const dir of ['src/new', 'src/new/deep']) { write(copy, `${dir}/AGENTS.md`, 'x\n'); write(copy, `${dir}/CLAUDE.md`, 'see there\n'); }
  is(['src/new', 'src/new/deep'], []);
  for (const dir of ['src/new', 'src/new/deep']) write(copy, `${dir}/CLAUDE.md`, '@AGENTS.md\n');
  is([], []);
  write(copy, 'specs/x/a.md', 'ignored by git\n'); is([], []);
  fs.rmSync(path.join(copy, 'old/b.rs')); is([], ['old']); // its guide still has the old name

  write(copy, 'AGENTS.md', 'the root\n');
  const from = core.treeOf(copy);
  write(copy, 'build.rs', 'x\n');
  assert.deepEqual(core.guides(copy, { from, tree: core.treeOf(copy) }), { bare: [], stale: ['.'] });
});

// ---- The plan and the proof

const GOOD = `# Plan

## Goal

Was: x
Will be: y

## Promised before

- the list opens (source: docs/a.md:3)

## Scenarios

| Id | Do | See | From |
|---|---|---|---|
| S1 | rest on the row | one list | user |
| S2 | press on one row, release on another | nothing starts | assumption |

## Your decisions

| Id | Question | Chosen | Instead of |
|---|---|---|---|
| D1 | How many threads? | Два потока (Recommended) | one |

## Decided by Claude

- the name: short

## May get worse

10 KB more

## Will not be

sorting

Look: unchanged
Checker: no, one line changes
`;
const PROOF = `## Added

| Id | Do | See | From |
|---|---|---|---|
| S3 | press Esc | it closes | bug |

## Proof

| Id | Result | Evidence | Kept as |
|---|---|---|---|
| S1 | pass | \`evidence/a.txt\` | tests::opens_at_once, MT-7 |
| S2 | not checked | only the installed program shows it | - |
| S3 | pass | evidence/a.txt | MT-7 |
`;
// A feature whose plan is approved, with a copy in which PROOF holds.
function prove(kind, plan = GOOD) {
  open(kind); put('plan.md', plan); work();
  write(copy, 'src/app.rs', 'fn opens_at_once() {}\n');
  put('evidence/a.txt', 'x'); put('proof.md', PROOF);
}
const proven = () => core.proven(reload());
// `seconds` after the event, or after now.
const touch = (file, seconds, t = new Date()) => { const at = new Date(+new Date(t) + seconds * 1000); fs.utimesSync(file, at, at); };

test('a plan lacks a single thing', () => {
  const lacks = (from, to, why, kind = 'feature') => {
    open(kind); say('Пусть будет два потока.');
    const text = kind === 'bug' ? GOOD.replace('## Promised before', '## Cause\n\nsrc/a.rs:3 (evidence/a.txt)\n\n## Promised before') : GOOD;
    put('plan.md', text); assert.deepEqual(core.planLacks(reload()), []);
    assert.ok(text.includes(from), from); put('plan.md', text.replace(from, to));
    const m = core.planLacks(f); assert.equal(m.length, 1, `${from}: ${m.join(' / ')}`); assert.match(m[0], why); assert.match(m[0], /^plan\.md: /);
  };
  lacks('Was: x', 'Was:', /Was/);
  lacks(' (source: docs/a.md:3)', '', /source/);
  lacks('- the list opens (source: docs/a.md:3)', 'None:', /None/);
  lacks('| S2 |', '| S1 |', /S1.*twice/);
  lacks('| S2 |', '| R2 |', /S<number>/);
  lacks('| one list |', '| |', /See/);
  lacks('| assumption |', '| bug |', /From/);
  lacks('| assumption |', '| |', /From/);
  lacks(/\| S1 [^]*assumption \|\n/.exec(GOOD)[0], '', /no row/);
  lacks('Два потока (Recommended)', 'Четыре потока', /Четыре потока/);
  lacks('Два потока (Recommended)', '(Recommended)', /D1/);
  lacks('Два потока (Recommended)', '', /Chosen/);
  lacks(/\| Id \| Question[^]*one \|/.exec(GOOD)[0], 'None:', /Your decisions/);
  lacks('- the name: short', '', /Decided by Claude/);
  lacks('10 KB more', '', /May get worse/);
  lacks('sorting', '', /Will not be/);
  lacks('sorting', 'TBD', /TBD/);
  lacks('sorting', '{{x}}', /placeholder/);
  lacks('src/a.rs:3 (evidence/a.txt)', '', /Cause/, 'bug');
  lacks('Look: unchanged', 'Look: mockups/a.html', /a\.html/);
  lacks('Look: unchanged', 'Look: ../../../TODOS.md', /TODOS/);
  lacks('Look: unchanged', 'Look:', /Look/);
  lacks('Checker: no, one line changes', 'Checker: no', /Checker/);
  lacks('Checker: no, one line changes', 'Checker: maybe', /Checker/);
});

test('a plan is also complete with other words', () => {
  open(); say('Пусть будет два потока.');
  const passes = (text, why) => { put('plan.md', text); assert.deepEqual(core.planLacks(reload()), [], why); };
  passes(GOOD.replace('- the list opens (source: docs/a.md:3)', 'None: nothing near it'), 'no promise');
  passes(GOOD.replace(/\| Id \| Question[^]*one \|/, 'None: nothing to choose'), 'no decision');
  passes(`\uFEFF${GOOD.replace(/\n/g, '\r\n')}`, 'CRLF and a BOM');
  passes(`Look: Unchanged\nChecker: Yes\n\n${GOOD.replace(/Look:[^]*/, '')}`, 'both labels at the top');
  put('mockups/a.html', 'a');
  passes(GOOD.replace('Look: unchanged', 'Look: `mockups/a.html`'), 'a mockup');
  put('plan.md', GOOD.replace('sorting', '').replace('Was: x', 'Was: {{x}}'));
  assert.deepEqual(core.planLacks(f), ['plan.md: the placeholder {{x}} is still there'], 'first the placeholders');
  fs.rmSync(path.join(f.dir, 'plan.md'));
  assert.notEqual(core.planLacks(f).length, 0, 'no file');
});

test('the proof lacks a single thing', () => {
  prove();
  assert.deepEqual(proven(), []);
  assert.deepEqual(core.scenarios(f).map(s => [s.Id, s.From]), [['S1', 'user'], ['S2', 'assumption'], ['S3', 'bug']]);
  const lacks = (from, to, ...whys) => {
    assert.ok(PROOF.includes(from), from); put('proof.md', PROOF.replace(from, to));
    const m = proven(); assert.equal(m.length, whys.length, `${from}: ${m.join(' / ')}`);
    whys.forEach((why, i) => { assert.match(m[i], why); assert.match(m[i], /^proof\.md: /); });
  };
  lacks('| S3 | pass', '| S4 | pass', /S4.*no scenario/, /S3.*no row/);
  lacks('| S3 | press', '| S1 | press', /S1.*twice/, /S3.*no scenario/);
  lacks('| S3 | press', '| 3 | press', /S<number>/, /S3.*no scenario/, /3 has no row/);
  lacks('| bug |', '| Claude |', /From/);
  lacks('| Id | Do | See | From |', '| Id | Do | See |', /no row/, /S3.*no scenario/);
  lacks('| S1 | pass', '| S1 | fail', /S1/);
  lacks('| S1 | pass', '| S1 | good', /Result/);
  lacks('`evidence/a.txt`', 'evidence/none.txt', /none\.txt/);
  lacks('`evidence/a.txt`', '', /S1.*Evidence/);
  lacks('`evidence/a.txt`', 'evidence', /S1.*evidence/);
  lacks('`evidence/a.txt`', '../../../TODOS.md', /TODOS/);
  lacks('only the installed program shows it', '', /S2.*Evidence/);
  lacks('evidence/a.txt | MT-7', 'evidence/a.txt | -', /S3.*Kept as/);
  lacks('evidence/a.txt | MT-7', 'evidence/a.txt | ', /S3.*Kept as/);
  lacks('MT-7 |\n| S2', 'MT-8 |\n| S2', /MT-8/);
  lacks('tests::opens_at_once', 'tests::opens', /opens /);
  const left = ['| S2 | not checked', '| S2 | left by user', /S2/];
  lacks(...left); say('S21 bleibt'); lacks(...left);
  add({ type: 'user', q: 'Leave S2?', text: 'да' }); assert.deepEqual(proven(), [], 'left by the user');

  put('proof.md', PROOF.replace(/\| S3 .*\n/g, '')); assert.deepEqual(proven(), [], 'nothing was added');
  put('proof.md', PROOF);
  fs.rmSync(path.join(copy, 'docs/manual-checks.md')); assert.equal(proven().length, 2, 'MT-7 twice'); assert.match(proven()[0], /MT-7/);
  write(copy, 'tests/manual/list.md', 'MT-7\n'); assert.deepEqual(proven(), []);
  put('plan.md', `${GOOD}\n`);
  assert.equal(proven().length, 1); assert.match(proven()[0], /not approved/);
  put('plan.md', GOOD); assert.deepEqual(proven(), []);
  fs.renameSync(copy, `${copy}-gone`);
  assert.equal(proven().length, 1); assert.match(proven()[0], /no copy/);
});

test('the bug itself is kept as a test', () => {
  prove('bug');
  assert.deepEqual(core.scenarios(f).map(s => s.From), ['bug', 'assumption', 'bug']);
  assert.deepEqual(proven(), []);
  put('proof.md', PROOF.replace('tests::opens_at_once, MT-7', '-'));
  assert.equal(proven().length, 1); assert.match(proven()[0], /S1.*Kept as/);
});

test('the checker has reported, and what it saw failing is proven again', () => {
  prove('feature', GOOD.replace('Checker: no, one line changes', 'Checker: yes'));
  const no = why => { const m = proven(); assert.equal(m.length, 1, m.join(' / ')); assert.match(m[0], why); };
  const review = (...failed) => { add({ type: 'review', failed }); return f.events.at(-1).t; };
  const { type, branch, dir } = core.lastWork(f), evidence = path.join(f.dir, 'evidence/a.txt');
  no(/checker/);
  review(); assert.deepEqual(proven(), []);
  add({ type, branch: 'fix/later', dir }); no(/checker/);
  review(); assert.deepEqual(proven(), []);
  const at = core.since(f);
  add({ type, branch: 'release/0.2.0', dir }, { type, branch: 'proto/x', dir: '.claude/worktrees/none' });
  assert.deepEqual(proven(), [], 'a release and a prototype need no new report');
  assert.equal(core.since(f), at);
  assert.equal(core.lastWork(f).branch, 'release/0.2.0');
  assert.equal(core.copyOf(f), copy, 'a prototype is not the copy');

  const t = review('S1');
  touch(evidence, -5, t); no(/S1/);
  put('proof.md', PROOF.replace('| S1 | pass | `evidence/a.txt`', '| S1 | not checked | no time')); no(/S1/);
  put('proof.md', PROOF.replace('| S1 | pass', '| S1 | left by user')); no(/S1/);
  say('S1 bleibt so'); assert.deepEqual(proven(), []);
  put('proof.md', PROOF); touch(evidence, 5, t); assert.deepEqual(proven(), []);
  open(); assert.equal(core.since(f), -1);
});

test('what check tells without refusing', () => {
  for (const kind of ['feature', 'bug']) {
    prove(kind);
    const tells = () => core.tells(reload(), core.changes(copy)), is = (...whys) => {
      const m = tells(); assert.equal(m.length, whys.length, m.join(' / ')); whys.forEach((why, i) => assert.match(m[i], why));
    };
    const checked = PROOF.replace('| S2 | not checked | only the installed program shows it | -', '| S2 | pass | evidence/b.txt | MT-7');
    const readme = kind === 'feature' ? [/README\.ru\.md/] : [];
    put('evidence/b.txt', 'x'); put('proof.md', checked);
    write(copy, 'README.md', 'new\n');
    touch(path.join(copy, 'src/app.rs'), -10); touch(path.join(copy, 'README.md'), -10);
    is(...readme);
    assert.doesNotMatch(tells().join(), /README\.md/);
    touch(path.join(f.dir, 'evidence/a.txt'), -20); is(/older.*S1, S3/, ...readme);
    touch(path.join(f.dir, 'evidence/a.txt'), 0);
    add({ type: 'review', failed: [] }); is(...readme);
    touch(path.join(copy, 'README.md'), 5); is(/checker.*README\.md/, ...readme);
    touch(path.join(copy, 'README.md'), -10);
    write(copy, 'README.ru.md', 'new\n'); touch(path.join(copy, 'README.ru.md'), -10); is();
    put('proof.md', checked.replace('| S2 | pass', '| S2 | not checked')); is(/not checked.*S2/);
    put('proof.md', checked.replace('evidence/b.txt | MT-7', 'evidence/b.txt | -')); is(/test.*S2/);
  }
});

// ---- The steps: what passes, and the same without a single thing

test('every step refuses the untouched template', () => {
  for (const kind of ['feature', 'bug']) {
    open(kind); upTo('9'); say('yes');
    for (const id of ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '1.9', '3', '4', '5', '6', '7', '8'])
      assert.notEqual(missing(id).length, 0, `${kind} ${id}`);
  }
});

test('a feature and a bug filled in from the templates pass 1.1 to 1.9', () => {
  for (const kind of ['feature', 'bug']) {
    open(kind); fillPlanning();
    for (const { id } of core.STEPS.slice(0, 8)) {
      say('Two threads');
      const r = run(['done', id, '--chat', chat], { cwd: root, plugin });
      assert.ok(r.ok, `${kind} ${id}: ${r.lines.join('\n')}`);
    }
  }
});

test('planning steps lack a single thing', () => {
  const lacks = (id, name, from, to, why, kind = 'feature') => {
    open(kind); fillPlanning(); upTo(id); say('Two threads');
    assert.deepEqual(missing(id), [], `${kind} ${id}`);
    change(name, from, to);
    const m = missing(id);
    assert.equal(m.length, 1, `${id} ${why}: ${m.join(' / ')}`);
    assert.match(m[0], why);
  };
  lacks('1.1', 'requirements.md', '(source: filled 1)', '', /source/);
  lacks('1.1', 'requirements.md', 'filled 1 (source', '{{x}} (source', /placeholder/);
  lacks('1.2', 'requirements.md', 'Was: filled 1', 'Was:', /Was/);
  lacks('1.2', 'requirements.md', 'Evidence: filled 1', 'Evidence:', /Evidence/, 'bug');
  lacks('1.3', 'requirements.md', '| R2 |', '| R1 |', /R1.*twice/);
  lacks('1.3', 'requirements.md', '| R2 | quality', '| R2 | functional', /quality/);
  lacks('1.3', 'requirements.md', '| R2 | quality', '| R2 | nice', /Kind/);
  lacks('1.3', 'requirements.md', '| assumption |', '| Claude |', /From/);
  lacks('1.3', 'requirements.md', '| assumption |', '| |', /From/);
  lacks('1.3', 'requirements.md', 'functional | filled 1', 'functional | a | b', /cells/);
  lacks('1.4', 'golden-path.md', 'Undo: filled 1', 'Undo:', /Undo/);
  lacks('1.6', 'research.md', 'Lower bound: filled 1', 'Lower bound:', /Lower bound/);
  lacks('1.6', 'research.md', '| C2 |', 'C2', /three/);
  lacks('1.6', 'research.md', '| C0 |', '| C9 |', /C0/);
  lacks('1.6', 'research.md', 'filled 1 | measured', 'many | measured', /digit/);
  lacks('1.6', 'research.md', '| measured |', '| guessed |', /Basis/);
  lacks('1.6', 'research.md', 'https://example.org', 'somewhere', /link/);
  lacks('1.6', 'research.md', 'Cause: filled 1', 'Cause:', /Cause/, 'bug');
  lacks('1.7', 'decisions.md', 'Chosen: Two Threads (Recommended)', 'Chosen: Four threads', /Four threads/);
  lacks('1.7', 'decisions.md', 'Recommended: filled 1', 'Recommended:', /Recommended/);
  lacks('1.7', 'decisions.md', '| filled 1 | filled 1 | filled 1 | forecast |', '', /two/);
  lacks('1.7', 'decisions.md', 'Topic: render', 'Topic: other', /render/);
  lacks('1.8', 'plan.md', 'R1, R2', 'R1', /R2/);
  lacks('1.8', 'plan.md', '| T1 |', '| 1 |', /T<number>/);
  lacks('1.8', 'plan.md', '| R1, R2 | filled 1 |', '| R1, R2 | |', /Test/);
  lacks('1.9', 'plan.md', '## May get worse\n\nfilled 1', '## May get worse\n', /May get worse/);
  lacks('1.9', 'plan.md', 'R1 and R2', 'R1', /R2/);
  lacks('1.9', 'plan.md', 'R1, R2', 'R1', /R2/);
});

test('1.7: a topic not touched keeps its heading, with or without its Topic line', () => {
  open(); fillPlanning(); upTo('1.7'); say('Two threads');
  const cards = fs.readFileSync(path.join(f.dir, 'decisions.md'), 'utf8').split(/^(?=## )/m);
  const template = fs.readFileSync(path.join(plugin, 'skills/feature/templates/decisions.md'), 'utf8').split(/^(?=## )/m);
  const put2 = body => put('decisions.md', cards.with(2, `${template[2].split('\n')[0]}\n\n${body}\n\n`).join(''));
  put2('Topic: render\n\nNot touched: nothing is drawn'); assert.deepEqual(missing('1.7'), []);
  put2('Not touched: nothing is drawn'); assert.deepEqual(missing('1.7'), []);
  put2('Topic: render\n\nNot touched:'); assert.equal(missing('1.7').length, 1);
});

test('steps that wait for the user', () => {
  for (const id of ['1.2', '1.3', '1.4', '1.5', '12.1', '12.2']) {
    open(); fillPlanning(); say('too early'); upTo(id);
    assert.match(missing(id).join(), /user/, id);
    say(id === '12.2' ? 'Выпускай' : 'да');
    assert.deepEqual(missing(id), [], id);
  }
  fs.rmSync(path.join(f.dir, 'mockups/b.html'));
  assert.match(missing('1.5').join(), /two/);
});

const RESULTS = rows => put('results.md', `| Id | Closes | Kind | Result | Evidence |\n|---|---|---|---|---|\n${rows}\n`);
const BUGS = rows => put('bugs.md', `| Id | Seen | Expected | Test | From | Tries | Status |\n|---|---|---|---|---|---|---|\n${rows}\n`);

test('steps 2 to 8: passes, and lacks a single thing', () => {
  open(); fillPlanning(); upTo('2'); approve();
  const no = (id, why) => { const m = missing(id); assert.equal(m.length, 1, `${id}: ${m.join(' / ')}`); assert.match(m[0], why); };
  const yes = id => assert.deepEqual(missing(id), [], id);
  add({ type: 'code', agent: 'a1', file: 'src/app.rs', sha: 'x' });
  no('2', /copy/);
  const r = run(['work', '--chat', chat], { cwd: root, plugin }); assert.ok(r.ok, r.lines.join()); reload(); copy = core.copyOf(f);
  yes('2');
  approve(); no('2', /coding agent/);
  add({ type: 'code', agent: 'a1', file: 'src/app.rs', sha: 'x' }); yes('2');

  upTo('3');
  write(copy, 'src/app.rs', 'fn opens_at_once() {}\n');
  RESULTS('| opens_at_once | R1 | code | {{result}} | {{file}} |\n| MT-7 | R2 | manual | | |'); yes('3');
  RESULTS('| opens_at_once | R1 | code | | |'); no('3', /R2/);
  RESULTS('| opens | R1 | code | | |\n| MT-7 | R2 | manual | | |'); no('3', /opens/);
  RESULTS('| opens_at_once | R1 | code | | |\n| MT-8 | R2 | manual | | |'); no('3', /MT-8/);
  RESULTS('| opens_at_once | R1 | code | | |\n| MT-7 | R2 | by hand | | |'); no('3', /Kind/);

  upTo('4'); put('evidence/a.txt', 'x');
  const first = '| opens_at_once | R1 | code | pass | evidence/a.txt |\n';
  RESULTS(`${first}| MT-7 | R2 | manual | not checked | only on the installed copy |`); yes('4');
  RESULTS(`${first}| MT-7 | R2 | manual | not checked | |`); no('4', /Evidence/);
  RESULTS(`${first}| MT-7 | R2 | manual | pass | evidence/b.txt |`); no('4', /b\.txt/);
  RESULTS(`${first}| MT-7 | R2 | manual | pass | ../../../TODOS.md |`); no('4', /TODOS/);
  RESULTS(`${first}| MT-7 | R2 | manual | good | evidence/a.txt |`); no('4', /Result/);

  upTo('5');
  put('bugs.md', 'Looked at everything.\n\nNone.\n'); RESULTS(first); yes('5');
  RESULTS(`${first}| MT-7 | R2 | manual | fail | evidence/a.txt |`); no('5', /MT-7/);
  BUGS('| B1 | x | y | MT-7 | run | 0 | open |'); yes('5');
  BUGS('| 1 | x | y | MT-7 | run | 0 | open |'); no('5', /B<number>/);
  BUGS('| B1 | x | y | MT-7 | run | 0 | closed |'); no('5', /Status/);
  put('bugs.md', '# Bugs\n'); RESULTS(first); no('5', /None\./);

  upTo('6'); fill('audit.md', []);
  no('6', /ponytail-audit/);
  add({ type: 'skill', skill: 'ponytail:ponytail-audit' }); yes('6');
  put('audit.md', ' \n'); no('6', /empty/);

  upTo('7');
  BUGS('| B1 | x | y | MT-7 | run | 0 | open |'); no('7', /B1/);
  add({ type: 'code', agent: 'a1', file: 'src/app.rs', sha: 'x' }); yes('7');

  upTo('8');
  no('8', /B1 is open/);
  BUGS('| B1 | x | y | MT-7 | run | 3 | open |'); no('8', /stop and show the user/);
  BUGS('| B1 | x | y | MT-7 | run | 1 | fixed |'); no('8', /MT-7/);
  RESULTS(`${first}| MT-7 | R2 | manual | fail | evidence/a.txt |`); no('8', /MT-7/);
  RESULTS(`${first}| MT-7 | R2 | manual | pass | evidence/a.txt |`); yes('8');
  BUGS('| B1 | x | y | MT-7 | run | 1 | left by user |'); no('8', /B1/);
  say('B12 bleibt'); no('8', /B1/);
  add({ type: 'user', q: 'Leave B1 open?', text: 'yes' }); yes('8');
  put('bugs.md', 'None.\n'); yes('8');
});

test('steps 9 to 11: passes, and lacks a single thing', () => {
  open(); fillPlanning(); work(); upTo('9');
  const no = (id, why, note) => { const m = missing(id, note); assert.equal(m.length, 1, `${id}: ${m.join(' / ')}`); assert.match(m[0], why); };
  const yes = (id, note) => assert.deepEqual(missing(id, note), [], id);
  for (const name of ['README.md', 'README.ru.md']) write(copy, name, 'new\n');
  no('9', /CHANGELOG\.md/);
  write(copy, 'CHANGELOG.md', 'new\n'); yes('9');
  sh(copy, 'checkout', 'README.ru.md'); no('9', /README\.ru\.md/); yes('9', 'nothing new to read');

  put('evidence/a.txt', 'x'); put('bugs.md', 'None.\n');
  RESULTS('| MT-7 | R1 | manual | pass | evidence/a.txt |');
  upTo('10');
  sh(copy, 'commit', '-q', '-am', 'feat: x');
  no('10', /check/);
  add({ type: 'check', tree: sh(copy, 'rev-parse', 'HEAD^{tree}') }); yes('10');
  write(copy, 'docs/x.md', 'x\n'); no('10', /uncommitted/); fs.rmSync(path.join(copy, 'docs/x.md'));
  RESULTS('| MT-7 | R1 | manual | pass | evidence/none.txt |'); no('10', /none\.txt/);

  upTo('11');
  const gh = core.programs.gh, answer = state => [process.execPath, '-e', `console.log(JSON.stringify({ state: process.argv[3] === "feat/${f.name}" && "${state}" }))`, '--'];
  core.programs.gh = answer('OPEN'); no('11', /MERGED/);
  core.programs.gh = answer('MERGED'); yes('11');
  core.programs.gh = ['no-such-program']; no('11', /gh/);
  core.programs.gh = gh;
});
