// scripts/cases/chrome/u10-family2.mjs: every pick of Audio, Embed, Tag Cloud and Markdown (5 each) and Zola (10), each
// alone (CAP-U10FAMILY2.json, runs A and B). The place ours gives, Code's TYPE_LAYOUTS entry at the pick for the 5-tile
// lists and Video's for Zola, has the read desktop row start and columns and phone row start and columns: 30 of 30.
// Row ends are not scored: the block keeps its own height, and Tag Cloud's differs a row between the runs (unsteady).
import { readFileSync } from 'node:fs';
import { TYPE_LAYOUTS, TYPE_TILES } from '../../../app/src/section-layouts-types.js';

export default ({ errors }) => {
  const reads = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-U10FAMILY2.json', import.meta.url))).reads;
  const starts = (s) => { const [r0, c0, , c1] = String(s).split('/').map(Number); return [r0, c0, c1].join('/'); };
  let seen = 0;
  for (const [T, L] of [['Audio', 'Code'], ['Embed', 'Code'], ['Tag Cloud', 'Code'], ['Markdown', 'Code'], ['Zola', 'Video']]) {
    const list = TYPE_LAYOUTS[L], count = TYPE_TILES[T]?.length;
    if (!list || list.length !== count) { errors.push(`U10 family ${T}: ${count ?? 'no'} tiles, ${L}'s list ${list ? list.length : 'missing'}`); continue; }
    for (let n = 0; n < count; n++) {
      const a = reads[`A ${T} pick ${n}`]?.stack?.[0], b = reads[`B ${T} pick ${n}`]?.stack?.[0];
      if (!a?.desktop || !b?.desktop || !a.phone || !b.phone) { errors.push(`CAP-U10FAMILY2 ${T} pick ${n}: no read in runs A and B`); continue; }
      const d = starts(a.desktop), p = starts(a.phone);
      if (d !== starts(b.desktop) || p !== starts(b.phone)) { errors.push(`CAP-U10FAMILY2 ${T} pick ${n}: runs A and B differ`); continue; }
      const [od, op] = list[n].places?.t0 || [];
      if (starts(od) !== d) errors.push(`U10 ${T} pick ${n}: desktop ${od}, read ${a.desktop}`);
      if (starts(op) !== p) errors.push(`U10 ${T} pick ${n}: phone ${op}, read ${a.phone}`);
      seen++;
    }
  }
  if (seen !== 30) errors.push(`U10 family picks: ${seen} of 30 Audio, Embed, Tag Cloud, Markdown and Zola picks checked`);
};
