// Start a headless Chrome on a port, or find the one already there. One profile per port, so
// checkouts run side by side. TMPDIR must be /tmp/: Chrome hangs with the default one on this Mac.
// MacAppCodeSignClone off: each start otherwise leaves a full copy of Chrome in /var/folders when it is killed (7,141 on 2026-11-29).
// --use-mock-keychain: with HOME moved or the keychain locked, Chrome 159 waits forever on a keychain prompt it can't
// show, and no page ever draws (barkpark-supervision #302).
// --hide-scrollbars, bare: the checks' oracles are measured without scrollbars, so bars stay hidden. Real bars: see #2119.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';
import { closeOwnedChrome, ownChrome, releaseChrome, reapStaleChrome } from './chrome-process.mjs';
import { assertBrowserAllowed } from './no-browser.mjs';

export const chromeUp = async (port, parentSignal = undefined) => {
  try {
    const timeout = AbortSignal.timeout(1500);
    const signal = parentSignal ? AbortSignal.any([timeout, parentSignal]) : timeout;
    return (await fetch(`http://127.0.0.1:${port}/json/version`, { signal })).ok;
  } catch { return false; }
};

// Every Chrome start's arguments, and the only place they are written (check-start-chrome.mjs fences it).
export const chromeArgs = (port, dir, keepRunning = false) => ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`,
  '--window-size=1880,1000', '--hide-scrollbars', '--force-device-scale-factor=1',
  ...(keepRunning ? [] : ['--disable-breakpad', '--disable-crash-reporter']),
  '--disable-features=MacAppCodeSignClone', '--use-mock-keychain', 'about:blank'];

const profilePrefix = '/tmp/fluid-editor-chrome-owned-';
export const profileDir = (port) => `${profilePrefix}${port}`;

export function stopOwnedChrome(port, pid) {
  return closeOwnedChrome(profileDir(port), pid);
}

// Refuses on a machine marked no-browser before it reaps, borrows or spawns anything (no-browser.mjs).
// A borrowed DevTools port has no owned PID. Only the process that started a group can stop it.
export async function startChrome(port, { waitMs = 60000, stopMs = 5000, signal = undefined, keepRunning = false } = {}) {
  assertBrowserAllowed();
  const dir = keepRunning ? `/tmp/fluid-editor-chrome-${port}` : profileDir(port);
  if (!keepRunning) reapStaleChrome(profilePrefix);
  const up = await chromeUp(port, signal);
  signal?.throwIfAborted();
  if (up) {
    if (!keepRunning) return null;
    try { return Number(readFileSync(`${dir}/chrome.pid`, 'utf8')); } catch { return null; }
  }
  const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  // Reserve the owned profile before entering the cleanup path. EEXIST belongs to the other launcher.
  mkdirSync(dir, { recursive: keepRunning, mode: 0o700 });
  let child;
  try {
    child = spawn(chrome, chromeArgs(port, dir, keepRunning),
    { detached: true, stdio: 'ignore', env: { ...process.env, TMPDIR: '/tmp/' } });
    let gone = false;
    child.once('exit', () => { gone = true; });
    child.once('error', () => { gone = true; });
    ownChrome(dir, child, { keepProfile: keepRunning });
    child.unref();
    const end = performance.now() + waitMs;
    while (!gone) {
      const ready = await chromeUp(port, signal);
      signal?.throwIfAborted();
      if (ready && !gone && child.pid) {
        if (keepRunning) releaseChrome(dir);
        return child.pid;
      }
      const remaining = end - performance.now();
      if (gone || remaining <= 0) break;
      await pause(Math.min(200, remaining), undefined, { signal });
    }
    throw new Error(gone ? `headless Chrome on ${port} exited before it came up`
      : `headless Chrome on ${port} was not up after ${waitMs / 1000} s, so it was stopped`);
  } catch (error) {
    try {
      if (child) await closeOwnedChrome(dir, child.pid, { stopMs });
      else if (!keepRunning) rmSync(dir, { recursive: true, force: true });
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], error.message, { cause: error });
    }
    throw error;
  }
}
