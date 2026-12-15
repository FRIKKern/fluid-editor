import { readFileSync } from 'node:fs';

// A section's first phone edit keeps the page order (CAP-A2PHONEEDIT), which a sort by phone row can't see.
// A same-z pair over each other on desktop: the page order shows which one paints on top (CAP-A2SAMEZ).
export const STOP_MOVES = ['CAP-STOPMOVE', 'CAP-STOPMOVE2', 'CAP-STOPMOVE3', 'CAP-A2STOPMOVE4', 'CAP-A2STOPMOVE5'];
const DOM_ORDER = new Set(['CAP-A2PHONEEDIT', 'CAP-A2SECONDEDIT', 'CAP-A2RESIZEAHEAD', 'CAP-A2SAMEZ', 'CAP-A2SHRINKWHY', 'CAP-A2SHRINKWHY2', ...STOP_MOVES]);
export const KNOWN = new Set(JSON.parse(readFileSync(new URL('../../parity/neworder-known.json', import.meta.url))));
// Z8: require the captured order and areas, once per run, even if the known list changes.
export const U5 = ['A', 'B'].map((run) => `CAP-A2STOPMOVE5 ${run} u5 4 button moved 4 right`);
const u5Pair = [['1/2/3/10', '1/2/7/10', 1], ['4/2/10/8', '3/2/9/10', 2]];
const u5Oracle = [...u5Pair, ['1/10/2/14', '9/2/10/10', 3], ['1/6/3/12', '10/2/12/10', 4]];
// Only accept the two unsteady reads when the entire result matches the second capture.
const w2Repeat = JSON.parse(readFileSync(new URL('../../parity/findings/CAP-A2SHRINKWHY2.json', import.meta.url))).reads;

// Most reads compare blocks by phone row. For DOM_ORDER, keep the page order on both sides and in the repeat.
export function compareRead(file, label, read, blocks, ourRows, drawn) {
  const name = `${file} ${label}`;
  const byRow = (x) => DOM_ORDER.has(file) ? x : x.toSorted((a, b) => parseInt(a[1]) - parseInt(b[1]));
  const z = !!read.stack?.[0]?.z;
  const rows = byRow(read.stack ? read.stack.map((b) => [b.desktop, b.phone, ...(z ? [Number(b.z[0])] : [])]) : read.areas);
  const ours = byRow(blocks), sectionRows = read.section?.rows;
  const same = JSON.stringify(ours) === JSON.stringify(rows) && (sectionRows === undefined || sectionRows === ourRows);
  const ok = same && !drawn.length;
  const diff = `oracle ${JSON.stringify(rows)} rows ${sectionRows}, ours ${JSON.stringify(ours)} rows ${ourRows}, phone draws other rows for ${JSON.stringify(drawn)}`;
  if (U5.includes(name)) {
    const exact = ok && sectionRows === undefined && JSON.stringify(rows) === JSON.stringify(u5Oracle);
    return { name, same: exact, known: false, diffs: exact ? [] : [diff] };
  }
  if (file === 'CAP-A2SHRINKWHY' && label.startsWith('w2 ')) {
    const repeat = w2Repeat[label];
    const other = byRow(repeat.stack.map((b) => [b.desktop, b.phone, Number(b.z[0])]));
    const exact = !drawn.length && ourRows === repeat.section.rows && JSON.stringify(ours) === JSON.stringify(other);
    return { name, same: ok, known: !ok && exact && KNOWN.has(name), diffs: ok ? [] : [diff] };
  }
  return { name, same: ok, known: !ok && KNOWN.has(name), diffs: ok ? [] : [diff] };
}
