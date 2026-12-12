// Every stored browser check (each check in scripts/ci-checks.mjs CHECKS) counts its own rows, `const CASES = <n>;` in its
// script (or `const <NAME>_CASES = <n>;`, scripts/lib/cases-count.mjs), and parity/<check>.json must store that many.
// #823, #824 and #826 raised scrolling-check's CASES from 1213 to 1323 and left the stored file at 1213, and nothing
// failed. CI's own compare (ci-count.mjs) only turns a job red on fewer rows than stored, so a stored file missing rows
// stayed green for weeks: t11-check (required) lacked 39 rows from #572 to 12-12. ci-count.mjs and ci-shards.mjs hold a
// run's total to CASES; this holds the stored total to it. A run of the check rewrites the file.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { CHECKS } from './ci-checks.mjs';
import { casesName, casesOf } from './lib/cases-count.mjs';

const read = (p) => { try { return readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'); } catch { return null; } };

// Stored checks with no row total to hold: each with why. The stored file must keep having no total.
const NO_COUNT = {
  'coverage-check': 'it stores the oracle controls matched against ours (matched, counts, unread), not rows with a total',
};

// Stale on main when the guard came in (12-12, bfc65002): the stored file holds fewer rows than the check runs (its CASES,
// as main's browser-checks run 48866890573 counted them). Each entry is the total main stores. Re-storing goes through the
// normal one-at-a-time store runs; then the entry must go (this check fails while a stored entry stays). The list may
// only shrink: no new entries, and KNOWN_MAX goes down with it.
const KNOWN = {
  'accordion-check': 90, // runs 101
  'accordion-styles-check': 72, // runs 78
  'button-check': 41, // runs 63
  'code-check': 1146, // runs 1257 (--full, macOS)
  'design-edit-check': 10, // runs 15
  'fold-check': 188, // runs 194
  'form-check': 979, // runs 1077
  'image-design-check': 59, // runs 124
  'image-import-check': 86, // runs 117
  'image-shape-check': 47, // runs 57
  'marks-check': 1730, // runs 1790
  'paste-check': 95, // runs 111 (--full)
  'shape-check': 239, // runs 249
  'snap-check': 264, // runs 281
  't11-check': 248, // runs 287
  'x6-check': 647, // runs 648
};
const KNOWN_MAX = 16;

const scripts = new URL('./', import.meta.url);
const names = [...new Set([
  ...CHECKS.map(([c]) => c),
  // A check script with a CASES line that CHECKS doesn't run is held too.
  ...readdirSync(scripts).filter((n) => n.endsWith('-check.mjs') && /^const CASES = \d+;/m.test(read(`scripts/${n}`) ?? '')).map((n) => n.replace(/\.mjs$/, '')),
])].sort();

const bad = [];
let held = 0, known = 0;
const storedTotal = (c) => {
  if (!existsSync(new URL(`../parity/${c}.json`, import.meta.url))) return undefined;
  try { return JSON.parse(read(`parity/${c}.json`)).total; } catch { return null; }
};
if (Object.keys(KNOWN).length > KNOWN_MAX) bad.push(`KNOWN lists ${Object.keys(KNOWN).length} checks, more than KNOWN_MAX ${KNOWN_MAX}: it may only shrink. Store the check again instead`);
for (const c of Object.keys(KNOWN)) if (!names.includes(c)) bad.push(`KNOWN names ${c}, which is not a stored check: take it out`);
for (const c of names) {
  const total = storedTotal(c);
  if (NO_COUNT[c]) {
    if (Number.isFinite(total)) bad.push(`parity/${c}.json now stores a total (${total}): give its script a CASES line and take ${c} out of NO_COUNT`);
    continue;
  }
  const info = casesOf(c, read);
  if (!info) { bad.push(`${c}: no script to read its CASES from`); continue; }
  if (info.cases === null) { bad.push(`${info.file} has no line ${info.file === `scripts/${c}.mjs` ? '`const CASES = <n>;` or ' : ''}\`const ${casesName(c)} = <n>;\` saying how many rows ${c} runs`); continue; }
  if (total === undefined) { bad.push(`${info.file} counts ${info.cases} cases for ${c}, but parity/${c}.json is missing`); continue; }
  held++;
  if (c in KNOWN) {
    if (total === info.cases) bad.push(`parity/${c}.json is stored again (${total}, its ${info.name}): take ${c} out of KNOWN and lower KNOWN_MAX`);
    else if (total !== KNOWN[c]) bad.push(`parity/${c}.json stores ${total}, not the ${KNOWN[c]} KNOWN holds, and ${info.file} counts ${info.cases}: store it again from a full run`);
    else known++;
    continue;
  }
  if (total !== info.cases) bad.push(`${info.file} counts ${info.cases} cases for ${c}, parity/${c}.json stores ${total}: run the check again`);
}
for (const b of bad) console.log(`cases: ${b}`);
// No skip-pass: the list must still find the checks, scrolling-check among them.
if (!held || !names.includes('scrolling-check')) { console.log('cases: no stored check found to hold to its CASES (scrolling-check has one)'); process.exit(1); }
const extra = `${known ? `; ${known} known stale, in KNOWN, to be stored again` : ''}; ${Object.keys(NO_COUNT).join(', ')} has no row total`;
console.log(bad.length ? `cases: ${bad.length} problem${bad.length > 1 ? 's' : ''} in ${held} stored totals` : `cases ok: ${held - known} of ${held} stored totals equal their CASES${extra}`);
process.exit(bad.length ? 1 : 0);
