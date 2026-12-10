// Run a command with the oracle in a headless Chrome for the lifetime of that command.
//   CDP_PORT=9371 node scripts/oracle-headless.mjs --from surface:N -- "$SHELL"
// CDP_PORT is required, with no default: every lane copies the recorder's profile, so nothing may start on it by accident.
// The login comes from the owner's cmux tab: only *.squarespace.com cookies, read once and set
// over the DevTools protocol. Values are never printed or written to a file by this script
// (Chrome keeps them in its profile under /tmp). --from surface:N names the tab, otherwise the
// first cmux tab on the trial site. No tab? Nothing is copied. The copied login is session-only (QUALITY.md):
// a Chrome already running keeps it, a fresh start comes up "not logged in" and needs --from again.
import { execFileSync } from 'node:child_process';
import { startChrome, stopOwnedChrome } from './lib/chrome.mjs';
import { runChromeCommand } from './lib/chrome-command.mjs';
import { evalJs, goto, viewport, pause } from './lib/cmux.mjs';
import { EDITOR, HOST, HOST_RE } from './lib/oracle-site.mjs';

const ORACLE = EDITOR;
const args = process.argv.slice(2);
const separator = args.indexOf('--');
const command = separator < 0 ? [] : args.splice(separator + 1);
if (separator >= 0) args.pop();
const rawPort = process.env.CDP_PORT || '';
const port = Number(rawPort);
const say = (m) => console.error(`oracle-headless: ${m}`);
if (!rawPort) { say('set CDP_PORT to your lane\'s oracle port: CDP_PORT=<port> node scripts/oracle-headless.mjs -- <command>'); process.exit(2); }
if (!/^\d+$/.test(rawPort) || port < 1 || port > 65535) { say(`CDP_PORT must be a port number (1-65535), got "${rawPort}"`); process.exit(2); }

// Only --from surface:N is known; anything else stops here, before a Chrome is started.
let fromTab = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] !== '--from') { say(`unknown argument "${args[i]}": the only flag is --from surface:N`); process.exit(2); }
  const v = args[++i];
  if (fromTab || !/^surface:\d+$/.test(v || '')) { say(`--from takes one cmux tab as surface:N, got "${v ?? ''}"`); process.exit(2); }
  fromTab = v;
}

if (!command.length) {
  say('usage: node scripts/oracle-headless.mjs [--from surface:N] -- <command> [args]');
  process.exit(2);
}

function findTab() {
  if (fromTab) return fromTab;
  try {
    return execFileSync('cmux', ['tree'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').map((l) => HOST_RE.test(l) && l.match(/surface (surface:\d+) \[browser\]/)).find(Boolean)?.[1] || null;
  } catch { return null; }
}

function readCookies(tab) {
  const raw = JSON.parse(execFileSync('cmux', ['browser', '--surface', tab, 'cookies', 'get', '--json'], { encoding: 'utf8', maxBuffer: 1e7, stdio: ['ignore', 'pipe', 'ignore'] }));
  return (Array.isArray(raw) ? raw : raw.cookies).filter((c) => /(^|\.)squarespace\.com$/.test(String(c.domain))).map((c) => {
    const out = { name: c.name, value: c.value, domain: c.domain, path: c.path || '/', secure: !!c.secure, httpOnly: !!(c.httpOnly ?? c.http_only) };
    const e = c.expires ?? c.expiresDate;
    if (typeof e === 'number' && e > 0) out.expires = e;
    return out;
  });
}

async function setCookies(cookies) {
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page' && !t.url.startsWith('chrome://'));
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const reply = await new Promise((res) => { ws.onmessage = (m) => { const x = JSON.parse(m.data); if (x.id === 1) res(x); }; ws.send(JSON.stringify({ id: 1, method: 'Network.setCookies', params: { cookies } })); });
  ws.close();
  if (reply.error) throw new Error(`setCookies failed: ${reply.error.message}`);
}

const pid = await startChrome(port);
try {
  const S = `cdp:${port}`;
  const tab = findTab();
  if (tab) {
    const cookies = readCookies(tab);
    await setCookies(cookies);
    say(`copied ${cookies.length} squarespace.com cookies from ${tab}`);
  } else say('no cmux tab on the trial site, so no login copied: a running Chrome keeps its session, a fresh start is "not logged in" (start again with --from surface:N)');

  viewport(S, 1600, 1000);
  const at = evalJs(S, '(() => JSON.stringify(location.host))()');
  if (String(at) !== HOST) {
    goto(S, ORACLE);
    await pause(4000);
  }
  const state = evalJs(S, `(() => JSON.stringify({ host: location.host, login: !!document.querySelector('input[type=password]') }))()`);
  if (state.login || state.host !== HOST) {
    say(`not logged in (at ${state.host})`);
    process.exitCode = 1;
  } else {
    process.exitCode = await runChromeCommand(command, 'ORACLE_SURFACE', port);
  }
} finally {
  await stopOwnedChrome(port, pid);
}
