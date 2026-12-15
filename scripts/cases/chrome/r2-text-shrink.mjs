// R2: exercise the placement rule directly. The real key replay in textpush-check
// also measures the fall, section rows and resulting phone order.
import { readFileSync } from 'node:fs';
import { holdsTextOpen, liftWithText } from '../../../app/src/text-shrink.js';

const reads = (file) => JSON.parse(readFileSync(new URL(`../../../parity/findings/CAP-${file}.json`, import.meta.url))).reads;
const area = (str) => str.split('/').map(Number);

export default ({ errors }) => {
  const compare = (name, got, want) => {
    if (got.join() !== want.join()) errors.push(`R2 ${name}: got ${got}, expected ${want}`);
  };
  for (const [file, cases] of [
    ['TEXTPUSH4', ['s8']],
    ['TEXTPUSH6', ['v1', 'v2', 'v3', 'v5', 'v6']],
    ['TEXTPUSH7', ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w14']],
  ]) {
    const r = reads(file);
    for (const id of cases) {
      // z identifies the same block even when the phone order changes (w5).
      const blocks = (when) => r[`${id} ${when}`].stack.sort((a, b) => a.z[0] - b.z[0]).map((b) => b.desktop);
      const [text, ...others] = blocks('before').map(area);
      const [after, ...want] = blocks('emptied');
      liftWithText(text, text[2] - area(after)[2], others);
      compare(id, others.map((q) => q.join('/')), want);
    }
  }

  // A Line spanning both stacks must stay flush below the side Image.
  {
    const text = area('1/2/8/10'), after = area('1/2/2/10');
    const image = area('3/12/9/16'), line = area('9/8/10/16');
    liftWithText(text, text[2] - after[2], [line, image]);
    compare('side Image', image, area('2/12/8/16'));
    compare('spanning Line', line, area('8/8/9/16'));
    if (line[0] !== image[2]) errors.push('R2 spanning Line must touch the Image without overlap or gap');
  }

  // A partial shrink leaves the Image in place, above the moving Line.
  {
    const image = area('3/12/5/16'), line = area('6/8/7/16');
    liftWithText(area('1/2/8/10'), 3, [line, image]);
    compare('stationary Image', image, area('3/12/5/16'));
    compare('Line below stationary Image', line, area('5/8/6/16'));
  }

  // At the drop the Text already has the new width. Track the neighbours
  // by their unchanged phone areas through the subsequent fall.
  for (const file of ['R2SHAREDSHRINK', 'R2OLDROWS']) {
    const r = reads(file);
    for (const run of ['R1', 'R2']) {
      for (const id of file === 'R2OLDROWS' ? [''] : ['s1 ', 's2 ', 's3 ', 's4 ', 's5 ', 's6 ']) {
        const key = `${run} ${id}`, before = area(r[key + 'start'].areas[0][0]);
        const drop = r[key + 'dropped'].areas, want = new Map(r[key + 'let go'].areas.map(([d, p]) => [p, d]));
        const [text, ...others] = drop.map(([d]) => area(d));
        const fall = 2; // same words, same widening in every setup
        if (!holdsTextOpen(before, text, fall, others)) {
          liftWithText(before, fall, others);
          text[2] -= fall;
        }
        compare(file + ' ' + key, [text, ...others].map((q) => q.join('/')), drop.map(([, p]) => want.get(p)));
      }
    }
  }
};
