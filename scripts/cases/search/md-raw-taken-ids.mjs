// scripts/cases/search/md-raw-taken-ids.mjs: raw HTML in Markdown cannot take an id a section on the page already uses
// as its anchor (markdown.js takenIds; ours). A section with anchor 'menu' is id="menu"; a <div id="menu"> in a Markdown
// block or a Code block in Markdown mode would make a second one, and a #menu link or Page Link would land on it.
import { markdownHtml } from '../../../app/src/markdown.js';
import { renderPage } from '../../../app/src/render.js';
import { demoModel } from '../../../app/src/demo.js';

const ids = (html, id) => html.match(new RegExp(`\\sid="${id}"`, 'g'))?.length || 0;

export default ({ query }) => {
  const raw = '<div id="menu">x</div>';
  query(ids(markdownHtml(raw, { takenIds: new Set(['menu']) }), 'menu') === 0, 'markdownHtml with takenIds {menu} drops a raw id="menu"');
  query(/>x<\/div>/.test(markdownHtml(raw, { takenIds: new Set(['menu']) })), 'a dropped id keeps the element and its words');
  query(ids(markdownHtml(raw), 'menu') === 1, 'markdownHtml without takenIds keeps a raw id="menu"');
  query(ids(markdownHtml('Inline <span id="menu">x</span>.', { takenIds: new Set(['menu']) }), 'menu') === 0, 'an inline raw id="menu" goes too');
  query(ids(markdownHtml(raw, { takenIds: new Set(['other']) }), 'menu') === 1, 'an id no section takes stays');

  // The published page: one section anchored 'menu', a Markdown block and a Markdown-mode Code block each with that raw id.
  const model = demoModel(), s = model.sections[0], layout = s.blocks[0].layout;
  s.anchor = 'menu';
  s.blocks.push({ id: 'md-taken', layout, type: 'markdown', text: raw }, { id: 'code-taken', layout, type: 'code', codeMode: 'markdown', html: raw });
  const html = renderPage(model);
  query(html.includes('id="block-md-taken"') && html.includes('id="block-code-taken"'), 'the page renders both blocks');
  query(ids(html, 'menu') === 1, `the page has exactly one id="menu" (the section's), got ${ids(html, 'menu')}`);
  query(new RegExp(`<section [^>]*\\sid="menu"`).test(html), 'that id="menu" is the section\'s');
};
