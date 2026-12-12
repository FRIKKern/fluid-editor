// Start a headless Chrome on a port, or find the one already there. One profile per port, so
// checkouts run side by side. TMPDIR must be /tmp/: Chrome hangs with the default one on this Mac.
// MacAppCodeSignClone off: each start otherwise leaves a full copy of Chrome in /var/folders when it is killed (7,141 on 2026-11-29).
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

// Every launch passes these, and no other script builds Chrome arguments (check-start-chrome.mjs fences it).
// --use-mock-keychain: with no usable login keychain (a moved HOME, a locked keychain, a session without UI)
// Chrome otherwise waits forever on a keychain prompt it cannot show (barkpark-supervision #302).
export const CHROME_ARGS = Object.freeze(['--headless=new','--use-mock-keychain', '--window-size=1880,1000',
  '--hide-scrollbars=false', '--force-device-scale-factor=1', '--disable-features=MacAppCodeSignClone']);
// The launch itself gets at most this long to answer on DevTools; the work after it keeps its own timeouts.
export const LAUNCH_LIMIT_MS = 15000;

const profilePrefix = '/tmp/fluid-editor-chrome-owned-';
export const profileDir = (port) => `${profilePrefix}${port}`;

export function stopOwnedChrome(port, pid) {
  return closeOwnedChrome(profileDir(port), pid);
}

// Refuses on a machine marked no-browser before it reaps, borrows or spawns anything (no-browser.mjs).
// A borrowed DevTools port has no owned PID. Only the process that started a group can stop it.
export async function startChrome(port, { waitMs = LAUNCH_LIMIT_MS, stopMs = 5000, signal = undefined, keepRunning = false } = {}) {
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
    const crashOff = keepRunning ? [] : ['--disable-breakpad', '--disable-crash-reporter'];
    child = spawn(chrome, [...CHROME_ARGS, ...crashOff, `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, 'about:blank'],
    { detached: true, stdio: 'ignore', env: { ...process.env, TMPDIR: '/tmp/' } });
    let gone = false;
    child.once('exit', () => { gone = true; });
    child.once('error', () => { gone = true; });
    ownChrome(dir, child, { keepProfile: keepRunning });
    child.unref();
    const limit = Math.min(waitMs, LAUNCH_LIMIT_MS);
    const end = performance.now() + limit;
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
      : `Chrome launch timed out after ${limit / 1000} s on ${port}: DevTools never answered /json/version, so it was stopped`);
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
