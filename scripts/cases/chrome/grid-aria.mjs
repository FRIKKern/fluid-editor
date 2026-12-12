// scripts/cases/chrome/grid-aria.mjs: the canvas's ARIA grid (A1, grid-aria.js): a gridcell's name is its type and first
// words, an Image its alt text or 'Image', a stand-in its kind ('Quote'); a section grid's name is its own or 'Section n'.
import { cellLabel, gridName } from '../../../app/src/grid-aria.js';
import { words } from '../../../app/src/section-layouts.js';
import { kindName, STANDINS } from '../../../app/src/block-kind.js';

export default ({ errors }) => {
  const want = [
    ['a Text', { type: 'text', html: '<h2 style="white-space:pre-wrap;">Rows scale with the width</h2>' }, 'Text, Rows scale with the width'],
    ['a long Text, five words', { type: 'text', html: '<p>One two three four five six seven</p>' }, 'Text, One two three four five'],
    ['a Text with an entity', { type: 'text', html: '<p>Salt &amp; pepper</p>' }, 'Text, Salt & pepper'],
    ['an empty Text', { type: 'text', html: '<p></p>' }, 'Text'],
    ['an Image with alt text', { type: 'image', alt: 'A grey cat', src: 'x.jpg' }, 'A grey cat'],
    ['an Image without', { type: 'image', src: 'x.jpg' }, 'Image'],
    ['a Shape', { type: 'shape', label: 'Square' }, 'Shape'],
    // Scout 11's slice 5: a stand-in is named by its Add Block kind, as its pill and its Layers row say (block-kind.js).
    ['a stand-in Quote', { type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Quote', standin: 'quote' }, 'Quote'],
    ['a stand-in Chart', { type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Chart', standin: 'chart' }, 'Chart'],
    ['a stand-in Menu', { type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Menu' }, 'Menu'],
    ['a stand-in Newsletter', { type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Newsletter', standin: 'newsletter' }, 'Newsletter'],
    ['a stand-in Summary', { type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Summary' }, 'Summary'],
    ['a stand-in Pricing Plan', { type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Pricing Plan' }, 'Pricing Plan'],
    ['a Shape labelled Text', { type: 'shape', label: 'Text' }, 'Shape'],
    ['a Button, its label', { type: 'button', label: 'Learn more' }, 'Button, Learn more'],
    ['a Stack', { type: 'stack', children: [] }, 'Stack'],
    ['no block', undefined, 'Block'],
  ];
  for (const [what, b, w] of want) { const got = cellLabel(b, words); if (got !== w) errors.push(`grid-aria: cellLabel of ${what}: want ${JSON.stringify(w)}, got ${JSON.stringify(got)}`); }
  // One source: every stand-in Add Block makes is named by its kind, the same name its pill shows (block-kind.js).
  for (const name of Object.keys(STANDINS)) { const b = { type: 'shape', label: name }; if (kindName(b) !== name || cellLabel(b, words) !== name) errors.push(`grid-aria: the stand-in ${name} is named ${JSON.stringify(kindName(b))}, its cell ${JSON.stringify(cellLabel(b, words))}`); }
  if (Object.keys(STANDINS).length !== 23) errors.push(`grid-aria: Add Block's stand-ins are ${Object.keys(STANDINS).length}, want 23`);
  if (gridName({ name: 'Hero' }, 1) !== 'Hero') errors.push(`grid-aria: a named section's grid: want Hero, got ${gridName({ name: 'Hero' }, 1)}`);
  if (gridName({ blocks: [] }, 3) !== 'Section 3') errors.push(`grid-aria: the third section's grid: want Section 3, got ${gridName({ blocks: [] }, 3)}`);
};
