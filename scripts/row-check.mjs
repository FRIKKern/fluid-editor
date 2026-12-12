// Z3: holds a Layers row with the real mouse and compares each px and each frame with the oracle:
// where a drag starts, when rows pass, how they jump or slide, the ghost, a drop, Escape and z after.
// Usage: npm run row-check (dev server on 5178, FLUID_SURFACE a cdp surface), under 2 min, writes nothing.
// npm run row-check -- --full replays every read, about 9 min, and writes parity/row-check.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { firstRooms, rowReplay, startGaps } from './lib/row-replay.mjs';
const CASES = 98; // the rows row-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const FULL = process.argv.includes('--full');
// Any other argument is refused before the browser is used: a misspelt --full would run the short way, write nothing and exit 0.
const stray = process.argv.slice(2).find((a) => a !== '--full');
if (stray !== undefined) { console.error(`row-check refused, nothing ran: unknown argument ${stray}; it takes only --full`); process.exit(2); }
const results = [];
// The default leaves out five holds that show nothing the other three don't, to stay well under 2 min.
const SKIP = ['frames, Line up 80, down to 23', 'frames, Shape down 80, back to 70', 'frames, Shape down 80, back to 70, down to 71', 'frames, Shape down 30, back to 23', 'frames, Button down 30, back to 0, down to 24'];
// The -EV reads are CAP-Z3PATH's, CAP-Z3PATH2's and CAP-Z3SCORE's steps read again on the new trial with each frames read
// timed from its own move or let go, so their starts get the narrow window (row-replay.mjs startsIn).
for (const name of FULL ? ['CAP-Z3WALK', 'CAP-Z3PATH-EV', 'CAP-Z3PATH2-EV', 'CAP-Z3SCORE-EV'] : ['CAP-Z3SCORE-EV']) {
  const read = (n) => JSON.parse(readFileSync(new URL(`../parity/findings/${n}.json`, import.meta.url))), f = read(name);
  // The same steps read in later sessions (-EV2, -EV3 ...): each frames read must match every session's, as an oracle start can
  // move from one session to the next (task-558a0a5a964f1606).
  const again = [];
  const at = (n) => existsSync(new URL(`../parity/findings/${name}${n}.json`, import.meta.url));
  for (let n = 2; at(n); n++) again.push(read(`${name}${n}`));
  // A gap in the numbers would leave the sessions after it out without a word.
  for (let n = again.length + 3; n < 10; n++) if (at(n)) throw new Error(`${name}${n}.json is there but ${name}${again.length + 2}.json is not`);
  await rowReplay(S, { ...(FULL ? f : { ...f, steps: f.steps.filter((x) => !(x[0] === 'rowFrames' && SKIP.includes(x[4]))) }), again }, (what, ok, d) => {
    results.push({ name: `${name} ${what}`, ok: !!ok });
    if (!ok) console.log(`DIFF ${name} ${what}\n  ${d}`);
  });
}
const pass = results.filter((r) => r.ok).length;
// The spread of ours' starts against the oracle's, so a run on a slower machine shows how much of the window it used.
if (startGaps.length) { const g = [...startGaps].sort((a, b) => a[0] - b[0]); const ms = (v) => `${v > 0 ? '+' : ''}${v}`; console.log(`Starts: ours ${ms(g[0][0])} to ${ms(g.at(-1)[0])} ms from the oracle's over ${g.length} (earliest ${g[0][1]}; latest ${g.at(-1)[1]})`); }
// The least room on the first-frame bound: a slow runner's drift shows here before a read goes red, and a frozen drop shows
// a negative room (task-9522c8aec56686d5). It counts read-sessions: each event-timed frames read once per stored session of it.
if (firstRooms.length) { const [r, at] = [...firstRooms].sort((p, q) => p[0] - q[0])[0]; console.log(`First frame: ${r} ms of room left at the least, over ${firstRooms.length} read-sessions (${at})`); }
console.log(`Row drags: ${pass} of ${results.length} reads match`);
if (FULL) writeFileSync(new URL('../parity/row-check.json', import.meta.url), JSON.stringify({ check: 'Layers row drags', pass, total: results.length, results }, null, 2) + '\n');
process.exit(results.length && pass === results.length ? 0 : 1);
