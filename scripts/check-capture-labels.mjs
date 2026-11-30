// oracle-capture refuses a recipe that reads into one label twice, before anything opens (CAP-X2RESIZED.json lost a read that way),
// a finding named after a flag or holding a slash, --steps that is not JSON or names an unknown step; --help prints the usage.
import { spawnSync } from 'node:child_process';
const run = (steps) => spawnSync(process.execPath, [new URL('./oracle-capture.mjs', import.meta.url).pathname, '--name', 'LABELS', '--steps', JSON.stringify(steps)], { env: { ...process.env, ORACLE_SURFACE: 'cdp:1' }, encoding: 'utf8', timeout: 20000 });
const cases = [
  ['read twice', [['toPage', 'Gestures Probe'], ['read', 'a', {}], ['read', 'a', {}]]],
  ['ring after a read', [['toPage', 'Gestures Probe'], ['read', 'a -30', {}], ['ring', 'a -30']]],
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
const h = raw('--help'), helpOk = h.status === 0 && /^usage: /.test(h.stdout) && !/no recipe/.test(h.stdout + h.stderr);
if (helpOk) pass++; else console.log(`DIFF --help: exit ${h.status}, ${(h.stdout + h.stderr).trim().split('\n')[0]}`);
const total = cases.length + refusals.length + 1;
console.log(`capture labels ok: ${pass} of ${total}`);
if (pass !== total) process.exit(1);
