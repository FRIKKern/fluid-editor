// scripts/cases/chrome/u10-typephone2.mjs: the phone rows after each pick of Accordion (5) and Map (10), each alone
// (CAP-U10TYPEPHONE2.json, runs A and B alike). TYPE_LAYOUTS' phoneRows equals the read rows and its phone place the
// read phone area, for all 15 picks in both runs.
import { readFileSync } from 'node:fs';
import { TYPE_LAYOUTS } from '../../../app/src/section-layouts-types.js';

export default ({ errors }) => {
  const reads = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-U10TYPEPHONE2.json', import.meta.url))).reads;
  let seen = 0;
  for (const [T, count] of [['Accordion', 5], ['Map', 10]]) {
    const list = TYPE_LAYOUTS[T];
    if (!list || list.length !== count) { errors.push(`TYPE_LAYOUTS ${T}: ${list ? list.length : 'no'} picks, ${count} read`); continue; }
    for (let n = 0; n < count; n++) {
      const a = reads[`A ${T} L${n} phone`], b = reads[`B ${T} L${n} phone`];
      if (!a?.look || !b?.look || !a.areas?.[0] || !b.areas?.[0]) { errors.push(`CAP-U10TYPEPHONE2 ${T} L${n}: no phone read in runs A and B`); continue; }
      if (a.look.rows !== b.look.rows || a.areas[0][1] !== b.areas[0][1]) { errors.push(`CAP-U10TYPEPHONE2 ${T} L${n}: runs A and B differ`); continue; }
      const l = list[n], phone = l.places?.t0?.[1];
      if (l.phoneRows !== a.look.rows) errors.push(`TYPE_LAYOUTS ${T} ${n}: phoneRows ${l.phoneRows}, read ${a.look.rows}`);
      if (phone !== a.areas[0][1]) errors.push(`TYPE_LAYOUTS ${T} ${n}: phone place ${phone}, read ${a.areas[0][1]}`);
      seen++;
    }
  }
  if (seen !== 15) errors.push(`U10 phone rows: ${seen} of 15 Accordion and Map picks checked`);
};
