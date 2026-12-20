// Cases for scripts/ci-checks.mjs, which picks the browser-checks jobs on main and the pr-browser-checks jobs on a PR.
// Most PR cases use made-up check files so adding an import changes no case.
// The insertion guards also change the real sources in memory to catch a stale selector.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CHECKS, EXTRA, L, M, MAC_JOBS, macOn, macPlan, mainPlan, prPlan } from './ci-checks.mjs';

let pass = 0, total = 0;
const add = (what, ok, detail) => { total++; if (ok) pass++; console.log(`${what.padEnd(70)} ${ok ? 'ok' : `FAIL ${JSON.stringify(detail)}`}`); };

const FILES = {
  'package.json': JSON.stringify({ scripts: { 'neworder-check': 'node scripts/neworder-check.mjs', 'textpush-check': 'node scripts/neworder-check.mjs --text', 'row-check': 'node scripts/row-check.mjs', 'code-font-check': 'node scripts/code-check.mjs --fonts', 'marks-font-check': 'node scripts/marks-check.mjs --fonts', 'gate-c': 'node scripts/replay.mjs' } }),
  'scripts/replay.mjs': "import { tracesSha } from './lib/gate-c.mjs';",
  'scripts/check-gate-c.mjs': "import { tracesSha } from './lib/gate-c.mjs';",
  'scripts/row-check.mjs': "import { replay } from './lib/row-replay.mjs';\nimport { near } from './lib/near.mjs';",
  'scripts/button-check.mjs': "import { near } from './lib/near.mjs';",
  'scripts/mid-check.mjs': "import { pin } from './lib/x8-phone-pin.mjs';",
  'scripts/marks-check.mjs': "import { outlineDrawn } from './lib/outline-drawn.mjs';\nimport { near } from './lib/near.mjs';",
  'scripts/text-check.mjs': "import { t } from './lib/text-replay.mjs';",
  'scripts/paste-check.mjs': "import { t } from './lib/text-replay.mjs';",
  'scripts/image-import-check.mjs': "const { read } = await import('./lib/image-read.mjs');",
  'scripts/scrolling-check.mjs': "import { jumpRows, jumpRows2 } from './scrolling-jumps.mjs';\nimport { dragRows } from './scrolling-drag.mjs';\nconst PARTS = ['walk', 'blocks', 'follow', 'views', 'drag', 'keys', 'pause', 'falls', 'below', 'jumps', 'jumps2', 'refit', 'layouts', 'pages'];",
};
const read = (p) => FILES[p] ?? (CHECKS.some(([c]) => p === `scripts/${c}.mjs`) ? '' : null);
const jobs = (changed) => prPlan(changed, read).include.map((j) => [j.check, j.args].filter(Boolean).join(' '));
const why = (changed, check) => prPlan(changed, read).picked.find((p) => p.check === check)?.why ?? '';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const base = [1, 2, 3, 4, 5].map((k) => `chrome-check --shard ${k}-of-5`).concat('t11-check');
const sums = (changed) => prPlan(changed, read).sums.map((x) => `${x.check}|${x.n}|${x.os}`);

