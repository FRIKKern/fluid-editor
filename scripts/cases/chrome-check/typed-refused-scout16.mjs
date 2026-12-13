// Scout 16 slice 2: the stand-in panels' number boxes and every block's Design ▸ Transforms boxes threw a wrong entry away,
// or held it to the range, without a word (and the stand-in boxes lost the focus on Enter); SoundCloud's Edit dialog
// refused a wrong address with only a 1 px red edge, no words and no aria-describedby. At 1440, by real keys (fill, then
// Enter), each in a blank section of its own:
// - Summary ▸ Design ▸ Number of Items (1 to 30): "abc" stays 3, 99999 becomes 30;
// - Image ▸ Design ▸ Opacity (0 to 100 %): 150 becomes 100%, "abc" stays 100%;
// - SoundCloud ▸ Edit: "my song" is refused (aria-invalid), and a valid address typed after it takes the words away.
// Each time the focus stays in the box, and a role=alert line right under the box's row says why, tied to the box by
// aria-describedby, in the editor's field-error red; in the dialog the rows under the field move down to make room.
// Then Product ▸ Design ▸ Corner radius (0 to 1000 px, as the editor's other corner boxes), which stored any text: at 1440
// and at 390, "abc" stays 0px, 99999 becomes 1000px and 24 becomes 24px, by real keys, with the same line, the focus kept, the
// line whole inside the window with nothing over it, and its colour the same under prefers-color-scheme: dark.
import { BASE } from '../../lib/base.mjs';
import { cdp } from '../../lib/cmux.mjs';

