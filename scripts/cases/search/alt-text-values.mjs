import { altHintHtml, bindAltHint, needsAlt } from '../../../app/src/alt-hint.js';
import { altListHtml, altRows } from '../../../app/src/alt-list.js';

export default ({ query }) => {
  const img = (alt, extra = {}) => ({ type: 'image', src: 'image.png', alt, ...extra });
  for (const [alt, extra, missing, decorative] of [
    ['', {}, true, false], ['', { decorative: true }, false, true],
    [' ', {}, false, true], ['   ', {}, true, false], ['\t\n\u00a0', {}, true, false],
    [undefined, {}, true, false], [null, {}, true, false], [42, {}, true, false],
    [{ text: 'Door' }, {}, true, false], [' A blue door ', {}, false, false],
  ]) {
    const b = img(alt, extra), hint = altHintHtml(b);
    const [row] = altRows({ sections: [{ id: 's', name: 'Front', blocks: [b] }] }, () => '');
    const label = `alt ${JSON.stringify(alt)}, decorative flag ${!!extra.decorative}`;
    query(needsAlt(b) === missing && row?.missing === missing && hint.includes('data-alt-hint>') === missing, `${label} has consistent missing status`);
    query(row?.decorative === decorative && hint.includes('data-alt-decor-note') === decorative, `${label} has consistent decoration status`);
    if (typeof alt !== 'string') query(row?.alt === '', `${label} leaves the text box empty`);
  }

  const text = 'R&D <east> "shop" &nbsp;';
  const [row] = altRows({ sections: [{ name: 'Front', blocks: [img(text)] }] }, () => '');
  query(row.alt === text && altListHtml([row]).includes('value="R&amp;D &lt;east&gt; &quot;shop&quot; &amp;nbsp;"'), 'HTML attributes round-trip text and literal entity spellings exactly once');
  query(needsAlt(img('&nbsp;')) === false, 'an entity spelling in a plain text model is literal text');

  const hint = { hidden: true }, decor = { hidden: false }, listeners = {};
  const panel = {
    addEventListener(type, fn) { listeners[type] = fn; },
    querySelector(selector) { return selector === '[data-alt-hint]' ? hint : decor; },
  };
  bindAltHint(panel, () => {});
  listeners.input({ target: { matches: () => true, value: '   ' } });
  query(!hint.hidden && decor.hidden, 'live input still warns for whitespace-only text');
  listeners.input({ target: { matches: () => true, value: ' ' } });
  query(hint.hidden && !decor.hidden, 'live input recognizes the single-space decoration marker');
};
