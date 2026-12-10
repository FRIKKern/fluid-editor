// Add a Section in a phone-wide window (found building #2072, broken on main 2026-12-10): at 375 to 390 the dialog kept its
// 253 px category list beside the tiles, so the search's hits and No sections match got a column about 7 px wide, cut off.
// Under 768 px the list now sits over the tiles (#2066), and a tile grows to hold its whole name (editor-shell.css), so in
// Small's three across no name loses its first lines. Ours: the oracle's dialog was read in a 1600 wide window only
// (parity/findings/ADDSECTION.json). At 375 and 390: the hits take the dialog's width, every hit's name is whole in its tile
// in Small, Medium and Large, No sections match and its Clear show whole, and from the keyboard the search box's
// ArrowDown reaches the first hit, Enter adds it, Escape clears the words and a second Escape closes and gives the focus
// back to Add Section. At 1440 the same, and the list and tiles keep main's boxes (list 253 at 33 in, hits 889 at 318 in,
// a Medium tile 414).
import { BASE } from '../../lib/base.mjs';

const OPENER = '#section-chrome [data-sc="add-section-below"]';
const PANEL = '#add-section-panel';

// The hits' pane and the dialog, and for each hit its name: inside its tile on every side, not cut across, inside the pane.
// The first hit is scrolled into view and its name's corners hit-tested.
const HITS = `(() => {
  const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const d = document.querySelector('.as-dialog'), pane = document.querySelector('.as-hits');
  if (!d || !pane) return JSON.stringify({ pane: null });
  const D = box(d), P = box(pane), tiles = [...pane.querySelectorAll('[data-as-template]')];
  const cut = tiles.map((t) => { const s = t.querySelector('strong'), T = box(t), N = box(s);
    const whole = N.t >= T.t - 0.5 && N.b <= T.b + 0.5 && N.l >= T.l - 0.5 && N.r <= T.r + 0.5 && s.scrollWidth <= s.clientWidth + 1 && N.l >= P.l - 0.5 && N.r <= P.r + 0.5;
    return whole ? null : { name: s.textContent, tile: [T.l, T.t, T.w, T.h].map(Math.round), name_box: [N.l, N.t, N.w, N.h].map(Math.round) }; }).filter(Boolean);
  let corners = null;
  if (tiles[0]) {
    tiles[0].scrollIntoView({ block: 'nearest' });
    const s = tiles[0].querySelector('strong'), N = box(s), at = (x, y) => tiles[0].contains(document.elementFromPoint(x, y));
    corners = at(N.l + 2, N.t + 2) && at(N.r - 2, N.b - 2) && at(N.l + N.w / 2, N.t + N.h / 2);
  }
  return JSON.stringify({ pane: [P.l - D.l, P.w].map(Math.round), dialog: [D.l, D.w].map(Math.round), inDialog: P.l >= D.l - 0.5 && P.r <= D.r + 0.5,
    nav: (() => { const n = document.querySelector('.as-nav'); return n ? [box(n).l - D.l, box(n).w].map(Math.round) : null; })(),
    tile: tiles[0] ? Math.round(box(tiles[0]).w) : null, hits: tiles.length, cut, corners });
})()`;
// No sections match: its words on one line inside the pane and the dialog, and Clear whole and on top.
const NONE = `(() => {
  const note = document.querySelector('.as-hits .as-note'), clear = document.querySelector('[data-as-clear]'), d = document.querySelector('.as-dialog');
  const pane = document.querySelector('.as-hits');
  if (!note || !clear || !pane) return JSON.stringify({ note: null });
  const range = document.createRange(); range.selectNodeContents(note);
  const lines = range.getClientRects().length, R = range.getBoundingClientRect(), P = pane.getBoundingClientRect(), D = d.getBoundingClientRect(), C = clear.getBoundingClientRect();
  const inside = (q) => q.left >= Math.max(P.left, D.left) - 0.5 && q.right <= Math.min(P.right, D.right) + 0.5;
  const hit = clear.contains(document.elementFromPoint(C.left + C.width / 2, C.top + C.height / 2));
  return JSON.stringify({ text: note.textContent, lines, words: inside(R), clear: inside(C) && hit, width: Math.round(P.width) });
})()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add, capture = () => {} }) => {
  const read = (js) => evalJs(S, js);
  const press = (key) => browser(S, 'press', key);
  const open = (w) => {
    viewport(S, w, w < 768 ? (w === 375 ? 667 : 844) : 900);
    cleanStart(S, BASE);
    goto(S, BASE + '/index.html?replay');
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    // Add Section from the keyboard: the section's controls shown by Alt+Shift+E (chrome-keys.js), its Add Section pressed by Enter.
    read(`(() => { const f = document.querySelector('#site-frame'); f.focus(); f.contentDocument.querySelector('.fe-block').focus(); return 1; })()`);
    press('Alt+Shift+e');
    waitFor(S, `() => !!document.querySelector('${OPENER}')?.offsetWidth`);
    read(`document.querySelector('${OPENER}').focus()`);
    press('Enter');
    waitFor(S, `() => !document.querySelector('${PANEL}').hidden`);
  };
  for (const w of [375, 390, 1440]) {
    const row = (name, ok, detail) => add(`addsec narrow ${w}: ${name}`, ok, JSON.stringify(detail));
    open(w);
    browser(S, 'fill', '.as-find', 'faq'); await pause(300);
    const views = {};
    for (const v of ['small', 'medium', 'large']) {
      browser(S, 'click', `${PANEL} [data-as-view="${v}"]`); await pause(250);
      views[v] = read(HITS);
      capture(`addsec-hits-${v}-${w}`);
    }
    const m = views.medium;
    if (w < 768) {
      row('the search hits take the dialog\'s width', !!m.pane && m.inDialog && m.pane[1] >= m.dialog[1] - 40, m);
    } else {
      row('the list and the hits keep their places', !!m.pane && m.inDialog && JSON.stringify(m.nav) === '[33,253]' && JSON.stringify(m.pane) === '[318,889]' && m.tile === 414, m);
    }
    row('every hit\'s name is whole in its tile, in Small, Medium and Large',
      Object.values(views).every((x) => x.hits === 3 && !x.cut?.length && x.corners === true), views);

    browser(S, 'fill', '.as-find', 'zzqx'); await pause(300);
    const none = read(NONE);
    row('No sections match shows on one line, with Clear whole', none.text === 'No sections match' && none.lines === 1 && none.words && none.clear, none);
    capture(`addsec-none-${w}`);

    // The keyboard: the words typed, ArrowDown to the first hit, Enter adds it.
    browser(S, 'fill', '.as-find', 'faq'); await pause(300);
    const before = read('fe.model.sections.length');
    press('ArrowDown');
    const focus = read(`(() => { const a = document.activeElement, r = a.getBoundingClientRect(), p = document.querySelector('.as-hits')?.getBoundingClientRect();
      return JSON.stringify({ hit: a.matches('.as-hits [data-as-template]') && a === document.querySelector('.as-hits [data-as-template]'), name: a.getAttribute('aria-label'),
        ring: a.matches(':focus-visible'), inView: !!p && r.top >= p.top - 0.5 && r.bottom <= p.bottom + 0.5 && r.left >= p.left - 0.5 && r.right <= p.right + 0.5 }); })()`);
    capture(`addsec-keyboard-${w}`);
    press('Enter'); await pause(400);
    const added = read(`({ closed: document.querySelector('${PANEL}').hidden, sections: fe.model.sections.length })`);
    row('ArrowDown from the search box reaches the first hit, Enter adds it',
      focus.hit && focus.ring && focus.inView && focus.name === 'Add FAQs: Accordion' && added.closed && added.sections === before + 1, { focus, before, added });

    open(w);
    browser(S, 'fill', '.as-find', 'faq'); await pause(300);
    // Escape in the box with words clears them (saved-sections.js); in the empty box it closes the dialog.
    press('Escape'); await pause(200);
    const cleared = read(`({ open: !document.querySelector('${PANEL}').hidden, words: document.querySelector('.as-find')?.value, inBox: document.activeElement.matches('.as-find'), hits: !!document.querySelector('.as-hits') })`);
    press('Escape'); await pause(200);
    const closed = read(`({ closed: document.querySelector('${PANEL}').hidden, back: document.activeElement.matches('${OPENER}') })`);
    row('Escape clears the words, a second Escape closes it and gives the focus back to Add Section',
      cleared.open && cleared.words === '' && cleared.inBox && !cleared.hits && closed.closed && closed.back, { cleared, closed });
  }
  viewport(S, 1600, 1000);
};