// main
const all = mainPlan();
add('main, all: one job a check, 6 for scrolling-check, 5 for chrome-check', all.include.length === CHECKS.length + 5 + 4 && same(all.sums, [{ check: 'scrolling-check', n: 6 }, { check: 'chrome-check', n: 5 }]), all.sums);
add('main, all: scrolling-check shard 3 has its --shard', all.include.some((j) => j.check === 'scrolling-check' && j.args === '--shard 3-of-6' && j.shard === '3-of-6'), all.include[2]);
const two = mainPlan(['text-check', 'mid-check']);
add('main, text-check,mid-check: its 3 jobs, no shards', same(two.include.map((j) => `${j.check}|${j.args}|${j.os}|${j.joblimit}`), ['mid-check||macos-15|45', 'text-check|--full|macos-15|65', 'text-check||ubuntu-24.04|25']) && !two.sums.length, two);
const macs = CHECKS.filter(([, , , os]) => os === M).map(([c, a]) => [c, a].filter(Boolean).join(' '));
const branch = mainPlan([], false);
add('a branch, all: no macOS job, each one held and named', !branch.include.some((j) => j.os === M) && branch.include.length === all.include.length - macs.length && same(branch.held, macs), branch.held);
add('a branch, mid-check named: its macOS job runs', same(mainPlan(['mid-check'], false).include.map((j) => `${j.check}|${j.os}`), ['mid-check|macos-15']), mainPlan(['mid-check'], false));
add('a branch, text-check named: both its jobs, nothing held', same(mainPlan(['text-check'], false).include.map((j) => j.os), ['macos-15', 'ubuntu-24.04']) && !mainPlan(['text-check'], false).held.length, mainPlan(['text-check'], false));
add('main runs every macOS job, nothing held', all.include.filter((j) => j.os === M).length === macs.length && !all.held.length, all.held);
const refs = { 'refs/heads/main': true, 'refs/heads/train/fluid-3': true, 'refs/tags/v1.0': true, 'refs/heads/fix/topbar-fit': false, 'refs/heads/trainee': false, 'refs/heads/main-old': false, 'refs/pull/12/merge': false, '': false };
add('macOS on main, train/* and tags only', Object.entries(refs).every(([r, ok]) => macOn(r) === ok), Object.keys(refs).filter((r) => macOn(r) !== refs[r]));
// main's macOS at most every 6 h (macPlan). A made-up API: runs newest first, each with its macOS jobs.
const NOW = Date.parse('2026-12-11T12:00:00Z'), ago = (h) => new Date(NOW - h * 36e5).toISOString();
const macRun = (id, h, conclusion = 'success', names = MAC_JOBS) => ({ id, sha: `${id}`.repeat(8), url: `https://x/runs/${id}`, jobs: [{ name: 'plan', labels: [L], started_at: ago(h), status: 'completed', conclusion: 'success' }, ...names.map((name) => ({ name, labels: [M], started_at: conclusion === 'queued' ? null : ago(h), status: conclusion === 'queued' ? 'queued' : 'completed', conclusion: conclusion === 'queued' ? null : conclusion }))] });
const api = (runs, train = false) => ({ trainMerge: async () => { if (train instanceof Error) throw train; return train; }, recentRuns: async () => { if (runs instanceof Error) throw runs; return runs; } });
const plan = (o) => macPlan({ ref: 'refs/heads/main', sha: 'abc', now: NOW, ...o });
const recent = await plan({ api: api([macRun(7, 2)]) });
add('main, a full green macOS run 2 h ago: skip, and say which', !recent.mac && /^macOS skipped, last run 7777777 2026-12-11 10:00 UTC$/.test(recent.why) && recent.last.url === 'https://x/runs/7', recent);
add('main, the last full macOS run 7 h ago: run', (await plan({ api: api([macRun(7, 7)]) })).mac, await plan({ api: api([macRun(7, 7)]) }));
add('main, the runs cannot be read: run', (await plan({ api: api(new Error('HTTP 502')) })).mac && /could not be read \(HTTP 502\)/.test((await plan({ api: api(new Error('HTTP 502')) })).why), '');
add('main, the commit\'s PRs cannot be read: run', (await plan({ api: api([macRun(7, 2)], new Error('HTTP 403')) })).mac, '');
add('main, force_macos: run', (await plan({ force: true, api: api([macRun(7, 1)]) })).mac, '');
add('a tag: run, whatever ran before', (await plan({ ref: 'refs/tags/v1.0', api: api([macRun(7, 1)]) })).mac, '');
add('main, a train merged: run', (await plan({ api: api([macRun(7, 1)], true) })).mac, '');
// A red macOS job's verdict stands for the 6 h, as a green one's does (until 2026-12-12 it ran all five again on the next push).
const red = await plan({ api: api([macRun(8, 1, 'failure'), macRun(7, 3)]) });
add('main, a macOS job red 1 h ago: skip, and name the red ones', !red.mac && red.last.id === 8 && red.why.endsWith(`; red there: ${MAC_JOBS.join(', ')}`), red);
add('main, the last macOS run red 7 h ago: run', (await plan({ api: api([macRun(8, 7, 'failure')]) })).mac, '');
const cut = await plan({ api: api([macRun(8, 1, 'cancelled'), macRun(7, 3)]) });
add('main, macOS jobs cancelled 1 h ago: passed over, the run 3 h ago decides', !cut.mac && cut.last.id === 7, cut);
add('main, only cancelled macOS jobs in the last 6 h: run', (await plan({ api: api([macRun(8, 1, 'cancelled'), macRun(7, 7)]) })).mac, '');
const passed = await plan({ api: api([macRun(9, 0.5, 'queued'), macRun(8, 1, 'success', ['mid-check (macos-15)']), macRun(7, 3)]) });
add('main, newer runs with macOS waiting or one check named: the full run 3 h ago decides', !passed.mac && passed.last.id === 7, passed);
add('a branch: no macOS', !(await plan({ ref: 'refs/heads/fix/x', api: api(new Error('never read')) })).mac, '');
// The plan step's outputs: macOS jobs in their own matrix (browser-checks runs it one job at a time), and each matrix's
// job count, so an empty one is never started. A branch, so no API is read.
const outputs = (only, paths) => {
  const dir = mkdtempSync(join(tmpdir(), 'ci-checks-')), file = join(dir, 'out');
  try {
    const list = join(dir, 'changed');
    if (paths) writeFileSync(list, paths.join('\0') + '\0');
    const args = paths ? ['pr', list] : ['main'];
    execFileSync(process.execPath, [new URL('./ci-checks.mjs', import.meta.url).pathname, ...args], { env: { PATH: process.env.PATH, REF: 'refs/heads/fix/x', ONLY: only, GITHUB_OUTPUT: file }, stdio: 'ignore' });
    return Object.fromEntries(readFileSync(file, 'utf8').trim().split('\n').map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  } finally { rmSync(dir, { recursive: true, force: true }); }
};
const split = outputs('mid-check,form-check'), names = (m) => JSON.parse(m).include.map((j) => `${j.check}|${j.os}`);
add('plan outputs: Linux jobs in matrix, macOS ones in macos, with counts', same(names(split.matrix), ['form-check|ubuntu-24.04']) && same(names(split.macos), ['mid-check|macos-15']) && split.linux_jobs === '1' && split.macos_jobs === '1', split);
const macOnly = outputs('mid-check');
add('plan outputs: mid-check alone, no Linux job', macOnly.linux_jobs === '0' && macOnly.macos_jobs === '1' && same(names(macOnly.matrix), []), macOnly);
let threw = '';
try { mainPlan(['nope-check']); } catch (e) { threw = e.message; }
add('main, a name not in the list: throws and names it', /nope-check/.test(threw), threw);

// pull request
add('PR with no changed path: chrome-check\'s 5 shards and t11-check', same(jobs([]), base), jobs([]));
add('  chrome-check\'s shards added up under its own job name, at 20 min a shard', same(sums([]), [`chrome-check|5|${L}`]) && prPlan([], read).include.filter((j) => j.check === 'chrome-check').every((j) => j.minutes === 20 && /^[1-5]-of-5$/.test(j.shard)), prPlan([], read));
add('Stored-case selection ignores app edits', same(jobs(['app/src/editor.js', 'README.md', 'parity/tiles-check.json']), base), jobs(['app/src/editor.js']));
const editor = 'app/src/editor.js', rows = 'app/src/row-insert.js', shell = 'app/src/editor-shell.css';
const inserted = [...base, 'marks-check', 'standin-check', 'image-check'];
const placed = [...inserted, 'tiles-check'];
const menu = (paths, before = '', after = '') => prPlan(paths, (p) => [editor, rows, shell].includes(p) ? after : read(p), () => before)
  .include.map((j) => [j.check, j.args].filter(Boolean).join(' '));
const body = (name, row) => `function ${name}(s) {\n  return ${row};\n}\n`;
add('PR changing insertion geometry runs the three menu checks', same(menu([rows]), inserted), menu([rows]));
add('PR changing just one landing function or the tile sizes runs all four',
  ['landingRow', 'frameToLanded', 'addBlock', 'addPicked'].every((n) => same(menu([editor], body(n, 1), body(n, 3)), placed))
  && same(menu([editor], 'const ADD_TYPES = [\n  2,\n];', 'const ADD_TYPES = [\n  6,\n];'), placed));
add('Unrelated editor edit leaves the PR jobs alone', same(menu([editor], body('addPicked', 1), body('other', 2) + body('addPicked', 1)), base));
const both = menu([rows, editor, 'scripts/image-check.mjs'], '', body('addBlock', 2));
add('Menu and case edits schedule each job once, direct edits first', same(both, [...base, 'image-check', 'marks-check', 'standin-check', 'tiles-check']), both);
for (const name of ['marks-check', 'standin-check', 'image-check']) {
  const path = 'parity/' + name + '.json';
  add('Stored result alone schedules ' + name, same(jobs([path]), [...base, name]), jobs([path]));
}
const cases = ['scripts/cases/marks/one.mjs', 'scripts/cases/marks/two.mjs'];
add('Dynamic marks cases schedule one job even with the baseline and script',
  same(jobs(cases), [...base, 'marks-check']) && same(jobs([...cases, 'parity/marks-check.json', 'scripts/marks-check.mjs']), [...base, 'marks-check']));
add('Only direct .mjs children run as marks cases', same(jobs(['scripts/cases/marks/README.md', 'scripts/cases/marks/lib/a.mjs', 'parity/image-check.json.bak']), base));
const paths = outputs('', ['scripts/cases/marks/Ø "lost case".mjs', 'parity/image-check.json']);
add('PR plan reads NUL-separated paths even for absent files', same(names(paths.matrix).slice(-2), ['marks-check|' + L, 'image-check|' + L]), names(paths.matrix));
add('Shared menu definitions run all three checks', ['block-kind', 'menus', 'phone-only'].every((n) => same(menu(['app/src/' + n + '.js']), inserted)));
add('Recent and favourite tiles run all four checks', ['recent-blocks', 'block-favs'].every((n) => same(menu(['app/src/' + n + '.js']), placed)));
add('Search fallback selects marks, menu keys already run in chrome-check',
  same(menu(['app/src/add-block-fuzzy.js']), [...base, 'marks-check']) && same(menu(['app/src/add-block-keys.js']), base));
add('Pointer press, tile drag, cell and drawn box use their own checks',
  same(menu(['app/src/add-block-drag.js']), [...base, 'standin-check', 'tiles-check'])
  && same(menu(['app/src/dblclick-add.js']), [...base, 'tiles-check']) && same(menu(['app/src/draw-add.js']), base));

// Probe the actual declarations and calls independently of the planner's patterns.
// Source slices assume the editor's brace style. A closing brace at column zero
// inside a template or nested block, or a multiline function whose first line
// ends in an inner '}', can end a slice early. So can a literal semicolon in
// an expression-bodied pickTile. Probe past the delimiter if that shape appears.
const source = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const sees = (file, pattern, expected) => {
  const before = source(file), after = before.replace(pattern, '$& ');
  return before !== after && same(menu([file], before, after), expected);
};
for (const name of ['landingRow', 'frameToLanded', 'addBlock', 'addPicked', 'addMenuHtml', 'updateAddMenu', 'closeAddMenu', 'openAddAt', 'showAddAt']) {
  add('Real editor definition triggers the menu jobs: ' + name, sees(editor, new RegExp('^function ' + name + '\\(.*?\\) \\{', 'm'), placed));
}
for (const name of ['ADD_TYPES', 'PHONE_ROWS', 'NEW_ALIGN', 'STANDIN_TYPES', 'pickTile']) {
  add('Real tile declaration triggers the menu jobs: ' + name, sees(editor, new RegExp('^const ' + name + ' = .', 'm'), placed));
}
for (const event of ['click', 'input']) {
  add('Real Add Block listener: ' + event, sees(editor, new RegExp("^addMenu\\.addEventListener\\('" + event + "', .*\\{\\n  ", 'm'), placed));
}
add('Real cell placement after a double-click or drop selects tiles', sees(editor, /placeAtCell\(B\(sid, sel\.bid\), S\(sid\), cell\)/, placed));
add('Real drag wiring selects tiles through its final callback', sees(editor, /^bindAddBlockDrag\(addMenu, \{[\s\S]*?^  add: /m, placed));
add('Real section button opens the Add Block menu at the pill', sees(editor, /^  if \(act === 'add-block'\) \{[\s\S]*?addMenu\.style\.left = /m, placed));
for (const [name, site] of [
  ['addMenu element', /^const addMenu = \$\('add-block-menu'/m],
  ['addBlockMenuKeys → pickTile', /^addBlockMenuKeys\(addMenu, .*add: pickTile/m],
  ['bindFavStars → updateAddMenu', /^bindFavStars\(addMenu, .*\n  updateAddMenu\(/m],
  ['section pill anchor', /^  const pill = chrome\.querySelector\('\[data-sc-part="layers"\]'/m],
  ['panel add → addPicked', /^  if \(btn\.dataset\.act === 'add'\) return addPicked\(/m],
  ['sm-add → showAddAt', /^  } else if \(act === 'sm-add'\) showAddAt\(/m],
  ['add-after → showAddAt', /^  if \(act === 'add-after'\) \{[\s\S]*?^    showAddAt\(/m],
  ['drawAdd → showAddAt', /^function drawAdd\([\s\S]*?^    open: \(area, x, y\) => showAddAt\(\{ sid: spot\.sid/m],
]) add('Add Block call site: ' + name, sees(editor, site, placed));
const tileJobs = [...base, 'tiles-check'];
for (const [name, site] of [
  ['dblclick → onDblClick', /^  doc\.addEventListener\('dblclick', onDblClick/m],
  ['onDblClick → openAddAt', /^function onDblClick\(e\) \{\n  .*\n  if .*openAddAt\(/m],
  ['atPointer', /^function atPointer\(.*\) \{/m],
  ['unAddGrid', /^const unAddGrid = .+\.remove\(/m],
]) add('Tile placement: ' + name, sees(editor, site, tileJobs));
add('fe.addBlock → addBlock and frameToLanded', sees(editor, /^    addBlock: .*addBlock\(sid, name\).*frameToLanded\(/m,
  [...base, 'marks-check', 'standin-check', 'tiles-check']));
add('Double-click editing after the empty-space branch stays unrelated', sees(editor, /^  if \(b && dblClickAct\(b\) === 'markdown'\)/m, base));
add('Other section actions leave the menu jobs alone', sees(editor, /^  if \(act === 'layers'\) \{/m, base));
const shortPick = 'function addPicked() { return 1; }\n';
add('A one-line addPicked ends before its neighbour', same(menu([editor], shortPick, shortPick.replace('1', '2')), placed)
  && same(menu([editor], shortPick + body('other', 1), shortPick + body('other', 2)), base));
add('Real tile style selects the layout and pointer checks', sees(shell, /^\.am-tile \{ display: /m, [...base, 'marks-check', 'standin-check', 'tiles-check']));
add('Unrelated shell styles leave the jobs alone', same(menu([shell], '.bar { top: 0; }', '.bar { top: 1px; }'), base));
add('Edits on a later line of each short menu declaration still select all four', [
  'const STANDIN_TYPES = [\n  "old",\n];', 'const pickTile = (type) => addPicked(\n  type, old\n);',
  'const pickTile = (type) => {\n  close();\n  addPicked(type, old);\n};',
  'function addMenuHtml() {\n  return old();\n}', 'function updateAddMenu() {\n  old();\n}',
].every((s) => same(menu([editor], s, s.replace('old', 'changed')), placed)));
add('Real row-insert module still has the watched insertion path', sees(rows, /^export function insertAfter\(.*\) \{/m, inserted));
add('Section-menu row edits alone skip the three jobs', sees(rows, /^export function insertRows\(.*\) \{/m, base));
const picked = body('addPicked', 1);
add('Ignore a standalone comment inside addPicked', same(menu([editor], picked, picked.replace('  return', '  // Explain the landing\n  return')), base));
const literal = body('addPicked', '`one\n// two\nthree`');
add('Keep comment-like text inside a template', same(menu([editor], literal, literal.replace('two', 'changed')), placed));
const t11 = prPlan([], read).include.find((j) => j.check === 't11-check');
add('t11-check keeps its PR limit: 12 min, job 17', t11.minutes === 12 && t11.joblimit === 17 && t11.os === 'ubuntu-24.04', t11);
add('PR editing tiles-check.mjs: + tiles-check', same(jobs(['scripts/tiles-check.mjs']), [...base, 'tiles-check']), jobs(['scripts/tiles-check.mjs']));
const tiles = prPlan(['scripts/tiles-check.mjs'], read).include.find((j) => j.check === 'tiles-check');
add('  with main\'s limit (20, job 25) on Linux', tiles.minutes === 20 && tiles.joblimit === 25 && tiles.os === 'ubuntu-24.04' && tiles.shard === '', tiles);
add('PR editing chrome-check.mjs: no second chrome-check', same(jobs(['scripts/chrome-check.mjs']), base), jobs(['scripts/chrome-check.mjs']));
add('PR editing row-check.mjs and its helper: one row-check --full', same(jobs(['scripts/lib/row-replay.mjs', 'scripts/row-check.mjs']), [...base, 'row-check --full']), jobs(['scripts/lib/row-replay.mjs', 'scripts/row-check.mjs']));
add('PR editing a helper one check imports (lib/row-replay.mjs): + row-check', same(jobs(['scripts/lib/row-replay.mjs']), [...base, 'row-check --full']), jobs(['scripts/lib/row-replay.mjs']));
add('PR editing a helper import()ed by one check: + image-import-check', same(jobs(['scripts/lib/image-read.mjs']), [...base, 'image-import-check']), jobs(['scripts/lib/image-read.mjs']));
add('PR editing a helper two checks share (lib/near.mjs): neither', same(jobs(['scripts/lib/near.mjs']), base), jobs(['scripts/lib/near.mjs']));
add('PR editing lib/text-replay.mjs (text-check and paste-check): neither', same(jobs(['scripts/lib/text-replay.mjs']), base), jobs(['scripts/lib/text-replay.mjs']));
add('PR editing neworder-check.mjs: neworder-check --full and textpush-check (its --text)', same(jobs(['scripts/neworder-check.mjs']), [...base, 'neworder-check --full', 'textpush-check']), jobs(['scripts/neworder-check.mjs']));
add('PR editing a script that is not a browser check: nothing more', same(jobs(['scripts/oracle-setup-check.mjs', 'scripts/check-ci-count.mjs', 'scripts/ci-count.mjs']), base), jobs(['scripts/oracle-setup-check.mjs']));
add('PR editing code-check.mjs: code-check --full on Linux; code-font-check main only, named', same(jobs(['scripts/code-check.mjs']), [...base, 'code-check --full']) && /main only: macOS only \(code-font-check\)/.test(why(['scripts/code-check.mjs'], 'code-font-check')), [jobs(['scripts/code-check.mjs']), why(['scripts/code-check.mjs'], 'code-font-check')]);
add('main: code-check --full and standin-check on Linux; their font rows in code-font-check and standin-font-check on macOS', same(mainPlan(['code-check', 'code-font-check', 'standin-check', 'standin-font-check']).include.map((j) => `${j.check}|${j.os}`), ['code-check|ubuntu-24.04', 'standin-check|ubuntu-24.04', 'code-font-check|macos-15', 'standin-font-check|macos-15']) && same(MAC_JOBS, ['mid-check (macos-15)', 'text-check --full (macos-15)', 'marks-font-check (macos-15)', 'code-font-check (macos-15)', 'standin-font-check (macos-15)']), [mainPlan(['code-check', 'code-font-check', 'standin-check', 'standin-font-check']).include, MAC_JOBS]);
add('PR editing mid-check\'s helper: main only, named', same(jobs(['scripts/lib/x8-phone-pin.mjs']), base) && /main only/.test(why(['scripts/lib/x8-phone-pin.mjs'], 'mid-check')), why(['scripts/lib/x8-phone-pin.mjs'], 'mid-check'));
add('main: marks-check on Linux only; its font rows in marks-font-check on macOS', same(mainPlan(['marks-check', 'marks-font-check']).include.map((j) => `${j.check}|${j.args}|${j.os}|${j.joblimit}`), ['marks-check||ubuntu-24.04|80', 'marks-font-check||macos-15|20']), mainPlan(['marks-check', 'marks-font-check']).include);
add('PR editing marks-check.mjs: its Linux job; marks-font-check main only, named', same(jobs(['scripts/marks-check.mjs']), [...base, 'marks-check']) && /main only: macOS only \(marks-font-check\)/.test(why(['scripts/marks-check.mjs'], 'marks-font-check')), [jobs(['scripts/marks-check.mjs']), why(['scripts/marks-check.mjs'], 'marks-font-check')]);
add('PR editing a helper only marks-check.mjs imports (two checks, one file): marks-check, and marks-font-check named', same(jobs(['scripts/lib/outline-drawn.mjs']), [...base, 'marks-check']) && /main only: macOS only/.test(why(['scripts/lib/outline-drawn.mjs'], 'marks-font-check')), prPlan(['scripts/lib/outline-drawn.mjs'], read).picked);
add('PR editing text-check.mjs: its Linux sample', same(jobs(['scripts/text-check.mjs']), [...base, 'text-check']), jobs(['scripts/text-check.mjs']));
add('PR editing coverage-check.mjs: main only', same(jobs(['scripts/coverage-check.mjs']), base) && /main only/.test(why(['scripts/coverage-check.mjs'], 'coverage-check')), why(['scripts/coverage-check.mjs'], 'coverage-check'));
add('PR editing scrolling-jumps.mjs: the shards of jumps and jumps2', same(jobs(['scripts/scrolling-jumps.mjs']), [...base, 'scrolling-check --shard 4-of-6', 'scrolling-check --shard 5-of-6']), jobs(['scripts/scrolling-jumps.mjs']));
add('PR editing scrolling-drag.mjs: shard 5 only', same(jobs(['scripts/scrolling-drag.mjs']), [...base, 'scrolling-check --shard 5-of-6']), jobs(['scripts/scrolling-drag.mjs']));
add('  and no add-up for scrolling-check, whose other shards did not run', same(sums(['scripts/scrolling-drag.mjs']), [`chrome-check|5|${L}`]), sums(['scripts/scrolling-drag.mjs']));
add('PR editing scrolling-check.mjs: all 6 shards', same(jobs(['scripts/scrolling-check.mjs']), [...base, ...[1, 2, 3, 4, 5, 6].map((k) => `scrolling-check --shard ${k}-of-6`)]), jobs(['scripts/scrolling-check.mjs']));
add('  and they are added up too', same(sums(['scripts/scrolling-check.mjs']), [`chrome-check|5|${L}`, `scrolling-check|6|${L}`]), sums(['scripts/scrolling-check.mjs']));
add('PR editing replay.mjs: + gate-c (its npm script runs replay.mjs)', same(jobs(['scripts/replay.mjs']), [...base, 'gate-c']), jobs(['scripts/replay.mjs']));
add('PR editing lib/gate-c.mjs (replay.mjs and check-gate-c, one a browser check): + gate-c', same(jobs(['scripts/lib/gate-c.mjs']), [...base, 'gate-c']), jobs(['scripts/lib/gate-c.mjs']));
add('PR editing a trace: + gate-c', same(jobs(['traces/T0009-resize-corner-shift.json']), [...base, 'gate-c']), jobs(['traces/T0009-resize-corner-shift.json']));
add('PR editing a retired trace or the traces README: nothing more', same(jobs(['traces/retired/T0001.json', 'traces/README.md']), base), jobs(['traces/retired/T0001.json']));
const eight = ['accordion-check', 'anim-check', 'button-check', 'dialog-check', 'fold-check', 'form-check', 'image-check', 'menu-check'].map((c) => `scripts/${c}.mjs`);
add(`PR editing 8 checks: the first ${EXTRA}, in path order`, same(jobs(eight), [...base, 'accordion-check', 'anim-check', 'button-check', 'dialog-check', 'fold-check', 'form-check']), jobs(eight));
add('  and the 2 left out are named', ['image-check', 'menu-check'].every((c) => /^left out: over the cap of 6/.test(why(eight, c))), prPlan(eight, read).picked.slice(-2));
add('Extra menu jobs respect the cap without displacing edited cases', same(menu([rows, ...eight]), jobs(eight)));
const big = ['scripts/tiles-check.mjs', 'scripts/scrolling-check.mjs', 'scripts/menu-check.mjs'];
add('PR whose shards would pass the cap: scrolling-check left out whole, later ones still run', same(jobs(big), [...base, 'tiles-check', 'menu-check']) && /^left out/.test(why(big, 'scrolling-check')), jobs(big));

console.log(`ci-checks cases: ${pass} of ${total}`);
process.exit(pass === total && total === 115 ? 0 : 1);
