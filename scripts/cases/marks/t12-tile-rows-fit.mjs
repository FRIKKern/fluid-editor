// T12: Archive's and Menu's tile rows follow the tile's outer height, padding in (CAP-T12TILEROWS-PREDICTED.json, never
// built). A fit on the oracle's seen reads, not of our editor: rows = max(1, round(outer / pitch)), the outer height the
// lowest leaf plus the tile's trailing room. Archive's Index closes each group 44.8 below its last item (the block reads
// 672 and 698.9 tall when that passes its rows, CAP-ROWSARCHIVE.json's list box 851.2); its List has none. Menu's 89.6 is
// fitted on these 3 reads (it holds from 88.2 to 90.9). Seen: CAP-T12PRESS-B.json (Archive, 13 presses) and
// CAP-T12PRESS-C.json (Menu, 3). The frozen content rule (ours for other tiles) scores 6 of 13 and 0 of 3 here.
import { readFileSync } from 'node:fs';

const read = (f) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${f}.json`, import.meta.url))).blocks;
const rowsOf = (r) => { const a = r.area.split(' / ').map(Number); return a[2] - a[0]; };
const leaves = (r) => r.leaves.map((l) => l.split(' | ')).filter((p) => !/sqs-editing-overlay|resizing|blockStatus/.test(p[1]));
const bottom = (r) => Math.max(...leaves(r).map((p) => { const [, y, , h] = p[4].split(',').map(Number); return y + h; }));
const trail = { Archive: (r) => (leaves(r).some((p) => p[1].includes('archive-item-link')) ? 44.8 : 0), Menu: () => 89.6 };
export const tileRows = (outer, pitch) => Math.max(1, Math.round(outer / pitch));

export default async function ({ add }) {
  for (const [f, name, want] of [['CAP-T12PRESS-B', 'Archive', 13], ['CAP-T12PRESS-C', 'Menu', 3]]) {
    const b = read(f)[name], pitch = (b.start.size[1] + 11) / rowsOf(b.start), miss = [];
    for (const [k, s] of b.steps.entries()) {
      const outer = bottom(s.after) + trail[name](s.after), got = tileRows(outer, pitch);
      if (got !== rowsOf(s.after)) miss.push(`step ${k + 1}: read ${rowsOf(s.after)}, rule ${got} (outer ${outer.toFixed(1)})`);
    }
    add(`T12 tile rows by the outer height fit ${f} (${name}, ${want} presses)`, b.steps.length === want && miss.length === 0, JSON.stringify({ steps: b.steps.length, miss }));
  }
}
