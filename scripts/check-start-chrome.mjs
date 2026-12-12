// A stand-in for Chrome checks that launchers close the browser and remove its temporary profile.
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import http from 'node:http';
import fs, { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromeArgs, startChrome, stopOwnedChrome, chromeUp, profileDir } from './lib/chrome.mjs';
import { stopChrome } from './lib/chrome-process.mjs';
import { assertBrowserAllowed, noBrowserMarkers, noBrowserMessage, NO_BROWSER_MARKER, NO_BROWSER_MARKERS, NO_BROWSER_MESSAGE } from './lib/no-browser.mjs';

// A free port for each run: `npm run check` runs in every lane, and two runs on one port see each other's stand-in as up.
const freePort = () => new Promise((r) => { const q = createServer().listen(0, '127.0.0.1', () => { const { port: n } = q.address(); q.close(() => r(n)); }); });
const port = await freePort();
const realChrome = process.env.CHROME_TEARDOWN_REAL;
const dir = mkdtempSync(join(tmpdir(), 'start-chrome-')), pidFile = `${profileDir(port)}/chrome.pid`;
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const fake = (name, body) => { const f = join(dir, name); writeFileSync(f, body, { mode: 0o755 }); return f; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const gone = async (pid) => { const by = Date.now() + 10000; while (alive(pid) && Date.now() < by) await wait(20); return !alive(pid); };
const bad = [];
let ran = 0;
const is = (what, ok) => { ran++; if (!ok) bad.push(what); };
function done(note = '') {
  rmSync(dir, { recursive: true, force: true });
  if (!ran) bad.push('no cases ran');
  if (bad.length) { console.error(`start-chrome: ${bad.join('; ')}`); process.exit(1); }
  console.log(`start-chrome ok: ${ran} cases${note}`);
  process.exit(0);
}

// The no-browser guard (scripts/lib/no-browser.mjs): a marker file refuses before anything starts, no marker lets
// the start go on (every case below it). The marker is only ever tested for, never read.
const refused = (e) => e?.code === 'FLEET_NO_BROWSER' && /mac-run\.sh/.test(e.message);
const marker = fake('no-browser', '');
let guardError;
try { assertBrowserAllowed(marker); } catch (e) { guardError = e; }
is('the guard refuses when the marker exists, naming mac-run.sh', refused(guardError));
is('and returns when it is absent', assertBrowserAllowed(join(dir, 'absent')) === undefined);
// Two markers: the machine-wide one first (CI runners with their own HOME), then the home one.
const shared = fake('shared-no-browser', ''), home = fake('home-no-browser', ''), absent = join(dir, 'absent');
const refusal = (markers) => { try { assertBrowserAllowed(markers); } catch (e) { return e; } };
const sharedError = refusal([shared, home]);
is('the machine-wide marker is checked first and named', refused(sharedError) && sharedError.marker === shared && sharedError.message.includes(shared));
const homeError = refusal([absent, home]);
is('only the home marker still refuses', refused(homeError) && homeError.marker === home);
is('neither marker lets the start go on', refusal([absent, join(dir, 'absent-too')]) === undefined);
const realExists = fs.existsSync;
// The defaults: the machine-wide marker hidden, the home one present, so the message names ~/.config as before.
fs.existsSync = (p) => (NO_BROWSER_MARKERS.includes(p) ? p === NO_BROWSER_MARKER : realExists(p));
syncBuiltinESMExports();
const defaultError = refusal();
is('the home marker alone refuses with the message as before', refused(defaultError) && defaultError.marker === NO_BROWSER_MARKER && defaultError.message === NO_BROWSER_MESSAGE);
syncBuiltinESMExports();
process.env.CHROME = fake('ran', `#!/bin/sh\ntouch ${JSON.stringify(join(dir, 'ran-file'))}\nexec sleep 60\n`);
let startError;
try { await startChrome(port, { waitMs: 400, stopMs: 300 }); } catch (e) { startError = e; }
fs.existsSync = realExists;
syncBuiltinESMExports();
is('a marked machine makes startChrome refuse', refused(startError));
is('before it starts a Chrome or reserves a profile', !existsSync(join(dir, 'ran-file')) && !existsSync(profileDir(port)));
// The refusal names the Air and the visual lock. FLEET_NO_BROWSER_MARKER marks a child process (a temp file here, never
// the real marker), so the cases below run on every machine; it can add a marker, never drop one.
is('the refusal sends visual tests to the Air under the visual lock', noBrowserMessage('/m') === "Nettleseren startes ikke her: maskinen er merket med /m. Kjør nettleser-, skjermbilde- og vindutester på Air: zsh /Users/frikk/pilot/pilot-kit/fleet/scripts/mac-run.sh air '<kommando>', under visual-lock.");
is('FLEET_NO_BROWSER_MARKER adds a marker and keeps the two real ones', noBrowserMarkers({}) === NO_BROWSER_MARKERS
  && noBrowserMarkers({ FLEET_NO_BROWSER_MARKER: '/x' }).join() === [...NO_BROWSER_MARKERS, '/x'].join());
const markedEnv = { ...process.env, FLEET_NO_BROWSER_MARKER: marker };
// cdp-run on a DevTools port with no page would open a tab (a window): on a marked machine it refuses first.
const asked = [];
const devtools = http.createServer((req, res) => { asked.push(req.url); res.setHeader('content-type', 'application/json'); res.end('[]'); });
await new Promise((r) => devtools.listen(0, '127.0.0.1', r));
const cdpCmd = JSON.stringify({ port: devtools.address().port, op: 'eval', js: '1' });
const cdpRun = await new Promise((r) => execFile(process.execPath, [fileURLToPath(new URL('lib/cdp-run.mjs', import.meta.url)), cdpCmd],
  { env: markedEnv, timeout: 30_000, killSignal: 'SIGKILL' }, (e, out, err) => r({ code: e ? e.code ?? 1 : 0, err: String(err) })));
devtools.close();
is(`cdp-run refuses to open a tab on a marked machine (${cdpRun.err.trim().slice(0, 60)})`, cdpRun.code !== 0
  && cdpRun.err.includes('Nettleseren startes ikke her') && asked.length > 0 && !asked.some((u) => u.startsWith('/json/new')));
// The launcher every browser check runs under fails at once with the message, and the Chrome it names never runs.
const markedStart = Date.now();
const markedChrome = fake('marked-chrome', `#!/bin/sh\ntouch ${JSON.stringify(join(dir, 'marked-ran'))}\nexec sleep 60\n`);
const markedRun = spawnSync(process.execPath, [fileURLToPath(new URL('headless.mjs', import.meta.url)), '--', 'true'], {
  encoding: 'utf8', timeout: 30_000, killSignal: 'SIGKILL', env: { ...markedEnv, CHROME: markedChrome, CDP_PORT: String(port) },
});
is('headless.mjs fails fast with the message on a marked machine', markedRun.status !== 0
  && markedRun.stderr.includes('Nettleseren startes ikke her') && Date.now() - markedStart < 20_000);
is('and the Chrome it names never runs', !existsSync(join(dir, 'marked-ran')));
// A new launcher of a browser, simulator, screen capture or cmux tab, or a new DevTools tab, goes through the guard, here or in startChrome.
const LAUNCH = /--remote-debugging-port|chromium\.launch|puppeteer\.launch|launchPersistentContext|simctl|screencapture|open -a|'cmux', \['(open|browser)'|json\/new/;
// Every tracked script outside docs/: scripts/, app/, parity/ and the rest.
const scriptFiles = execFileSync('git', ['ls-files', '*.mjs', '*.js', '*.cjs'], { cwd: fileURLToPath(new URL('..', import.meta.url)), encoding: 'utf8' }).trim().split('\n').filter((f) => !f.startsWith('docs/'));
const launchers = scriptFiles.filter((f) => LAUNCH.test(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')));
const unguarded = launchers.filter((f) => !/assertBrowserAllowed\(|startChrome\(/.test(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')));
is(`every launcher calls the guard (${unguarded.join(', ') || 'none missing'})`, launchers.includes('scripts/lib/chrome.mjs') && !unguarded.length);
// Chrome with no usable login keychain waits forever on a prompt it cannot show (barkpark-supervision #302), so every
// launch takes chromeArgs with --use-mock-keychain, and no other file builds Chrome launch flags of its own.
is('the shared Chrome arguments carry --use-mock-keychain', [false, true].every((kept) => chromeArgs(1, '/tmp/p', kept).includes('--use-mock-keychain')));
const codeFiles = [...new Set(execFileSync('git', ['ls-files', '*.mjs', '*.js', '*.cjs'], { cwd: fileURLToPath(new URL('..', import.meta.url)), encoding: 'utf8' }).trim().split('\n'))];
const ownFlags = codeFiles.filter((f) => f !== 'scripts/check-start-chrome.mjs' && !f.startsWith('docs/')
  && /--remote-debugging|--headless/.test(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')));
is(`no other file builds Chrome launch flags (${ownFlags.join(', ')})`, ownFlags.join() === 'scripts/lib/chrome.mjs');
// A stand-in that never answers on DevTools, with a worker in its group, given a short wait of its own: stopped when
// it runs out, group and profile with it. Markers hidden: no real browser starts.
fs.existsSync = (p) => (NO_BROWSER_MARKERS.includes(p) ? false : realExists(p));
syncBuiltinESMExports();
const hung = fake('hung', '#!/bin/sh\necho "$@" > "$0.args"\nsleep 60 & echo $! > "$0.worker"\nwait\n');
process.env.CHROME = hung;
let hangError;
try { await startChrome(port, { waitMs: 1000 }); } catch (e) { hangError = e; }
fs.existsSync = realExists;
syncBuiltinESMExports();
is(`a Chrome that never answers is stopped when its wait runs out (${hangError?.message})`, /was not up after 1 s, so it was stopped/.test(hangError?.message ?? ''));
is('it was started with --use-mock-keychain', readFileSync(`${hung}.args`, 'utf8').trim().split(' ').includes('--use-mock-keychain'));
is('and its group and profile are gone', !alive(Number(readFileSync(`${hung}.worker`, 'utf8'))) && !existsSync(profileDir(port)));
// On a marked machine (either marker) the real launcher refuses too, and the start and teardown cases below run on CI.
if (NO_BROWSER_MARKERS.some((m) => realExists(m))) {
  const real = spawnSync(process.execPath, [fileURLToPath(new URL('headless.mjs', import.meta.url)), '--', 'true'], {
    encoding: 'utf8', timeout: 30_000, killSignal: 'SIGKILL', env: { ...process.env, CDP_PORT: String(port) },
  });
  is('scripts/headless.mjs refuses on this marked machine', real.status !== 0 && real.stderr.includes('FLEET_NO_BROWSER'));
  done(' (this machine is marked no-browser: the launcher refused, the start and teardown cases run on CI)');
}
// The stand-in's pid comes from the pid file while the start waits: under load a stand-in can be stopped before its own first line runs.
const fails = async (waitMs) => {
  const t0 = Date.now();
  let pid = 0;
  const watch = setInterval(() => { try { pid = Number(readFileSync(pidFile, 'utf8')) || pid; } catch { /* not there yet, or gone */ } }, 5);
  let threw = false;
  try { await startChrome(port, { waitMs, stopMs: 300 }); } catch { threw = true; }
  clearInterval(watch);
  return { threw, ms: Date.now() - t0, pid };
};

// Never comes up: stopped, with no pid left on file.
process.env.CHROME = fake('never', '#!/bin/sh\nexec sleep 60\n');
const never = await fails(400);
is('a Chrome that never comes up makes it throw', never.threw);
is('and is stopped', never.pid > 0 && await gone(never.pid));
is('and leaves no profile', !existsSync(profileDir(port)));

// Ignores the stop signal: still stopped.
process.env.CHROME = fake('stubborn', "#!/bin/sh\ntrap '' TERM\nwhile :; do sleep 0.1; done\n");
const stubborn = await fails(200);
is('one that ignores the stop is still stopped', stubborn.threw && stubborn.pid > 0 && await gone(stubborn.pid));

// Exits at once: no need to wait out the time.
process.env.CHROME = fake('exits', '#!/bin/sh\nexit 1\n');
const exits = await fails(20000);
is('one that exits throws without waiting out its time', exits.threw && exits.ms < 10000);
is('and leaves no pid on file', !existsSync(pidFile));

// Up after the old 10 s would be fine too: here, up after a short wait, its pid returned and on file.
process.env.CHROME = fake('slow', `#!${process.execPath}\nrequire('node:fs').writeFileSync(${JSON.stringify(join(dir, 'argv'))}, JSON.stringify(process.argv));\nconst p = process.argv.find((a) => a.startsWith('--remote-debugging-port=')).split('=')[1];\nsetTimeout(() => require('node:http').createServer((q, s) => s.end('{}')).listen(+p, '127.0.0.1'), 500);\nsetTimeout(() => process.exit(0), 20000);\n`);
const pid = await startChrome(port, { waitMs: 60000 });
is('a slow start returns its pid', alive(pid) && await chromeUp(port));
is('and has it on file', readFileSync(pidFile, 'utf8') === String(pid));
is('and starts Chrome with no code-sign clone', JSON.parse(readFileSync(join(dir, 'argv'), 'utf8')).includes('--disable-features=MacAppCodeSignClone'));
is('and with a mock keychain', JSON.parse(readFileSync(join(dir, 'argv'), 'utf8')).includes('--use-mock-keychain'));
is('and with scrollbars hidden', JSON.parse(readFileSync(join(dir, 'argv'), 'utf8')).includes('--hide-scrollbars'));
await stopOwnedChrome(port, pid);
is('normal shutdown removes the profile', !existsSync(profileDir(port)));

const reportPid = `
  const state = JSON.parse(require('node:fs').readFileSync(${JSON.stringify(profileDir(port) + '/chrome-owner.json')}));
  require('node:fs').writeSync(1, state.pid + '\\n');
`;
const headless = fileURLToPath(new URL('headless.mjs', import.meta.url));
const runNode = (args, chrome = process.env.CHROME) => spawnSync(process.execPath, args, {
  encoding: 'utf8', timeout: 30_000, killSignal: 'SIGKILL', env: { ...process.env, CHROME: chrome, CDP_PORT: String(port) },
});
const running = (group) => {
  const rows = execFileSync('ps', ['-ww', '-axo', 'pgid=,stat=,command='], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  const flag = ' --user-data-dir=' + profileDir(port);
  return rows.split('\n').some((row) => {
    const [, pgid, stat, argv] = row.match(/^\s*(\d+)\s+(\S+)\s+(.*)$/) ?? [];
    return stat && !stat.startsWith('Z') && (Number(pgid) === group || argv.endsWith(flag) || argv.includes(flag + ' '));
  });
};
const checkTeardown = async (label, reportedPid) => {
  const deadline = Date.now() + 5000;
  while (running(reportedPid) && Date.now() < deadline) await wait(20);
  const survives = running(reportedPid);
  is(`${label} leaves no browser group or profile`, reportedPid > 1 && !survives && !existsSync(profileDir(port)));
  if (survives) {
    const pid = reportedPid || Number(readFileSync(pidFile, 'utf8'));
    await stopChrome(pid, { stopMs: 300 });
  }
  rmSync(profileDir(port), { recursive: true, force: true });
};
const runFailure = async (chrome) => {
  const result = runNode([headless, '--', process.execPath, '-e', reportPid + 'throw new Error("intentional child failure");'], chrome);
  is('browser was ready and the command failed on purpose', result.status === 1 && /intentional child failure/.test(result.stderr));
  await checkTeardown('failed command', Number(result.stdout.trim()));
};
await runFailure(process.env.CHROME);
if (realChrome) await runFailure(realChrome);

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  const result = runNode([headless, '--', process.execPath, '-e', reportPid + `
    process.once('${signal}', () => {
      require('node:fs').writeSync(1, '${signal}\\n');
      process.exit(0);
    });
    setTimeout(() => process.exit(2), 5000);
    process.kill(process.ppid, '${signal}');
  `]);
  const [group, forwarded] = result.stdout.trim().split('\n');
  is(`${signal} is forwarded to the command and preserved on the launcher`, forwarded === signal && result.signal === signal);
  await checkTeardown(signal, Number(group));
}

const exited = runNode(['--input-type=module', '-e', `
  import { writeSync } from 'node:fs';
  import { startChrome } from ${JSON.stringify(new URL('lib/chrome.mjs', import.meta.url))};
  writeSync(1, String(await startChrome(${port})));
  process.exit(0);
`]);
is('a process can exit directly with Chrome open', exited.status === 0);
await checkTeardown('direct exit', Number(exited.stdout.trim()));

// An occupied directory can belong to a concurrent launch that has yet to open DevTools.
mkdirSync(profileDir(port), { mode: 0o700 });
try {
  const marker = join(profileDir(port), 'marker');
  writeFileSync(marker, 'other launch');
  let error;
  try { await startChrome(port); } catch (e) { error = e; }
  is('a same-port launch preserves the other launch profile', error?.code === 'EEXIST' && existsSync(marker));
} finally {
  rmSync(profileDir(port), { recursive: true, force: true });
}

const keptProfile = `/tmp/fluid-editor-chrome-${port}`;
const keptPidFile = join(keptProfile, 'chrome.pid');
mkdirSync(keptProfile, { mode: 0o700 });
try {
  const marker = join(keptProfile, 'marker');
  writeFileSync(marker, 'kept between launches');
  const result = runNode([headless]);
  const keptPid = existsSync(keptPidFile) && Number(readFileSync(keptPidFile, 'utf8'));
  is('the no-argument launcher starts Chrome with a kept profile', result.status === 0 && keptPid > 1
    && result.stdout.includes(`export FLUID_SURFACE=cdp:${port}\nexport FLUID_CHROME_PID=${keptPid}\n`)
    && await chromeUp(port) && existsSync(marker));
} finally {
  if (existsSync(keptPidFile)) await stopChrome(Number(readFileSync(keptPidFile, 'utf8')), { stopMs: 300 });
  rmSync(keptProfile, { recursive: true, force: true });
}

done();
