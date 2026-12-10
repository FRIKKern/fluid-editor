// Run a local browser check with Chrome for the lifetime of the command.
//   CDP_PORT=9341 node scripts/headless.mjs -- npm run chrome-check
// The no-argument CI launcher leaves Chrome running for the workflow's next command.
import { startChrome, stopOwnedChrome } from './lib/chrome.mjs';
import { runChromeCommand } from './lib/chrome-command.mjs';

const raw = process.env.CDP_PORT || '9333';
const port = Number(raw);
if (!/^\d+$/.test(raw) || port < 1 || port > 65535) {
  console.error(`CDP_PORT must be a port number (1-65535), got "${raw}"`);
  process.exit(2);
}
const [separator, ...command] = process.argv.slice(2);
if (separator !== undefined && (separator !== '--' || !command.length)) {
  console.error('usage: node scripts/headless.mjs [-- <command> [args]]');
  process.exit(2);
}

if (separator === undefined) {
  const pid = await startChrome(port, { keepRunning: true });
  console.log(`export FLUID_SURFACE=cdp:${port}`);
  if (pid) console.log(`export FLUID_CHROME_PID=${pid}`);
} else {
  const pid = await startChrome(port);
  try {
    process.exitCode = await runChromeCommand(command, 'FLUID_SURFACE', port);
  } finally {
    await stopOwnedChrome(port, pid);
  }
}
