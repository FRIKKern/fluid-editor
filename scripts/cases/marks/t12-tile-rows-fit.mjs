// T12: an Archive's and a Menu's rows after a press, fitted on the 16 seen press steps (CAP-T12PRESS-B.json Archive, 13;
// CAP-T12PRESS-C.json Menu, 3). The candidate in parity/findings/CAP-T12TILEROWS-PREDICTED.json: rows = the tile's outer
// height (its read size, padding in) over the pitch, to the nearest row. Its rivals: ceil of the same, and ours, the frozen
// rows rule on the lowest leaf box. Then each prediction in the finding must be what its rule gives. Arithmetic on the reads
// only: no page is opened. Predictions only: nothing under app/ uses this yet.
import { readFileSync } from 'node:fs';

const P = 41.094;
const read = (name) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${name}`, import.meta.url), 'utf8'));
const rowsOf = (area) => { const [r0, , r1] = area.split('/').map(Number); return r1 - r0; };
// The lowest leaf box, not the editing overlay, the resize corner or the placeholder's status box.
const leafBottom = (leaves) => Math.max(0, ...leaves.map((l) => l.split(' | ')).filter((p) => !/overlay|resizing|blockStatus/.test(p[1])).map((p) => { const b = p[4].split(',').map(Number); return b[1] + b[3]; }));
export const candidate = (outer) => Math.round(outer / P);
export const ceilRows = (outer) => Math.ceil(outer / P);
// Ours: CAP-T12NEWSLETTER.json rowRule on the content height.
export const frozen = (prev, content) => { const x = (content + 11) / P, up = Math.ceil(x - 0.02); return up >= prev ? up : Math.floor(x + 0.02); };

export default ({ add }) => {
  const steps = [
    ...read('CAP-T12PRESS-B.json').blocks.Archive.steps.map((s) => ['Archive', s]),
    ...read('CAP-T12PRESS-C.json').blocks.Menu.steps.map((s) => ['Menu', s]),
  ];
  const score = { ceil: 0, ceilStay: 0, Archive: 0, Menu: 0 };
  let seen = 0;
  for (const [block, { step, before, after }] of steps) {
    const rows = rowsOf(after.area), prev = rowsOf(before.area), outer = after.size[1], got = candidate(outer);
    seen++;
    add(`T12 tile rows fit: ${block} ${JSON.stringify(step).slice(0, 60)} reads ${rows} rows, outer ${outer.toFixed(1)} gives ${got}`, got === rows, `${prev} to ${rows}`);
    if (ceilRows(outer) === rows) score.ceil++;
    if ((Math.abs(outer - before.size[1]) < 0.5 ? prev : ceilRows(outer)) === rows) score.ceilStay++;
    if (frozen(prev, leafBottom(after.leaves)) === rows) score[block]++;
  }
  add(`T12 tile rows fit: 16 press steps seen (${seen})`, seen === 16);
  // The rivals score as the finding says: ceil 8 of 16 (13 when it keeps the rows of a press that leaves the height), ours 6 of 13 and 0 of 3.
  add(`T12 tile rows fit: rivals score ceil ${score.ceil}, ceil kept ${score.ceilStay} of 16, ours ${score.Archive} of 13 and ${score.Menu} of 3 (8, 13, 6, 0)`, score.ceil === 8 && score.ceilStay === 13 && score.Archive === 6 && score.Menu === 0);

  // Each prediction: outer is a number or a [low, high] range; a rule's rows over a range are one number, or [at low, at high].
  const pred = read('CAP-T12TILEROWS-PREDICTED.json').predicted;
  const over = (f, o) => (!Array.isArray(o) ? f(o) : f(o[0]) === f(o[1]) ? f(o[0]) : [f(o[0]), f(o[1])]);
  for (const [name, p] of Object.entries(pred)) {
    add(`T12 tile rows fit: ${name} predicted ${JSON.stringify(p.candidate)} is the candidate's`, JSON.stringify(over(candidate, p.outer)) === JSON.stringify(p.candidate));
    add(`T12 tile rows fit: ${name} ceil ${JSON.stringify(p.ceil)} is ceil's`, JSON.stringify(over(ceilRows, p.outer)) === JSON.stringify(p.ceil));
  }
  // Ours runs its own rows from the fresh block's (Archive 21, Menu 28) through each press. The Month List read in arch2 is not
  // predicted; ours grows from it to 16 for any List of 16 rows or fewer, so 1 stands in for it.
  const chains = [
    [21, [654.1, 'arch1 year undated', 'arch1 list', 'arch1 index again']],
    [21, [627.2, null, 'arch2 index again', 'arch2 dated again']],
    [28, ['menu4 multi', 'menu4 centered']],
    [28, ['menu3 multi', 'menu3 centered', 'menu3 multi again']],
  ];
  for (const [start, walk] of chains) {
    let rows = start;
    for (const w of walk) {
      if (w === null) { rows = 1; continue; }
      if (typeof w === 'number') { rows = frozen(rows, w); continue; }
      rows = frozen(rows, pred[w].leafBottom);
      add(`T12 tile rows fit: ${w} ours ${pred[w].ours} is the frozen rule's (${rows})`, rows === pred[w].ours);
    }
  }
};
