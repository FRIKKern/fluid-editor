// Start a headless Chrome for our editor's checks, so they never need a visible tab:
//   eval "$(node scripts/headless.mjs)"     prints: export FLUID_SURFACE=cdp:9333
//                                           and export FLUID_CHROME_PID=<pid> when it knows Chrome's pid
// For the oracle in headless Chrome, see scripts/oracle-headless.mjs.
import { startChrome } from './lib/chrome.mjs';

const raw = process.env.CDP_PORT || '9333';
const port = Number(raw);
if (!/^\d+$/.test(raw) || port < 1 || port > 65535) {
  console.error(`CDP_PORT must be a port number (1-65535), got "${raw}"`);
  process.exit(2);
}
const pid = await startChrome(port);
console.log(`export FLUID_SURFACE=cdp:${port}`);
if (pid) console.log(`export FLUID_CHROME_PID=${pid}`);
