// Site Styles in a phone window (ss-sheet.js; the 2026-12-10 scout found, at 390, the measured 320 px side panel boxing the
// editor 16 px in: the canvas 54 px wide with its words broken mid-word, "Eng/ine" and "wo/rks", and the top bar squeezed
// behind the panel). At 390, opened by a real press on the top bar's Site Styles button: a sheet with its own header and
// Done covers the canvas from the top bar down, the canvas, its frame and the top bar keep the boxes they had, no word in the
// sheet or the canvas breaks across lines, and the focus is on Done. A pack popover opens under the sheet's header. Tab and Shift+Tab stay in the sheet. Escape closes a
// pack popover first and the sheet next, Done closes it too, each time with the focus back on Site Styles. In a 1024 and a
// 1440 window the measured side panel stays, with no sheet; at 1024 its 688 px canvas shows Mobile View with #2060's note,
// and Desktop View is back on Close.
// Scout 11: at 320 and 390 each pack popover is whole inside the window (at 320 it started 44 px off the left edge), nothing
// in it cut, over its own card, with the focus on a tile whether a key or a tap opened it; at 1440 they stay as measured, and
// Escape after a click on a card closes its popover only.
import { BASE } from '../../lib/base.mjs';

const READ = `(() => {
  const box = (e) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v)); };
  // A word whose letters sit on more than one line, among the text under root.
  const broken = (root) => { const out = []; if (!root) return out; const d = root.ownerDocument, w = d.createTreeWalker(root, 4);
    for (let n; (n = w.nextNode());) { const re = /\\S{2,}/g; let m; while ((m = re.exec(n.textContent))) { const r = d.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
      const tops = new Set([...r.getClientRects()].filter((q) => q.width > 0 && q.height > 0).map((q) => Math.round(q.top))); if (tops.size > 1) out.push(m[0]); } }
    return out; };
  const ss = document.getElementById('site-styles'), head = ss.querySelector(':scope > .ss-sheet-head'), f = document.getElementById('site-frame');
  const sheet = head && !ss.hidden ? [box(head)[0], box(head)[1], box(ss)[2], box(ss)[3]] : null, a = document.activeElement;
  const fd = f.contentDocument;
  return JSON.stringify({ open: !ss.hidden, sheet, panel: box(ss), modal: ss.getAttribute('aria-modal'), done: head?.querySelector('.ss-done')?.textContent || null,
    stage: box(document.getElementById('stage')), frame: box(f), frameW: f.contentWindow.innerWidth, bar: box(document.getElementById('top-bar')),
    toggle: box(document.getElementById('site-styles-toggle')), inert: document.getElementById('top-bar').inert, scrim: document.getElementById('ss-scrim')?.hidden === false,
    panelBroken: ss.hidden ? [] : broken(ss), canvasBroken: broken(fd.querySelector('.page-section')),
    focus: a?.id || a?.className || a?.tagName, inSheet: !!a && (ss.contains(a) || !!a.closest?.('#ss-popover, #ss-dot-pop, #ss-font-list')),
    pop: !document.getElementById('ss-popover').hidden, popBox: box(document.getElementById('ss-popover')), headBox: box(head), bp: fe.bp, note: document.getElementById('view-fit-note')?.hidden === false,
    deskOff: document.getElementById('bp-desktop').getAttribute('aria-disabled') });
})()`;
// An open pack popover (scout 11): its box, how far its content runs past its own width, any tile or tile part that runs
// past the popover's sides, its card's box and state, the sheet header's box, the panel's box and where the focus is.
const POP = `(() => {
  const box = (e) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v)); };
  const p = document.getElementById('ss-popover'), ss = document.getElementById('site-styles'), a = document.activeElement;
  const pb = box(p), right = pb && pb[0] + p.clientLeft + p.clientWidth, card = ss.querySelector('[data-ss-pop][aria-expanded="true"]');
  // A tile's sample runs past its tile (cut by the tile's own edge).
  const clip = [...p.querySelectorAll('.ss-tile')].flatMap((t) => { const tb = box(t); return tb ? [...t.querySelectorAll('*')].filter((e) => e.getClientRects().length).map((e) => [t.getAttribute('aria-label') + ' ' + (e.className || e.tagName), box(e)])
    .filter(([, b]) => b[0] < tb[0] - 1 || b[2] > tb[2] + 1) : []; }).map(([n, b]) => n + ' ' + b.join(',')).slice(0, 6);
  const cut = pb ? [...p.querySelectorAll('.ss-tile, .ss-tile *, .ss-customize')].filter((e) => e.getClientRects().length).map((e) => [e.className || e.tagName, box(e)])
    .filter(([, b]) => b[0] < pb[0] - 1 || b[2] > right + 1).map(([n, b]) => n + ' ' + b.join(',')).slice(0, 6) : [];
  return JSON.stringify({ pop: !p.hidden, box: pb, over: p.scrollWidth - p.clientWidth, cut, clip, card: card?.dataset.ssPop || null, cardBox: box(card),
    head: box(ss.querySelector(':scope > .ss-sheet-head')), panel: box(ss), inPop: !!a && p.contains(a), tile: !!a?.matches?.('button[data-ss-pick]'),
    focus: a?.dataset?.ssPop ? 'card ' + a.dataset.ssPop : a?.id || a?.className || a?.tagName });
})()`;
const KINDS = ['Themes', 'Fonts', 'Colors', 'Buttons', 'Forms'];
const same = (a, b) => !!a && !!b && a.every((v, k) => Math.abs(v - b[k]) <= 1);
const covers = (s, c) => !!s && !!c && s[0] <= c[0] && s[1] <= c[1] + 1 && s[2] >= c[2] && s[3] >= c[3];

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const read = () => evalJs(S, READ);
  const fresh = async (w, h) => {
    viewport(S, w, h);
    cleanStart(S, BASE);
    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
    goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20); await pause(800);
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    await pause(200);
  };

  await fresh(390, 844);
  const shut = read();
  browser(S, 'click', '#site-styles-toggle'); await pause(600);
  const open = read();
  const d = JSON.stringify({ shut, open });
  add('site styles 390: a sheet with its own header and Done covers the canvas from the top bar down',
    open.open && open.done === 'Done' && open.modal === 'true' && covers(open.sheet, open.stage) && !!open.bar && open.sheet[1] >= open.bar[3] - 1, d);
  add('site styles 390: the canvas, its frame and the top bar keep their boxes under the sheet',
    same(open.stage, shut.stage) && same(open.frame, shut.frame) && open.frameW === shut.frameW && same(open.bar, shut.bar) && same(open.toggle, shut.toggle) && open.scrim && open.inert, d);
  add('site styles 390: no word breaks across lines, in the sheet or the canvas',
    open.panelBroken.length === 0 && open.canvasBroken.length === 0 && shut.canvasBroken.length === 0, JSON.stringify({ panel: open.panelBroken, canvas: open.canvasBroken, before: shut.canvasBroken }));
  add('site styles 390: opening it puts the focus on Done', open.focus === 'ss-done' && open.inSheet, d);

  // Tab and Shift+Tab: every focus stays in the sheet, and both ends go round.
  evalJs(S, `(() => { window.__ssOut = []; window.__ssSeen = 0; document.addEventListener('focusin', (e) => { window.__ssSeen++; const t = e.target; if (!(document.getElementById('site-styles').contains(t) || t.closest('#ss-popover, #ss-dot-pop, #ss-font-list'))) window.__ssOut.push(t.id || t.className || t.tagName); }); return 1; })()`);
  browser(S, 'press', 'Shift+Tab'); await pause(100);
  const back = read();
  browser(S, 'press', 'Tab'); await pause(100);
  const round = read();
  for (let i = 0; i < 24; i++) browser(S, 'press', 'Tab');
  await pause(150);
  const trail = evalJs(S, `(() => JSON.stringify({ out: window.__ssOut, seen: window.__ssSeen, focus: document.activeElement?.className }))()`);
  add('site styles 390: Shift+Tab from Done goes round to the sheet\'s last control, Tab comes back to Done',
    back.inSheet && back.focus !== 'ss-done' && round.focus === 'ss-done', JSON.stringify({ back: back.focus, round: round.focus }));
  add('site styles 390: 26 presses of Tab never take the focus out of the sheet', trail.out.length === 0 && trail.seen >= 26, JSON.stringify(trail));

  // Escape: a pack popover opened from the keys closes first, the focus back on its card; the next Escape closes the sheet.
  evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-pop="Themes"]').focus(); return 1; })()`);
  browser(S, 'press', 'Enter'); await pause(300);
  const popped = read();
  browser(S, 'press', 'Escape'); await pause(200);
  const unpopped = read();
  browser(S, 'press', 'Escape'); await pause(300);
  const esc = read();
  add('site styles 390: a pack popover opens under the sheet\'s header, Done uncovered, and inside the window',
    popped.pop && !!popped.popBox && !!popped.headBox && popped.popBox[1] >= popped.headBox[3] && popped.popBox[0] >= 0 && popped.popBox[2] <= 390 && popped.popBox[3] <= 844, JSON.stringify({ pop: popped.popBox, head: popped.headBox }));
  add('site styles 390: Escape closes an open pack popover first and the sheet stays open',
    popped.pop && popped.inSheet && !unpopped.pop && unpopped.open && /ss-card/.test(unpopped.focus), JSON.stringify({ popped: popped.focus, unpopped: unpopped.focus }));
  add('site styles 390: the next Escape closes the sheet and gives the focus back to Site Styles',
    !esc.open && !esc.scrim && !esc.inert && esc.focus === 'site-styles-toggle' && same(esc.stage, shut.stage), JSON.stringify(esc));

  // Opened again from the keys, Done closes it the same way.
  browser(S, 'press', 'Enter'); await pause(500);
  const again = read();
  browser(S, 'press', 'Enter'); await pause(300);
  const done = read();
  add('site styles 390: Enter on Site Styles opens the sheet on Done, Enter on Done closes it and the focus is back on Site Styles',
    again.open && again.focus === 'ss-done' && !done.open && !done.scrim && done.focus === 'site-styles-toggle', JSON.stringify({ again: again.focus, done }));

  // Scout 11: each pack popover in the sheet at 320 and 390 is whole inside the window (at 320 it started 44 px off the left
  // edge, "Themes" and its samples cut), nothing in it runs past its sides, it opens over its own card, and the focus goes
  // into it by keys and by a tap (in the sheet it covers its card); Escape closes it with the focus back on its card.
  for (const [w, h] of [[320, 640], [390, 844]]) {
    await fresh(w, h);
    browser(S, 'click', '#site-styles-toggle'); await pause(600);
    const keyed = [], tapped = [];
    for (const kind of KINDS) {
      evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-pop="${kind}"]').focus(); return 1; })()`);
      browser(S, 'press', 'Enter'); await pause(400);
      const o = evalJs(S, POP);
      browser(S, 'press', 'Escape'); await pause(200);
      keyed.push({ kind, ...o, after: evalJs(S, POP).focus });
      browser(S, 'click', `#site-styles [data-ss-pop="${kind}"]`); await pause(400);
      const t = evalJs(S, POP);
      browser(S, 'press', 'Escape'); await pause(200);
      tapped.push({ kind, ...t, after: evalJs(S, POP).focus });
    }
    const all = [...keyed, ...tapped];
    add(`site styles ${w}: each pack popover is whole inside the window, no tile or sample in it cut`,
      all.every((o) => o.pop && !!o.box && o.box[0] >= 0 && o.box[2] <= w && o.box[1] >= 0 && o.box[3] <= h && o.over <= 0 && o.cut.length === 0 && o.clip.length === 0),
      JSON.stringify(all.map((o) => [o.kind, o.box, o.over, o.cut, o.clip])));
    add(`site styles ${w}: each pack popover opens over its own card, under the sheet's header`,
      all.every((o) => o.card === o.kind && !!o.cardBox && !!o.head && o.box[1] >= o.head[3] && o.box[1] <= o.cardBox[3] && o.box[3] > o.cardBox[1]),
      JSON.stringify(all.map((o) => [o.kind, o.card, o.box, o.cardBox, o.head])));
    add(`site styles ${w}: a pack popover opened by Enter or by a tap has the focus on a tile in it; Escape gives it back to its card`,
      all.every((o) => o.inPop && o.tile && o.after === `card ${o.kind}`), JSON.stringify(all.map((o) => [o.kind, o.focus, o.after])));
  }

  // Desktop widths keep the measured panel (U12): no sheet, 320 px on the right.
  for (const [w, h] of [[1024, 800], [1440, 900]]) {
    await fresh(w, h);
    browser(S, 'click', '#site-styles-toggle'); await pause(700);
    const p = read();
    const mobile = w < 1104; // the editor's box beside the panel is w - 336 px; under 768 the canvas shows Mobile View (view-fit.js)
    add(`site styles ${w}: the measured side panel, 320 px on the right, no sheet; the canvas ${mobile ? 'shows Mobile View with the note, Desktop View greyed' : 'stays in Desktop View'}`,
      p.open && !p.sheet && p.modal === null && !p.scrim && !!p.panel && p.panel[2] - p.panel[0] === 320 && p.panel[2] === w && p.stage[2] - p.stage[0] === w - 336
      && (mobile ? p.bp === 'mobile' && p.note && p.deskOff === 'true' : p.bp === 'desktop' && !p.note), JSON.stringify(p));
    if (w === 1440) {
      // Scout 11: beside the side panel the pack popovers stay as measured: whole in the window, left of the panel, at their card's top.
      const outs = [];
      for (const kind of KINDS) {
        browser(S, 'click', `#site-styles [data-ss-pop="${kind}"]`); await pause(400);
        outs.push({ kind, ...evalJs(S, POP) });
        browser(S, 'press', 'Escape'); await pause(200);
        outs.at(-1).esc = { ...evalJs(S, POP), open: !evalJs(S, `document.getElementById('site-styles').hidden`) };
      }
      add('site styles 1440: Escape after a click on a pack card closes its popover only, the focus on its card and Site Styles open',
        outs.every((o) => !o.esc.pop && o.esc.open && o.esc.focus === `card ${o.kind}`), JSON.stringify(outs.map((o) => [o.kind, o.focus, o.esc.pop, o.esc.open, o.esc.focus])));
      add('site styles 1440: each pack popover is whole in the window, beside the side panel, at its card\'s top',
        outs.every((o) => o.pop && o.card === o.kind && o.box[0] >= 0 && o.box[3] <= h && o.box[2] <= o.panel[0] && o.box[2] - o.box[0] === 342 && o.over <= 0 && o.cut.length === 0 && o.clip.length === 0 && Math.abs(o.box[1] - Math.max(16, Math.min(o.cardBox[1], h - 38 - (o.box[3] - o.box[1])))) <= 1),
        JSON.stringify(outs.map((o) => [o.kind, o.box, o.cardBox, o.panel, o.over, o.cut, o.clip])));
    }
    browser(S, 'click', '#site-styles [data-ss="close"]'); await pause(600);
    const c = read();
    add(`site styles ${w}: Close gives the canvas back in Desktop View`, !c.open && c.bp === 'desktop' && !c.note && c.stage[2] - c.stage[0] === w, JSON.stringify(c));
  }
  viewport(S, 1600, 1000);
};
