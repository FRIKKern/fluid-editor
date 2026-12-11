// Scout 7 on main 8488a534 (slices 5, 7, 8 and 9; ours, not read on the oracle), as drawn at 390 by 844 and 1440 by 900:
// - Layers, opened from the section's Layers button: at 390 its foot is 16 px or more inside the window and the section's
//   card is not drawn under it (was 62 px past the window's foot, over the Edit Section card); at 1440 it is 240 by 500
//   under the button, as before;
// - Layers' Previous and Next section buttons are 24 by 24 (WCAG 2.5.8; were 20 by 20), at both widths, and the title
//   'Layers · Section 1 of 8' beside them is not cut;
// - Site Styles at 390: Miscellaneous, Links and Custom CSS are 44 px tall (were 16), and the cards end where the sheet's
//   rows end (were 72 px short of it);
// - the published page at 390: every heading's '#' (Copy link) lies inside the window (was cut off at the right edge;
//   one that would be hangs left of its heading), still absolutely placed, so each heading is as tall as with no '#'
//   (J13 and Y5 hold the page to that); at 1440 none moves.
// The stylesheet half: scripts/cases/chrome/scout7-fit.mjs.
import { BASE } from '../../lib/base.mjs';

const LAYERS = `(() => {
  const box = (e) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v)); };
  const p = document.getElementById('layers-panel'), card = document.querySelector('#section-chrome .sc-card'), btn = document.querySelector('#section-chrome [data-sc="layers"]');
  const cardShown = !!card && getComputedStyle(card).visibility !== 'hidden' && !!card.getClientRects().length;
  const walk = [...p.querySelectorAll('.lp-walk-btn')].map((b) => { const q = b.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; });
  const hitWalk = [...p.querySelectorAll('.lp-walk-btn')].every((b) => { const q = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)); });
  const title = p.querySelector('.lp-title');
  return JSON.stringify({ open: !p.hidden, panel: box(p), title: title?.textContent, titleCut: !title || title.scrollWidth > title.clientWidth, card: box(card), cardShown, button: box(btn), view: [innerWidth, innerHeight], walk, hitWalk,
    scrolls: p.scrollHeight > p.clientHeight, rows: p.querySelectorAll('li[data-layer]').length });
})()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const read = (js) => evalJs(S, js);
  const fresh = async (w, h) => {
    viewport(S, w, h);
    cleanStart(S, BASE);
    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
    await pause(600);
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    await pause(200);
  };

  for (const [w, h] of [[390, 844], [1440, 900]]) {
    await fresh(w, h);
    // The first section's controls by keys (chrome-keys.js), as panels-scout5.mjs does, then a real press on Layers.
    read(`(() => { const f = document.querySelector('#site-frame'); f.focus(); f.contentDocument.querySelector('.fe-block').focus(); return 1; })()`);
    browser(S, 'press', 'Alt+Shift+e');
    waitFor(S, `(() => !!document.querySelector('#section-chrome [data-sc="layers"]')?.offsetWidth)()`, 10);
    await pause(300);
    browser(S, 'click', '#section-chrome [data-sc="layers"]');
    waitFor(S, `(() => !document.getElementById('layers-panel').hidden)()`, 10);
    await pause(300);
    const L = read(LAYERS), d = JSON.stringify(L);
    if (w < 768) {
      add('scout7 Layers 390: inside the window, its foot 16 px or more above the window\'s, under the Layers button, rows scrolling inside',
        L.open && !!L.panel && !!L.button && L.panel[0] >= 0 && L.panel[2] <= L.view[0] && L.panel[3] <= L.view[1] - 15 && L.panel[1] > L.button[3]
        && L.panel[3] - L.panel[1] <= 500 && L.rows > 0, d);
      add('scout7 Layers 390: the section\'s card is not drawn while Layers is open, so nothing lies under the panel', L.open && !L.cardShown, d);
    } else {
      add('scout7 Layers 1440: 240 by 500 under the Layers button, as before',
        L.open && !!L.panel && L.panel[2] - L.panel[0] === 240 && L.panel[3] - L.panel[1] === 500 && L.panel[1] > L.button[3], d);
    }
    add(`scout7 Layers ${w}: Previous and Next section are 24 by 24 and each takes a press at its middle (WCAG 2.5.8), the title beside them not cut`,
      L.walk.length === 2 && L.walk.every(([bw, bh]) => bw === 24 && bh === 24) && L.hitWalk && !L.titleCut, d);
  }

  // Site Styles at 390: the sheet's rows and cards.
  await fresh(390, 844);
  browser(S, 'click', '#site-styles-toggle'); await pause(700);
  const ss = read(`(() => {
    const ss = document.getElementById('site-styles'), cs = getComputedStyle(ss), q = ss.getBoundingClientRect();
    const right = Math.round(q.right - parseFloat(cs.paddingRight) - (ss.offsetWidth - ss.clientWidth));
    const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
    return JSON.stringify({ open: !ss.hidden, right,
      misc: [...ss.querySelectorAll(':scope > .ss-misc')].map((e) => ({ name: e.textContent.trim(), box: r(e) })),
      cards: [...ss.querySelectorAll(':scope > .ss-card, :scope > .ss-row')].map((e) => ({ cls: e.className, box: r(e) })) });
  })()`);
  add('scout7 site styles 390: Miscellaneous, Links and Custom CSS are 44 px tall rows across the sheet (WCAG 2.5.8)',
    ss.open && ss.misc.map((m) => m.name).join() === 'Miscellaneous,Links,Custom CSS' && ss.misc.every((m) => m.box[3] - m.box[1] >= 44 && Math.abs(m.box[2] - ss.right) <= 1),
    JSON.stringify(ss));
  add('scout7 site styles 390: each card, or row of a card and its more button, ends where the sheet\'s rows end',
    ss.open && ss.cards.length >= 4 && ss.cards.every((c) => Math.abs(c.box[2] - ss.right) <= 1), JSON.stringify(ss));

  // The published page: every heading's '#'.
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    viewport(S, w, h);
    goto(S, `${BASE}/page.html`);
    waitFor(S, '(() => document.querySelectorAll(".fe-hlink").length > 0)()', 20);
    await pause(400);
    const hl = read(`(() => {
      const edge = document.documentElement.clientWidth;
      const all = [...document.querySelectorAll('.fe-hlink')].map((b) => { const q = b.getBoundingClientRect(), h = b.closest('.fe-hlink-h');
        return { words: h.textContent.trim().slice(0, 30), left: Math.round(q.left), right: Math.round(q.right), moved: b.classList.contains('fe-hlink-in'), pos: getComputedStyle(b).position }; });
      // Each heading's height with the buttons, then with them taken out of the drawing: equal when no '#' moved a word.
      const heads = [...document.querySelectorAll('.fe-hlink-h')], tall = () => heads.map((h) => Math.round(h.getBoundingClientRect().height));
      const withLinks = tall(), hide = document.createElement('style'); hide.textContent = '.fe-hlink{display:none!important}'; document.head.append(hide);
      const without = tall(); hide.remove();
      return JSON.stringify({ edge, all, past: all.filter((b) => b.right > edge || b.left < 0), moved: all.filter((b) => b.moved).length,
        grew: heads.map((h, i) => withLinks[i] !== without[i] ? h.textContent.trim().slice(0, 30) : null).filter(Boolean) });
    })()`);
    if (w < 768) {
      add('scout7 published 390: every heading\'s Copy link # lies inside the window, absolutely placed, no heading taller for it',
        hl.all.length > 0 && hl.moved > 0 && hl.past.length === 0 && hl.all.every((b) => b.pos === 'absolute') && hl.grew.length === 0, JSON.stringify(hl));
    } else {
      add('scout7 published 1440: no heading\'s # moves; each is placed after its words as before, inside the window',
        hl.all.length > 0 && hl.moved === 0 && hl.past.length === 0 && hl.all.every((b) => b.pos === 'absolute') && hl.grew.length === 0, JSON.stringify(hl));
    }
  }
  viewport(S, 1600, 1000);
};
