// scripts/cases/chrome/section-first-block-name.mjs: scout 6 on main 9862696f, slice 5 (section-outline.js, ours). The Sections
// list, Save Section's name and the other places that name a section by its words take the first five words of its first
// block that has any, never running on into the next block: the demo's first section reads 'How Fluid Engine works', not
// 'How Fluid Engine works Each'. A stack counts as one block; a section with no words is 'Blank section'; its own name wins.
// The browser half, the demo's Sections list as drawn: chrome-check scout6-names-targets.mjs.
import { sectionName } from '../../../app/src/section-outline.js';
import { words } from '../../../app/src/section-layouts.js';
import { demoModel } from '../../../app/src/demo.js';

// sectionName reads entities through DOMParser; node has none, so a small one: tags out, the few entities the demo uses.
const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
const parser = class { parseFromString(s) { return { body: { textContent: String(s).replace(/<[^>]*>/g, ' ').replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (e) => ENT[e]) } }; } };

export default ({ errors }) => {
  const had = globalThis.DOMParser;
  globalThis.DOMParser ??= parser;
  try {
    const text = (id, html) => ({ id, type: 'text', html });
    const is = (what, got, want) => { if (got !== want) errors.push(`section name: ${what}: ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
    const demo = demoModel().sections.map((s) => sectionName(s, words));
    is('the demo\'s first section', demo[0], 'How Fluid Engine works');
    is('the demo\'s Text pushes rows down', demo[3], 'Text pushes rows down');
    is('the demo\'s Move and resize', demo[5], 'Move and resize');
    is('the demo\'s A separate phone layout', demo[6], 'A separate phone layout');
    is('a heading over a paragraph', sectionName({ blocks: [text('a', '<h2>Our team</h2>'), text('b', '<p>Each of us</p>')] }, words), 'Our team');
    is('a long first block keeps five words', sectionName({ blocks: [text('a', '<p>One two three four five six</p>'), text('b', '<p>Seven</p>')] }, words), 'One two three four five');
    is('a first block with no words is passed', sectionName({ blocks: [{ id: 's', type: 'shape' }, text('b', '<p>After the shape</p>')] }, words), 'After the shape');
    is('a stack is one block', sectionName({ blocks: [{ id: 'k', type: 'stack', children: [text('c', '<p>In the stack</p>'), text('d', '<p>Below</p>')] }, text('b', '<p>Next</p>')] }, words), 'In the stack Below');
    is('no words', sectionName({ blocks: [{ id: 's', type: 'shape' }] }, words), 'Blank section');
    is('its own name wins', sectionName({ name: 'Pricing', blocks: [text('a', '<p>Plans</p>')] }, words), 'Pricing');
    is('first: the whole first block', sectionName({ blocks: [text('a', '<p>One two three four five six</p>'), text('b', '<p>Seven</p>')] }, words, { first: true }), 'One two three four five six');
    is('an entity reads as text', sectionName({ blocks: [text('a', '<p>Salt &amp; pepper</p>'), text('b', '<p>Next</p>')] }, words), 'Salt & pepper');
  } finally { if (had === undefined) delete globalThis.DOMParser; }
};
