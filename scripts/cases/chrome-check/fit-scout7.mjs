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
// The stylesheet half: scripts/cases/chrome/scout7-fit.mjs (scout 10's: scripts/cases/chrome/scout10-fit.mjs).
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

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add, capture = () => {} }) => {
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

  // Scout 10 (main 5ed44bc3, slices 1, 2, 6 and 13 of its list; ours, not read on the oracle). The Block Editor in a short
  // window: at 320 by 640 and at 720 by 450 (1440 at 200 % zoom) its foot is 8 px or more inside the window (was 500 tall,
  // 41 px under it at 320), and with its last row focused by a real Tab its tabs and that row are on screen (at 720 the
  // stage scrolled the panel up to -50, its tabs off the top). A Code block's Content tab at 390 and 320 lies inside the
  // window with Display Source Code whole (was 575 wide, the label cut to "Dis"); at 1440 it is 575 wide as before. The Pages
  // menu with a 70-letter page name at 390 and 320 lies inside the window, the name wrapped and read whole (was 706 wide,
  // off both edges); the Made here tag on a focused row reads 4.5:1 or more (was #6f6f6f on #f2f2f2, 4.49:1).
  const lay = (d, m) => ({ desktop: { area: d, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: m, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const S10 = { version: 1, title: 'Scout 10', sections: [{ id: 's10', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 14, mobile: 14 }, blocks: [
    { id: 's10t', type: 'text', html: '<p>Words for the panel</p>', layout: lay([2, 2, 5, 12], [2, 2, 5, 10]) },
    { id: 's10c', type: 'code', html: '<p>Code</p>', codeMode: 'html', showSource: false, layout: lay([6, 2, 10, 12], [6, 2, 10, 10]) }] }] };
  const BLOCK = `(() => { const p = document.getElementById('block-panel'), a = document.activeElement;
    const box = (e) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v)); };
    const src = p.querySelector('.bp-code-source .sp-label'), code = p.querySelector('.bp-code');
    return JSON.stringify({ open: !p.hidden, panel: box(p), tabs: box(p.querySelector('.sp-tabs')), view: [innerWidth, innerHeight], tab: p.querySelector('.sp-tab.is-on')?.textContent,
      focus: a && a !== p && p.contains(a) ? box(a) : null, scrolls: p.scrollHeight > p.clientHeight,
      source: src ? { box: box(src), text: src.textContent, cut: src.scrollWidth > src.clientWidth } : null, code: box(code),
      wide: document.documentElement.scrollWidth }); })()`;
  const openBlock = async (w, h, bid, tab) => {
    await fresh(w, h);
    read(`(async () => { fe.load(${JSON.stringify(S10)}); await new Promise((r) => setTimeout(r, 300)); fe.select('s10', '${bid}'); await new Promise((r) => setTimeout(r, 300)); return 1; })()`);
    try { browser(S, 'click', '#block-toolbar [data-tb="edit"]'); } catch {}
    waitFor(S, `(() => !document.getElementById('block-panel').hidden)()`, 10);
    await pause(300);
    if (tab && read(`document.querySelector('#block-panel .sp-tab.is-on')?.textContent || ''`) !== tab) { try { browser(S, 'click', `#block-panel .sp-tab[data-btab="${tab}"]`); } catch {} await pause(400); }
    return read(BLOCK);
  };
  const inWin = (b, v, gap = 0) => !!b && b[0] >= 0 && b[1] >= 0 && b[2] <= v[0] && b[3] <= v[1] - gap;
  for (const [w, h, what] of [[320, 640, '320 by 640'], [720, 450, '720 by 450 (1440 at 200 % zoom)']]) {
    const B0 = await openBlock(w, h, 's10t');
    add(`scout10 Block Editor ${what}: its foot 8 px or more inside the window, its tabs on screen, its rows scrolling inside it`,
      B0.open && inWin(B0.panel, B0.view, 8) && inWin(B0.tabs, B0.view) && B0.scrolls, JSON.stringify(B0));
    // The panel's last control but one by focus(), then a real Tab to its last: the browser scrolls what it must.
    read(`(() => { const p = document.getElementById('block-panel'), f = [...p.querySelectorAll('button, input, select, textarea, [tabindex]')].filter((e) => e.tabIndex >= 0 && !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); f.at(-2)?.focus(); return f.length; })()`);
    browser(S, 'press', 'Tab'); await pause(300);
    const B1 = read(BLOCK);
    add(`scout10 Block Editor ${what}: Tab to its last row keeps the tabs and the focused row on screen, inside the panel`,
      B1.open && !!B1.focus && inWin(B1.tabs, B1.view) && inWin(B1.panel, B1.view, 8) && inWin(B1.focus, B1.view) && B1.focus[1] >= B1.tabs[3] - 1 && B1.focus[3] <= B1.panel[3], JSON.stringify(B1));
  }
  for (const [w, h] of [[390, 844], [320, 640], [1440, 900]]) {
    const C = await openBlock(w, h, 's10c', 'Content');
    if (w < 600) {
      add(`scout10 Code Content ${w}: the panel inside the window, Display Source Code whole, the code box inside the panel`,
        C.open && C.tab === 'Content' && inWin(C.panel, C.view) && C.wide <= w && !!C.source && C.source.text === 'Display Source Code' && !C.source.cut
        && C.source.box[2] <= C.panel[2] && !!C.code && C.code[0] >= C.panel[0] && C.code[2] <= C.panel[2], JSON.stringify(C));
    } else {
      add('scout10 Code Content 1440: the panel 575 wide as before, Display Source Code whole',
        C.open && C.tab === 'Content' && C.panel[2] - C.panel[0] === 575 && !!C.source && !C.source.cut, JSON.stringify(C));
    }
  }
  // The Pages menu with one made page under a 70-letter name (one word of 68 letters, the worst case).
  const LONG = `Pagename${'x'.repeat(60)} ok`;
  for (const [w, h] of [[390, 844], [320, 640]]) {
    viewport(S, w, h);
    cleanStart(S, BASE);
    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('fluid-editor:pages:v1', JSON.stringify([{ name: 'scout-ten', title: ${JSON.stringify(LONG)} }])); return 1; })()`);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
    await pause(600);
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    browser(S, 'click', '#pages-toggle');
    waitFor(S, `(() => !document.getElementById('page-list').hidden)()`, 10);
    await pause(300);
    const P = read(`(() => { const l = document.getElementById('page-list'), row = l.querySelector('.pl-page[data-page="scout-ten"]');
      const box = (e) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v)); };
      const t = row?.querySelector('.pl-title'), tag = row?.querySelector('.pl-made');
      row?.focus(); const bg = row && getComputedStyle(row).backgroundColor, fg = tag && getComputedStyle(tag).color;
      const lum = (c) => { const [r, g, b] = c.match(/[\\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ratio = bg && fg ? Math.round(((Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05)) * 100) / 100 : null;
      return JSON.stringify({ view: [innerWidth, innerHeight], list: box(l), row: box(row), title: t?.textContent, titleCut: !t || t.scrollWidth > t.clientWidth, titleBox: box(t),
        hidden: !!t?.closest('[aria-hidden="true"]'), side: [...(row?.querySelectorAll('.pl-side > *') || [])].map(box), wide: document.documentElement.scrollWidth, bg, fg, ratio,
        focused: document.activeElement === row }); })()`);
    add(`scout10 Pages ${w}: with a 70-letter page name the menu lies inside the window, at most 360 wide, nothing scrolling sideways`,
      !!P.list && inWin(P.list, P.view) && P.list[2] - P.list[0] <= 360 && P.wide <= w, JSON.stringify(P));
    add(`scout10 Pages ${w}: the long name wraps inside its row, read whole, its Made here, Rename and Remove inside the menu`,
      P.title === LONG && !P.titleCut && !P.hidden && !!P.titleBox && P.titleBox[2] <= P.list[2] && P.side.length === 3 && P.side.every((b) => !!b && b[0] >= P.list[0] && b[2] <= P.list[2]), JSON.stringify(P));
    add(`scout10 Pages ${w}: Made here on a focused row reads 4.5:1 or more (WCAG 1.4.3)`, P.focused && P.ratio >= 4.5, JSON.stringify({ bg: P.bg, fg: P.fg, ratio: P.ratio }));
    browser(S, 'press', 'Escape'); await pause(200);
  }
  // Scout 10: a section low in the canvas leaves less than 500 px for Layers.
  for (const [w, h] of [[1440, 900], [390, 844], [320, 640]]) {
    await fresh(w, h);
    read(`(() => {
      const f = document.getElementById('site-frame'), win = f.contentWindow;
      const sec = f.contentDocument.querySelectorAll('main section.page-section')[2];
      win.scrollBy({ top: sec.getBoundingClientRect().top - Math.round(win.innerHeight * 0.47), behavior: 'instant' });
      sec.querySelector('.fe-block[tabindex="0"]').focus({ preventScroll: true });
      return 1;
    })()`);
    browser(S, 'press', 'Alt+Shift+e');
    read(`document.querySelector('#section-chrome [data-sc="layers"]')?.focus({ preventScroll: true })`);
    browser(S, 'press', 'Enter');
    await pause(300);
    const L = read(LAYERS), focus = read(`document.activeElement.getAttribute('aria-label') || document.activeElement.tagName`);
    add(`scout10 Layers ${w}: for a low section the panel fits below its opener and focuses Filter blocks`,
      L.open && !!L.panel && !!L.button && L.button[1] > h * 0.4 && L.panel[1] > L.button[3] && L.panel[3] <= h - 15 && focus === 'Filter blocks',
      JSON.stringify({ ...L, focus }));
    capture(`layers-low-${w}`);
  }
  // Scout 15 on main ee8519e0 (slice 1; ours, not read on the oracle). The site dialogs Pages opens were held in the
  // window's middle with no cap and no scroll: at 720 by 450 (1440 at 200 % zoom) Page Settings ran from -184 to 634, its
  // heading and Title above the top and Save under the foot, and Promotional Pop-up, Announcement Bar, Cookie Banner and
  // Mobile Information Bar ran past both; at 1024 by 768 Page Settings' and Pop-up's Save sat under the foot. Each now lies
  // inside the window with its heading on screen; the control before Save focused, a real Tab reaches Save, and from the
  // second control a real Shift+Tab reaches the first (Page Settings' Title), each with 2 px for its ring inside the box.
  // The open dialog: the visible .ps-dialog (a closed one's host stays in the page, hidden).
  const OPEN = `[...document.querySelectorAll('.ps-dialog')].find((e) => e.getClientRects().length)`;
  const DIALOGS = [['data-settings', 'Page Settings'], ['data-promo', 'Promotional Pop-up'], ['data-announce', 'Announcement Bar'], ['data-cookies', 'Cookie Banner'], ['data-info', 'Mobile Information Bar']];
  const DLG = `(() => { const d = ${OPEN}; if (!d) return JSON.stringify({ open: false, dialogs: document.querySelectorAll('.ps-dialog').length, list: !document.getElementById('page-list')?.hidden });
    const box = (e) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v)); };
    const a = document.activeElement;
    return JSON.stringify({ open: true, name: d.querySelector('.ps-head')?.textContent, view: [innerWidth, innerHeight], box: box(d), head: box(d.querySelector('.ps-head')),
      focus: a && a !== d && d.contains(a) ? { box: box(a), save: a.matches('[data-ps="save"]'), name: a.getAttribute('aria-label') || a.textContent.trim().slice(0, 20) || a.className } : null }); })()`;
  const TABS = `[...${OPEN}.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')].filter((e) => e.tabIndex >= 0 && !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')`;
  const ringIn = (f, b) => !!f && !!b && f[0] - 2 >= b[0] && f[1] - 2 >= b[1] && f[2] + 2 <= b[2] && f[3] + 2 <= b[3];
  const bad = [];
  let opened = 0;
  for (const [w, h] of [[720, 450], [1024, 768]]) {
    await fresh(w, h);
    for (const [attr, name] of DIALOGS) {
      browser(S, 'click', '#pages-toggle');
      try { waitFor(S, `(() => !document.getElementById('page-list').hidden)()`, 10); } catch {}
      read(`(() => { document.querySelector('#page-list [${attr}]')?.scrollIntoView({ block: 'nearest' }); return 1; })()`); await pause(150);
      try { browser(S, 'click', `#page-list [${attr}]`); } catch {}
      try { waitFor(S, `(() => !!${OPEN})()`, 10); } catch {}
      await pause(300);
      const D0 = read(DLG);
      const at = D0.open ? read(`(() => { const f = ${TABS}, i = f.findIndex((e) => e.matches('[data-ps="save"]')); f[i - 1]?.focus(); return i; })()`) : -1;
      if (D0.open) { browser(S, 'press', 'Tab'); await pause(250); }
      const D1 = D0.open ? read(DLG) : D0;
      if (D0.open) { read(`(() => { ${TABS}[1]?.focus(); return 1; })()`); browser(S, 'press', 'Shift+Tab'); await pause(250); }
      const D2 = D0.open ? read(DLG) : D0, first = D0.open && read(`(() => ${TABS}[0] === document.activeElement)()`);
      if (D0.open) opened++;
      const ok = D0.open && D0.name === name && inWin(D0.box, D0.view) && inWin(D0.head, D0.view) && at > 0
        && !!D1.focus?.save && inWin(D1.box, D1.view) && ringIn(D1.focus.box, D1.box) && first && ringIn(D2.focus?.box, D2.box);
      if (!ok) bad.push(`${name} ${w}x${h}: ${JSON.stringify({ D0, at, D1, D2, first })}`);
      browser(S, 'press', 'Escape'); await pause(250);
      if (read(`!!${OPEN}`)) { read(`(() => { ${OPEN}.querySelector('[data-ps="cancel"]')?.click(); return 1; })()`); await pause(250); }
    }
  }
  add('scout15 site dialogs at 720 by 450 (1440 at 200 % zoom) and 1024 by 768: Page Settings, Promotional Pop-up, Announcement Bar, Cookie Banner and Mobile Information Bar each lie inside the window, heading on screen, and Tab to Save, or Shift+Tab to the first field, shows it with its focus ring whole',
    opened === 10 && !bad.length, `${opened} of 10 opened; ${bad.join(' | ').slice(0, 1500)}`);
  viewport(S, 1600, 1000);
};
