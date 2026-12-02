// scripts/cases/chrome/grid-aria.mjs: the canvas's ARIA grid (A1, grid-aria.js): a gridcell's name is its type and first
// words, an Image its alt text or 'Image'; a section grid's name is its own or 'Section n'.
import { cellLabel, gridName } from '../../../app/src/grid-aria.js';
import { words } from '../../../app/src/section-layouts.js';

export default ({ errors }) => {
  const want = [
    ['a Text', { type: 'text', html: '<h2 style="white-space:pre-wrap;">Rows scale with the width</h2>' }, 'Text, Rows scale with the width'],
    ['a long Text, five words', { type: 'text', html: '<p>One two three four five six seven</p>' }, 'Text, One two three four five'],
    ['a Text with an entity', { type: 'text', html: '<p>Salt &amp; pepper</p>' }, 'Text, Salt & pepper'],
    ['an empty Text', { type: 'text', html: '<p></p>' }, 'Text'],
    ['an Image with alt text', { type: 'image', alt: 'A grey cat', src: 'x.jpg' }, 'A grey cat'],
    ['an Image without', { type: 'image', src: 'x.jpg' }, 'Image'],
    ['a Shape', { type: 'shape', label: 'Square' }, 'Shape'],
    ['a Button, its label', { type: 'button', label: 'Learn more' }, 'Button, Learn more'],
    ['a Stack', { type: 'stack', children: [] }, 'Stack'],
    ['no block', undefined, 'Block'],
  ];
  for (const [what, b, w] of want) { const got = cellLabel(b, words); if (got !== w) errors.push(`grid-aria: cellLabel of ${what}: want ${JSON.stringify(w)}, got ${JSON.stringify(got)}`); }
  if (gridName({ name: 'Hero' }, 1) !== 'Hero') errors.push(`grid-aria: a named section's grid: want Hero, got ${gridName({ name: 'Hero' }, 1)}`);
  if (gridName({ blocks: [] }, 3) !== 'Section 3') errors.push(`grid-aria: the third section's grid: want Section 3, got ${gridName({ blocks: [] }, 3)}`);
};