const READ = (host, q, row) => `(() => { const P = ${host}, box = P.querySelector('${q}'), r = box?.closest('${row}'), say = r?.nextElementSibling;
  const is = !!say?.classList.contains('bp-au-err'), sr = is ? say.getBoundingClientRect() : null, br = r?.getBoundingClientRect(), next = is ? say.nextElementSibling : r?.nextElementSibling;
  const nr = next?.getBoundingClientRect();
  return JSON.stringify({ v: box?.value ?? null, focus: document.activeElement === box, say: is ? say.textContent : null, role: is ? say.getAttribute('role') : null,
    tied: is && !!say.id && box?.getAttribute('aria-describedby') === say.id, desc: box?.getAttribute('aria-describedby') ?? null, inv: box?.getAttribute('aria-invalid') ?? null,
    under: !!sr && sr.height > 0 && sr.width > 0 && Math.abs(sr.top - br.bottom) <= 12 && sr.left >= br.left - 1, clear: !sr || !nr || nr.top >= sr.bottom - 0.5,
    color: is ? getComputedStyle(say).color : null, nextTop: next ? Math.round(nr.top - br.bottom) : null }); })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, cleanStart, browser, add }) => {
  viewport(S, 1440, 900);
  cleanStart(S, BASE);
  goto(S, `${BASE}/index.html`);
  waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
  await pause(600);
  if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  const ids = evalJs(S, `(() => { const out = {}; for (const k of ['Summary', 'Image', 'SoundCloud']) { try { const sid = fe.addSection(); fe.addBlock(sid, k, true);
    const b = fe.model.sections.find((x) => x.id === sid)?.blocks.at(-1); out[k] = b ? [sid, b.id] : null; } catch (e) { out[k] = null; } } return JSON.stringify(out); })()`);
  const edit = async (k, tab) => {
    const id = ids[k];
    if (!id) return false;
    return evalJs(S, `(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (const el of [document.getElementById('block-panel'), document.getElementById('block-dialog')]) if (!el.hidden) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(200); }
      fe.select(${JSON.stringify(id[0])}, ${JSON.stringify(id[1])}); await wait(300);
      document.getElementById('site-frame').contentDocument.querySelector('[data-block-id="${id[1]}"]')?.scrollIntoView({ block: 'center' }); await wait(200);
      document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await wait(500);
      ${tab ? `document.querySelector('#block-panel [data-btab="${tab}"]')?.click(); await wait(300);` : ''}
      return true; })()`);
  };
  const type = async (sel, text, read) => { browser(S, 'fill', sel, text); browser(S, 'press', 'Enter'); await pause(400); return evalJs(S, read); };
  const RED = 'rgb(196, 48, 43)';
  const said = (r, words) => r.focus && r.role === 'alert' && r.tied && r.under && r.color === RED && words.every((w) => r.say?.includes(w));

  await edit('Summary', 'Design');
  const SQ = 'input[data-sp-field="smItems"]', SR = READ("document.getElementById('block-panel')", SQ, '.bp-sp-range');
  const sAbc = await type(`#block-panel ${SQ}`, 'abc', SR), sOver = await type(`#block-panel ${SQ}`, '99999', SR);
  add('Summary ▸ Design ▸ Number of Items "abc" + Enter stays 3 and 99999 + Enter becomes 30: the focus stays in the box and a role=alert line under it, tied by aria-describedby, says it takes 1 to 30',
    sAbc.v === '3' && said(sAbc, ['Number of Items takes a number from 1 to 30', 'it stays 3']) && sOver.v === '30' && said(sOver, ['Number of Items is at most 30', 'set to 30']),
    JSON.stringify({ sAbc, sOver }));

  await edit('Image', 'Design');
  const IQ = 'input[type="text"][data-design="opacity"]', IR = READ("document.getElementById('block-panel')", IQ, '.bp-trow');
  const iOver = await type(`#block-panel ${IQ}`, '150', IR), iAbc = await type(`#block-panel ${IQ}`, 'abc', IR);
  add('Image ▸ Design ▸ Opacity 150 + Enter becomes 100% and "abc" + Enter stays 100%: the focus stays in the box and a role=alert line under its row, tied by aria-describedby, says why',
    iOver.v === '100%' && said(iOver, ['Opacity is at most 100%', 'set to 100%']) && iAbc.v === '100%' && said(iAbc, ['Opacity takes a number from 0% to 100%', 'it stays 100%']),
    JSON.stringify({ iOver, iAbc }));

  await edit('SoundCloud');
  const CQ = '[data-dl="scUrl"]', CR = READ("document.getElementById('block-dialog')", CQ, '.dl-row');
  const before = evalJs(S, CR);
  const cBad = await type(`#block-dialog ${CQ}`, 'my song', CR);
  const cGood = await type(`#block-dialog ${CQ}`, 'https://soundcloud.com/artist/track', CR);
  add('SoundCloud ▸ Edit "my song" + Enter: refused (aria-invalid), the focus stays, and a role=alert line under the field, tied by aria-describedby, says it takes a soundcloud.com address; a valid address takes the words away',
    cBad.inv === '' && said(cBad, ['soundcloud.com address', 'keeps']) && cBad.clear && cBad.nextTop > before.nextTop
      && cGood.inv === null && cGood.say === null && cGood.desc === null && cGood.nextTop === before.nextTop && cGood.v === 'https://soundcloud.com/artist/track',
    JSON.stringify({ before, cBad, cGood }));

  // Product ▸ Design ▸ Corner radius, at 1440 and at 390, each in a fresh editor.
  const PQ = 'input[data-sp-field="pdRadius"]', PR = READ("document.getElementById('block-panel')", PQ, '.bp-sp-corner');
  // The line brought into view in its panel: whole inside the window, and the topmost thing at its words.
  const FIT = `(() => { const box = document.querySelector('#block-panel ${PQ}'), say = box && document.getElementById(box.getAttribute('aria-describedby') || '-');
    if (!say) return JSON.stringify(null); say.scrollIntoView({ block: 'center' }); const r = say.getBoundingClientRect(), at = document.elementFromPoint(r.left + Math.min(r.width, 40) / 2, r.top + r.height / 2);
    return JSON.stringify({ box: [r.left, r.top, r.right, r.bottom].map(Math.round), view: [innerWidth, innerHeight], inside: r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, hit: !!at && (at === say || say.contains(at)) }); })()`;
  const DARK = `(() => { const box = document.querySelector('#block-panel ${PQ}'), say = box && document.getElementById(box.getAttribute('aria-describedby') || '-');
    return JSON.stringify({ dark: matchMedia('(prefers-color-scheme: dark)').matches, color: say ? getComputedStyle(say).color : null, shown: !!say && say.getClientRects().length > 0 }); })()`;
  const corner = {};
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    viewport(S, w, h);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
    await pause(600);
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    Object.assign(ids, evalJs(S, `(() => { try { const sid = fe.addSection(); fe.addBlock(sid, 'Product', true); const b = fe.model.sections.find((x) => x.id === sid)?.blocks.at(-1); return JSON.stringify({ Product: b ? [sid, b.id] : null }); } catch (e) { return JSON.stringify({ Product: null }); } })()`));
    await edit('Product', 'Design');
    if (!evalJs(S, `!!document.querySelector('#block-panel ${PQ}')`)) { await pause(400); await edit('Product', 'Design'); } // at 390 the toolbar may still be moving
    const abc = await type(`#block-panel ${PQ}`, 'abc', PR), abcFit = evalJs(S, FIT);
    const over = await type(`#block-panel ${PQ}`, '99999', PR), overFit = evalJs(S, FIT);
    const dark = JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-color-scheme', value: 'dark' }], js: DARK }));
    const ok = await type(`#block-panel ${PQ}`, '24', PR);
    const stored = evalJs(S, `(() => { const b = fe.model.sections.find((x) => x.id === ${JSON.stringify(ids.Product?.[0])})?.blocks.find((x) => x.id === ${JSON.stringify(ids.Product?.[1])}); return JSON.stringify(b?.sp?.pdRadius ?? null); })()`);
    corner[w] = { abc, abcFit, over, overFit, dark, ok, stored };
  }
  const cornerOk = (c) => !!c && c.abc.v === '0px' && said(c.abc, ['Corner radius takes a number from 0 to 1000 px', 'it stays 0px']) && c.abcFit?.inside && c.abcFit.hit
    && c.over.v === '1000px' && said(c.over, ['Corner radius is at most 1000 px', 'set to 1000px']) && c.overFit?.inside && c.overFit.hit
    && c.dark.dark && c.dark.shown && c.dark.color === RED && c.ok.v === '24px' && c.ok.focus && c.ok.say === null && c.stored === '24px';
  add('Product ▸ Design ▸ Corner radius "abc" + Enter stays 0px, 99999 becomes 1000px and 24 becomes 24px, at 1440 and 390: the focus stays in the box and a role=alert line under it, tied by aria-describedby, whole in the window and the same red under dark, says it takes 0 to 1000 px',
    cornerOk(corner[1440]) && cornerOk(corner[390]), JSON.stringify(corner));
};
