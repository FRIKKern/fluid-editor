import { bindFooterEdit, drawFooter, isFooterSection } from '../../../app/src/footer-edit.js';
import { bindFooterSections, footerBarHtml, footerSectionAct } from '../../../app/src/footer-sections.js';

// Keep running the other cases when a malformed saved value throws.
const result = (fn) => { try { return fn(); } catch (err) { return err; } };

export default ({ query }) => {
  const events = new Map();
  const oldButton = { closest() { return this; } }, newButton = { closest() { return this; } };
  const frame = {}, outerButton = {}, outer = { activeElement: frame };
  let markup = '';
  const doc = {
    activeElement: oldButton,
    hasFocus: () => outer.activeElement === frame,
    addEventListener: (type, fn) => events.set(type, fn),
    querySelectorAll: () => [{ remove() { doc.activeElement = null; } }],
    getElementById: () => ({ insertAdjacentHTML: (_at, html) => { markup = html; } }),
    querySelector: () => newButton,
    body: { classList: { toggle() {} } },
  };
  newButton.focus = () => { doc.activeElement = newButton; outer.activeElement = frame; };
  const model = { footer: [{ id: 'fine', blocks: [] }] };
  const redraw = () => drawFooter(doc, '<footer id="footer-sections"></footer>', model);
  bindFooterEdit(doc, redraw);
  events.get('click')({ target: oldButton, preventDefault() {} });
  query(markup.includes('aria-pressed="true"') && doc.activeElement === newButton,
    'Edit Footer keeps keyboard focus on the replacement toggle when the canvas redraws');
  events.get('click')({ target: newButton, preventDefault() {} });
  outer.activeElement = outerButton; // The frame still remembers its toggle as activeElement.
  redraw();
  query(outer.activeElement === outerButton && !doc.hasFocus(),
    'Redrawing the footer preserves outer editor focus when the iframe remembers its footer toggle');

  const id = 'footer" data-extra="&<';
  query(result(() => isFooterSection({ footer: [null, { id }] }, id)) === true
    && result(() => footerBarHtml({ footer: {} }, true))?.includes?.('Add Section'),
    'Footer editing tolerates missing section entries and malformed footer lists');

  const markedModel = { footer: [{ id }] };
  const bar = { outerHTML: '' };
  bindFooterSections({ addEventListener: doc.addEventListener, querySelector: () => bar }, {
    on: () => true, model: () => markedModel,
  });
  events.get('focusin')({ target: { closest: () => ({ dataset: { sectionId: id } }) } });
  query(bar.outerHTML.includes('data-footer-sec-of="footer&quot; data-extra=&quot;&amp;&lt;"'),
    'The marked footer section ID is escaped inside its attribute');

  const old = { pageLinks: true };
  const off = result(() => footerSectionAct(old, 'page-links', {}));
  query(off === 'Turned Page Links off' && old.pageLinks === false && old.footer === undefined,
    'Page Links can be toggled independently of the footer section list');

  const removed = result(() => footerSectionAct(markedModel, 'remove', { ask() { throw new Error('Empty footer asked for confirmation'); } }));
  query(removed === 'Removed a footer section' && markedModel.footer.length === 0,
    'Removing the last blank footer section also works when the saved section omits blocks');
};
