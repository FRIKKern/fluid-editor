// scripts/cases/chrome/scout11-focus.mjs: scout 11's slices 2 and 4 in plain Node (ours). The keys themselves are read in
// a browser: chrome-check's scout11-focus rows.
// - Slice 2: Escape from any field in Edit Section (a number box, a switch, a text box, a list), not only a slider or a
//   button, gives the focus back to the section's Edit Section; to Save once the section's top is scrolled away; a tab
//   still goes to Save; and a field outside the panel is left alone (section-escape.js).
// - Slice 4: removing a made page that isn't open says "Removed <title>." (page-list.js).
import { sectionEscapeFocus, SCROLLED_PAST } from '../../../app/src/section-escape.js';
import { removedHereWords, removedWords } from '../../../app/src/page-list.js';

// A stand-in element: its tag, its attributes, and matches() for the plain selectors section-escape.js asks about.
const el = (tag, attrs = {}, inPanel = true) => ({
  inPanel, tag,
  matches(sel) {
    return sel.split(',').map((x) => x.trim()).some((one) => {
      const m = /^([a-z]*)(?:\[([\w-]+)(?:="([^"]*)")?\])?$/.exec(one);
      if (!m) return false;
      const [, t, a, v] = m;
      return (!t || t === tag) && (!a || (a in attrs && (v === undefined || attrs[a] === v)));
    });
  },
});
const panel = { hidden: false, contains: (x) => !!x?.inPanel };
const chrome = { querySelector: (s) => s };
// Where the focus goes: Save is found through document (a stand-in here, put back after), Edit Section in the chrome.
const goes = (active, top = 0) => {
  const f = sectionEscapeFocus(active, panel, top);
  if (!f) return 'none';
  const had = Object.getOwnPropertyDescriptor(globalThis, 'document');
  globalThis.document = { getElementById: (id) => `#${id}` };
  try { const to = f(chrome); return to === '[data-sc="edit"]' ? 'edit' : to === '#save' ? 'save' : String(to); } finally { if (had) Object.defineProperty(globalThis, 'document', had); else delete globalThis.document; }
};

export default ({ errors }) => {
  const fields = [
    ['Row Count, a number box', el('input', { type: 'number', 'data-act': 'rows' })],
    ['Fill Screen, a switch', el('input', { type: 'checkbox', 'data-act': 'fill' })],
    ['Anchor Link, a text box', el('input', { type: 'text', 'data-act': 'anchor' })],
    ['a list', el('select')],
    ['a slider', el('input', { type: 'range' })],
    ['a button', el('button')],
  ];
  for (const [what, a] of fields) {
    if (goes(a) !== 'edit') errors.push(`scout 11 slice 2: Escape from ${what} in Edit Section goes to ${goes(a)}, want Edit Section`);
    if (goes(a, SCROLLED_PAST - 1) !== 'save') errors.push(`scout 11 slice 2: Escape from ${what}, the section's top scrolled away, goes to ${goes(a, SCROLLED_PAST - 1)}, want Save`);
  }
  if (goes(el('button', { 'data-sact': 'tab' })) !== 'save') errors.push('scout 11 slice 2: Escape from a tab in Edit Section should still go to Save');
  if (goes(el('input', { type: 'text' }, false)) !== 'none') errors.push('scout 11 slice 2: Escape from a field outside Edit Section should leave the focus alone');
  if (sectionEscapeFocus(el('input', { type: 'text' }), { ...panel, hidden: true }, 0) !== null) errors.push('scout 11 slice 2: with Edit Section shut, Escape should leave the focus alone');
  if (removedHereWords('Spring menu') !== 'Removed Spring menu.') errors.push(`scout 11 slice 4: removing a page that isn't open says ${JSON.stringify(removedHereWords('Spring menu'))}`);
  if (removedWords('Old draft') !== 'Removed Old draft. The demo page is open.') errors.push(`scout 11 slice 4: removing the open page now says ${JSON.stringify(removedWords('Old draft'))}`);
};
