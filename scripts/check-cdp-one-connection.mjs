// cdp() in scripts/lib/cmux.mjs keeps one connection to Chrome for a whole run, and each call still starts clean: a page
// session of its own, detached when the call ends, so nothing a call turned on reaches the next. A Chrome that dies or
// goes quiet fails the call in time and names itself, and the call after it connects anew.
// Against a stand-in for Chrome's DevTools port, no browser. It runs in a thread, since cdp() blocks this one.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync,readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { HOST } from './lib/oracle-site.mjs';

// ---------- the stand-in ----------
// Two pages and a stray chrome:// tab. As in Chrome, what a session sets (media, a width) holds while that session lives,
// and a command to a session that is gone is an error. The js of an eval says what to do: DIE, SILENT, PAGE ...
function standIn() {
  const sessions = new Map(), log = { connections: 0, open: 0, attached: [], detached: [], stray: 0, asked: [], evals: [], pressed: 0 };
  let page = true;
  const held = (what) => [...sessions.values()].map((s) => s[what]).find(Boolean);
  const server = createServer((req, res) => {
    log.asked.push(`${req.method} ${req.url}`);
    const tab = (id, url) => ({ id, type: 'page', url });
    res.end(JSON.stringify(req.url === '/json/version' ? { webSocketDebuggerUrl: `ws://127.0.0.1:${server.address().port}/devtools/browser/B` }
      : [tab('X', 'chrome://settings/'), ...(page ? [tab('P1', 'http://x/'), tab('P2', 'http://y/')] : [])]));
  });
  const evaluate = (js, socket, sessionId) => {
    log.evals.push(js);
    if (js === 'DIE') { socket.destroy(); return null; }
    if (js === 'SILENT') return null;
    if (js === 'PAGE') { sessions.delete(sessionId); return { method: 'Target.detachedFromTarget', params: { sessionId } }; }
    if (js === 'NOPAGE') page = false;
    if (/^\(\) => (LATER|NEVER)$/.test(js)) return { result: { result: { type: 'function', value: {} } } }; // as Chrome gives a function by value
    if (js === '(() => NEVER)()' || js === 'NOTYET') return { result: { result: { type: 'boolean', value: false } } };
    if (js === '(() => LATER)()') return { result: { result: { type: 'boolean', value: log.evals.filter((x) => x === js).length > 2 } } };
    if (js === 'THROW') return { result: { exceptionDetails: { text: 'Uncaught', exception: { description: 'Error: boom' } } } };
    const value = { MEDIA: held('media') ?? 'screen', innerWidth: held('width') ?? 1600, NAME: `  ${workerData.name}\n`, HALF: 'a\ud800b' }[js]
      ?? (js.includes('#save') ? { x: 5, y: 5, label: 'save', host: HOST } : 1);
    return { result: { result: { value } } };
  };
  server.on('upgrade', (req, socket) => {
    log.connections++; log.open++;
    const own = new Set();
    const accept = createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    const reply = (obj) => { const b = Buffer.from(JSON.stringify(obj)); socket.write(Buffer.concat([Buffer.from(b.length < 126 ? [0x81, b.length] : [0x81, 126, b.length >> 8, b.length & 255]), b])); };
    const answer = ({ id, method, params, sessionId }) => {
      if (method === 'Target.attachToTarget') { const s = `S${log.attached.length + 1}`; log.attached.push(params.targetId); sessions.set(s, {}); own.add(s); return reply({ id, result: { sessionId: s } }); }
      if (method === 'Target.detachFromTarget') { log.detached.push(params.sessionId); sessions.delete(params.sessionId); return reply({ id, result: {} }); }
      if (!sessions.has(sessionId)) { log.stray++; return reply({ id, error: { message: 'Session with given id not found.' } }); }
      if (method === 'Emulation.setEmulatedMedia') sessions.get(sessionId).media = params.media;
      if (method === 'Emulation.setDeviceMetricsOverride') sessions.get(sessionId).width = params.width;
      if (method === 'Input.dispatchMouseEvent' && params.type === 'mousePressed') log.pressed++;
      const said = method === 'Runtime.evaluate' ? evaluate(params.expression, socket, sessionId) : { result: {} };
      if (said) reply(said.method ? said : { id, sessionId, ...said });
    };
    let buf = Buffer.alloc(0);
    socket.on('error', () => {});
    socket.on('end', () => socket.end()); // the caller's end closed: node's http server leaves its own half open
    socket.on('close',() => { log.open--; for (const s of own) sessions.delete(s); });
    socket.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      for (;;) {
        if (buf.length < 2) return;
        let len = buf[1] & 127, at = 2;
        if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); at = 4; }
        if (buf.length < at + 4 + len) return;
        const mask = buf.subarray(at, at + 4), body = Buffer.from(buf.subarray(at + 4, at + 4 + len)).map((x, i) => x ^ mask[i % 4]);
        const op = buf[0] & 15;
        buf = buf.subarray(at + 4 + len);
        if (op === 8) { socket.end(); return; }
        if (op === 1) answer(JSON.parse(body.toString()));
      }
    });
  });
  parentPort.on('message', () => parentPort.postMessage(log));
  server.listen(workerData.port, '127.0.0.1', () => parentPort.postMessage(server.address().port));
}
if (!isMainThread) standIn();
else {
  const { browser, cdp, evalJs, viewport, waitFor } = await import('./lib/cmux.mjs');
  const said = (worker) => new Promise((r) => worker.once('message', r));
  const chrome = async (name, port = 0) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { name, port } });
    port = await said(worker);
    return { port, surface: `cdp:${port}`, log: () => { worker.postMessage(''); return said(worker); }, stop: () => worker.terminate() };
  };
  let pass = 0, total = 0;
  const is = (what, ok, got) => { total++; if (ok) pass++; console.log(`${what.padEnd(100)} ${ok ? 'ok' : `FAIL ${JSON.stringify(got)}`}`); };
  // What a call that must fail threw, and the ms it took.
  const fails = (fn) => { const t0 = Date.now(); let e; try { e = { gave: fn() }; } catch (x) { e = x; } return { ms: Date.now() - t0, message: e.message, stderr: e.stderr, status: e.status, code: e.code, gave: e.gave }; };
  const until = async (test) => { for (const end = Date.now() + 5000; Date.now() < end;) { if (await test()) return true; await new Promise((r) => setTimeout(r, 20)); } return false; };
  const SOON = 5000; // far under the 120 s a call may take
  const tmp = mkdtempSync(join(tmpdir(), 'cdp-one-connection-'));

  // One connection, a session for each call.
  const a = await chrome('a');
  for (let n = 0; n < 20; n++) evalJs(a.surface, '1');
  browser(a.surface, 'click', '#b');
  let log = await a.log();
  is('21 calls use one connection', log.connections === 1 && log.open === 1, log);
  is('  each attaches a session of its own to the first page that is not chrome://', log.attached.join() === Array(21).fill('P1').join(), log.attached);
  is('  and detaches it', log.detached.join() === Array.from({ length: 21 }, (_, n) => `S${n + 1}`).join() && log.stray === 0, log.detached);
  is('  and asks for the page list each time', log.asked.filter((q) => q === 'GET /json/list').length === 21, log.asked);
  is('the text comes back trimmed, and a lone half of a pair as a process would print it', cdp(a.surface, { op: 'eval', js: 'NAME' }) === 'a' && cdp(a.surface, { op: 'eval', js: 'HALF' }) === 'a\ufffdb');
  const print = cdp(a.surface, { op: 'print', js: 'MEDIA' }), after = evalJs(a.surface, 'MEDIA');
  is('print media holds for its own call only', print === 'print' && after === 'screen', { print, after });

  // A wait given a function calls it and waits for what it says.
  waitFor(a.surface, '() => LATER', 5);
  log = await a.log();
  is('a wait given a function calls it, again until it says yes', log.evals.filter((js) => js === '(() => LATER)()').length === 3, log.evals);
  const never = ['() => NEVER', 'NOTYET'].map((js) => fails(() => waitFor(a.surface, js, 1)).stderr);
  is('  and fails at its limit when it never does, as a plain condition does', never.every((s) => s === 'timeout: Condition not met before timeout\n'), never);

  // Failures: the fields callers read, and the call after.
  let before = await a.log();
  let e = fails(() => evalJs(a.surface, 'THROW'));
  is('an error in the page: stderr, status 1 and the command in the message, as from a process', e.stderr === 'js_error: Error: boom\n' && e.status === 1 && /^Command failed: .*"op":"eval".*\njs_error: Error: boom\n$/.test(e.message), e);
  log = await a.log();
  is('  and its session is detached too', log.detached.length === before.detached.length + 1 && log.detached.length === log.attached.length, log);
  e = fails(() => cdp(a.surface, { op: 'nope' }));
  is('an unknown op is refused by name, and nothing is sent', e.stderr === 'unknown cdp op "nope"\n' && (await a.log()).attached.length === log.attached.length, e);
  e = fails(() => evalJs(a.surface, 'PAGE'));
  is('the page closes mid-call: the call fails at once, naming the port and the op', e.stderr === `headless Chrome on port ${a.port} closed the connection during eval\n` && e.ms < SOON, e);
  is('  and the next call works on the same connection', evalJs(a.surface, '1') === 1 && (await a.log()).connections === 1);
  e = fails(() => evalJs(a.surface, 'DIE'));
  is('the connection dies mid-call: the call fails at once, naming the port and the op', e.stderr === `headless Chrome on port ${a.port} closed the connection during eval\n` && e.ms < SOON, e);
  const next = evalJs(a.surface, '1');
  log = await a.log();
  is('  and the next call opens a new connection', next === 1 && log.connections === 2 && log.open === 1, log);
  is('  and the call that failed was sent once, never again', log.evals.filter((js) => js === 'DIE').length === 1, log.evals);
  e = fails(() => cdp(a.surface, { op: 'eval', js: 'SILENT' }, 400));
  is('Chrome never answers: the call fails at its limit, naming the port, the op and the limit', e.code === 'ETIMEDOUT' && e.status === null && !e.stderr && e.message === `headless Chrome on port ${a.port} gave no answer to eval in 0.4 s` && e.ms >= 400 && e.ms < 400 + SOON, e);
  const later = evalJs(a.surface, '1');
  is('  and the next call opens a new connection, the old one closed', later === 1 && (await a.log()).connections === 3 && await until(async () => (await a.log()).open === 1), await a.log());

  // A variable counts for the call it is set for: the way past the oracle's Save, and the no-browser marker.
  const save = () => fails(() => browser(a.surface, 'click', '#save')).stderr;
  const pressed = (await a.log()).pressed, first = save();
  process.env.ORACLE_ALLOW_SAVE = '1';
  const allowed = save();
  delete process.env.ORACLE_ALLOW_SAVE;
  const last = save();
  is('ORACLE_ALLOW_SAVE lets one Save through while it is set, none before or after', [first, last].every((s) => /refused to click "save" on the oracle/.test(s)) && allowed === undefined && (await a.log()).pressed === pressed + 1, { first, allowed, last });

  // Two ports, each its own.
  const b = await chrome('b');
  const names = [a, b, a, b].map((c) => evalJs(c.surface, 'NAME')).join('');
  is('two ports in turn: each answers for itself, on one connection of its own', names === 'abab' && (await b.log()).connections === 1 && (await a.log()).connections === 3, names);
  await b.stop();
  e = fails(() => evalJs(b.surface, 'NAME'));
  is('one of them stops: its call fails at once by port, the other goes on', e.stderr === `no headless Chrome on port ${b.port}\n` && e.ms < SOON && evalJs(a.surface, 'NAME') === 'a', e);
  const c = await chrome('c', b.port);
  is('  and a new Chrome on that port is found by the next call', evalJs(c.surface, 'NAME') === 'c');

  // A width under 500 px outlives its call: a process of its own holds it, on its own connection.
  const dir = `/tmp/fluid-editor-viewport-${c.port}`;
  e = fails(() => viewport(c.surface, 400, 800));
  const pid = existsSync(`${dir}/narrow.pid`) ? Number(readFileSync(`${dir}/narrow.pid`, 'utf8')) : NaN;
  const alive = () => { try { process.kill(pid, 0); return true; } catch { return false; } };
  is('a narrow viewport is held by a process of its own through the calls after it', evalJs(c.surface, 'innerWidth') === 400 && pid !== process.pid && alive() && (await c.log()).open === 2, e);
  await c.stop();
  is('  and that process ends with its Chrome', await until(() => !alive()));
  rmSync(dir, { recursive: true, force: true });

  const script = `import { evalJs } from ${JSON.stringify(new URL('./lib/cmux.mjs', import.meta.url).href)}; console.log(evalJs('${a.surface}', 'NAME'));`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8', timeout: 20000 });
  is('a script that is done ends, the connection does not hold it', r.status === 0 && r.stdout === 'a\n', r);

  evalJs(a.surface, 'NOPAGE');
  writeFileSync(join(tmp, 'marker'), '');
  process.env.FLEET_NO_BROWSER_MARKER = join(tmp, 'marker');
  e = fails(() => evalJs(a.surface, '1'));
  is('no page on a machine marked no-browser: refused, no tab asked for', /Nettleseren startes ikke her/.test(e.stderr) && !(await a.log()).asked.some((q) => q.startsWith('PUT')), e);

  rmSync(tmp, { recursive: true, force: true });
  console.log(`check-cdp-one-connection: ${pass} of ${total} pass (holds 26)`);
  process.exit(pass === total && total === 26 ? 0 : 1);
}
