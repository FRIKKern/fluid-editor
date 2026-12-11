// scripts/cases/chrome/scout8-br-words.mjs: a line break is a space in a block's words (section-layouts.js words), so Other
// Pages, Save Section and Layers don't glue an email to the phone number on the next line (scout 8, slice 11); and Check
// Page lists an Image with no picture, as the About, Team and Images templates add it, by its block and section, with Add
// an Image as its field (page-check.js; slice 12). An Image with a picture gets no such row.
import { words } from '../../../app/src/section-layouts.js';
import { firstWords } from '../../../app/src/page-sections.js';
import { pageIssues } from '../../../app/src/page-check.js';

export default ({ errors }) => {
  const contact = { type: 'text', html: '<h2>Let’s connect.</h2><p class="" style="white-space:pre-wrap;">email@example.com<br>(555) 555-5555</p><p>123 Demo Street<BR/>New York</p>' };
  const w = words(contact);
  if (w !== 'Let’s connect. email@example.com (555) 555-5555 123 Demo Street New York') errors.push(`words with <br>: ${JSON.stringify(w)}`);
  const f = firstWords({ blocks: [contact] });
  if (f !== 'Let’s connect. email@example.com (555) 555-5555') errors.push(`Other Pages name with <br>: ${JSON.stringify(f)}`);
  if (words({ type: 'text', html: '<p>half<b>bold</b></p>' }) !== 'halfbold') errors.push('an inline tag now splits a word');

  const lay = { desktop: { area: [1, 1, 3, 3] }, mobile: { area: [1, 1, 3, 3] } };
  const model = { sections: [{ id: 's', name: 'About us', rows: { desktop: 8, mobile: 8 }, blocks: [
    { id: 'empty', type: 'image', alt: '', empty: true, mode: 'fit', layout: lay },
    { id: 'pic', type: 'image', src: 'data:image/png;base64,AAAA', alt: 'A box', layout: { desktop: { area: [3, 1, 5, 3] }, mobile: { area: [3, 1, 5, 3] } } }] }] };
  const rows = pageIssues(model, words, { pages: [], sizeOf: () => 10, phoneWidth: 375 }).filter((r) => r.what === 'Image with no picture');
  const want = [{ bid: 'empty', where: 'About us', block: 'Image', tab: 'Content', field: '[data-image-act="replace"]' }];
  if (JSON.stringify(rows.map(({ bid, where, block, tab, field }) => ({ bid, where, block, tab, field }))) !== JSON.stringify(want)) errors.push(`Check Page, Image with no picture: ${JSON.stringify(rows)}`);
};
