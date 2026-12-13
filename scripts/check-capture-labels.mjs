// oracle-capture refuses a recipe that reads into one label twice, before anything opens (CAP-X2RESIZED.json lost a read that way),
// a finding named after a flag or holding a slash, --steps that is not JSON or names an unknown step; --help prints the usage.
// The other oracle scripts, box-diff and publish-review refuse with no named surface, and on the bad inputs listed in `others`.
import { spawnSync } from 'node:child_process';
import { dirname } from 'node:path';
const run = (steps) => spawnSync(process.execPath, [new URL('./oracle-capture.mjs', import.meta.url).pathname, '--name', 'LABELS', '--steps', JSON.stringify(steps)], { env: { ...process.env, ORACLE_SURFACE: 'cdp:1' }, encoding: 'utf8', timeout: 20000 });
const cases = [
  ['read twice', [['toPage', 'Gestures Probe'], ['read', 'a', {}], ['read', 'a', {}]]],
  ['ring after a read', [['toPage', 'Gestures Probe'], ['read', 'a -30', {}], ['ring', 'a -30']]],
  ['frameTrace after a read', [['toPage', 'Blocks Probe'], ['read', 'chase', {}], ['frameTrace', 'chase', 0, 'new', 900, 400, 1500]]],
];
let pass = 0;
for (const [name, steps] of cases) { const r = run(steps); const ok = r.status === 2 && /refused, nothing ran: the label/.test(r.stderr); if (ok) pass++; else console.log(`DIFF ${name}: exit ${r.status}, ${r.stderr.trim().split('\n')[0]}`); }
const raw = (...a) => spawnSync(process.execPath, [new URL('./oracle-capture.mjs', import.meta.url).pathname, ...a], { env: { ...process.env, ORACLE_SURFACE: 'cdp:1' }, encoding: 'utf8', timeout: 20000 });
const GOOD = JSON.stringify([['toPage', 'Gestures Probe'], ['read', 'a', {}]]);
const refusals = [
  ['--steps with no --name', ['--steps', GOOD], /refused, nothing ran: the finding name "--steps" is a flag/],
  ['--name that is a flag', ['--name', '--again', '--steps', GOOD], /refused, nothing ran: the finding name "--again" is a flag/],
  ['--name with a slash', ['--name', '../x', '--steps', GOOD], /refused, nothing ran: the finding name "\.\.\/x" holds a slash/],
  ['--steps not JSON', ['--name', 'LABELS', '--steps', '[["enter"'], /refused, nothing ran: --steps is not JSON/],
  ['--steps not a list of steps', ['--name', 'LABELS', '--steps', '{"a":1}'], /refused, nothing ran: --steps must be a JSON list/],
  ['--steps with an unknown step', ['--name', 'LABELS', '--page', 'Gestures Probe', '--steps', '[["toPage","Gestures Probe"],["nope"]]'], /refused, nothing ran: there is no step nope/],
];
for (const [name, a, re] of refusals) { const r = raw(...a); const ok = r.status === 2 && re.test(r.stderr); if (ok) pass++; else console.log(`DIFF ${name}: exit ${r.status}, ${r.stderr.trim().split('\n')[0]}`); }
// The other oracle scripts refuse before any browser call: no named surface, or input they would misread.
// A bare env (node's folder on PATH, no cmux) so a refusal that slipped would fail fast instead of driving a tab.
const bare = (file, a, env) => spawnSync(process.execPath, [new URL(`./${file}`, import.meta.url).pathname, ...a], { env: { PATH: dirname(process.execPath), ...env }, encoding: 'utf8', timeout: 5000 });
const W = { ORACLE_DEMO_WRITES: '1' }, C = { ORACLE_SURFACE: 'cdp:1' }, NO_SURFACE = /refused, nothing ran: set ORACLE_SURFACE/;
const others = [
  ['oracle-build.mjs', [], W, 2, NO_SURFACE],
  ['oracle-probe.mjs', [], W, 2, NO_SURFACE],
  ['inventory.mjs', [], W, 2, NO_SURFACE],
  ['color-diff.mjs', [], {}, 2, NO_SURFACE],
  ['oracle-import.mjs', [], {}, 2, NO_SURFACE],
  ['oracle-record.mjs', [], {}, 2, NO_SURFACE],
  ['oracle-record.mjs', ['--id', 'T9', '--journey', 'J07', '--page', 'p', '--path', '/p', '--shfit'], C, 2, /oracle-record refused, nothing ran: unknown argument --shfit\./],
  ['oracle-record.mjs', ['--id', 'T9', '--journey', 'J07', '--page', 'p', '--path', '/p', '--drag', '1,0', '--by', '1,x'], C, 2, /oracle-record refused, nothing ran: --by takes numbers, comma-separated \(got 1,x\)/],
  ['oracle-record.mjs', ['--id', 'T9', '--section'], C, 2, /oracle-record refused, nothing ran: --section needs a value\./],
  ['oracle-coverage.mjs', [], {}, 2, /oracle-coverage: set ORACLE_SURFACE=cdp:<port>/],
  ['oracle-coverage.mjs', ['--types', 'Txt'], C, 2, /oracle-coverage: unknown --types tile Txt;/],
  ['oracle-coverage.mjs', ['--batch', '-2'], C, 2, /oracle-coverage: --batch -2 is not a whole number above 0/],
  ['oracle-coverage.mjs', ['--phones'], C, 2, /oracle-coverage: unknown flag --phones; known:/],
  ['oracle-build.mjs', ['--to', '20'], { ...W, ...C }, 2, /oracle-build: --from and --to must be whole numbers .*--to 20\)/],
  ['oracle-sample.mjs', ['--round', '2'], C, 2, /oracle-sample refused, nothing ran: unknown argument --round;/],
  ['oracle-sample.mjs', ['--page'], C, 2, /oracle-sample refused, nothing ran: --page needs a page title/],
  ['replay.mjs', ['T9999-nope'], { FLUID_SURFACE: 'cdp:1' }, 1, /replay: no trace in traces\/ for T9999-nope/],
  ['replay.mjs', [], {}, 2, /replay refused, nothing ran: set FLUID_SURFACE/],
  ['replay.mjs', ['--surfce', 'x'], {}, 2, /replay refused, nothing ran: unknown flag --surfce/],
  ['replay.mjs', ['--url'], { FLUID_SURFACE: 'cdp:1' }, 2, /replay refused, nothing ran: --url needs a value/],
  ['box-diff.mjs', ['--oracle', 'x', '--swap'], {}, 2, /box-diff refused, nothing ran: set FLUID_SURFACE/],
  ['box-diff.mjs', ['--oracle', 'x', '--swap', '--repot', 'y'], { FLUID_SURFACE: 'cdp:1' }, 2, /box-diff refused, nothing ran: unknown flag --repot, y;/],
  ['box-diff.mjs', ['--oracle', 'x', '--swap', '--report'], { FLUID_SURFACE: 'cdp:1' }, 2, /box-diff refused, nothing ran: --report needs a value/],
  ['publish-review.mjs', ['--shots', '/x', '--sever', 'y'], {}, 2, /publish-review refused, nothing ran: unknown argument --sever\. usage:/],
  ['publish-review.mjs', ['--shots', '/x', '--slug'], {}, 2, /publish-review refused, nothing ran: --slug needs a value\. usage:/],
  ['row-check.mjs', ['--ful'], {}, 2, /row-check refused, nothing ran: unknown argument --ful; it takes only --full/],
  ['paste-check.mjs', ['--ful'], {}, 2, /paste-check refused, nothing ran: unknown argument --ful; it takes only --full/],
  ['text-check.mjs', ['--ful'], {}, 2, /text-check refused, nothing ran: unknown argument --ful; it takes only --full/],
  ['code-check.mjs', ['--ful'], {}, 2, /code-check refused, nothing ran: unknown argument --ful; it takes --full or --fonts/],
  ['code-check.mjs', ['--full', '--fonts'], {}, 2, /code-check refused, nothing ran: --full and --fonts together/],
  ['standin-check.mjs', ['--font'], {}, 2, /standin-check refused, nothing ran: unknown argument --font; it takes only --fonts/],
  ['marks-check.mjs', ['--full'], {}, 2, /marks-check refused, nothing ran: unknown argument --full; it takes only --fonts/],
  ['coverage-check.mjs', ['--stor'], { FLUID_SURFACE: 'cdp:1' }, 2, /coverage-check refused, nothing ran: unknown argument --stor; it takes only --store/],
  ['capture.mjs', ['--delay', 'x'], {}, 2, /--delay needs a number of milliseconds, 1000 or more, got "x"/],
  ['headless.mjs', [], { CDP_PORT: 'x' }, 2, /CDP_PORT must be a port number \(1-65535\), got "x"/],
  ['oracle-headless.mjs', [], { CDP_PORT: 'x' }, 2, /oracle-headless: CDP_PORT must be a port number \(1-65535\), got "x"/],
];
for (const [file, a, env, code, re] of others) { const r = bare(file, a, env); const ok = r.status === code && re.test(r.stderr); if (ok) pass++; else console.log(`DIFF ${[file, ...a].join(' ')}: exit ${r.status}${r.error ? ` (${r.error.code})` : ''}, ${(r.stderr || '').trim().split('\n')[0]}`); }
const h = raw('--help'), helpOk = h.status === 0 && /^usage: /.test(h.stdout) && !/no recipe/.test(h.stdout + h.stderr);
if (helpOk) pass++; else console.log(`DIFF --help: exit ${h.status}, ${(h.stdout + h.stderr).trim().split('\n')[0]}`);
const total = cases.length + refusals.length + others.length + 1;
console.log(`capture labels ok: ${pass} of ${total}`);
if (pass !== total) process.exit(1);
