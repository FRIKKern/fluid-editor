// Scout 16 on main 8a7a9bc5 (slices 1, 4 and 5; ours, not read on the oracle): the Edit dialogs of the nine older block
// kinds dialogs.js holds (Calendar, Chart, Page Link, Tag Cloud, RSS, Instagram, Flickr, SoundCloud and Bandsintown), each
// new in a blank section of its own and opened by its toolbar's Edit.
// - At 390 by 844, 720 by 450 (1440 at 200 % zoom), 768 by 1024, 1024 by 768 and 1440 by 900 each opens inside the window,
//   its title on screen (not under the Mobile View note), with the focus in it where it has a control that takes it (Chart Type, SoundCloud's field, Flickr's and Bandsintown's
//   rows). On each of its tabs, from its first control, a real Tab walk (up to 12 stops) keeps each focused control whole
//   inside the box, clear of its title and tabs, and inside the window. Before, each was drawn by the block's right edge at
//   its read size with nothing holding it in: 27 to 31 px of it showed at 390, Chart ran to 1113 by 966 at 720 by 450, and
//   its Import / Export buttons sat under a 1024 by 768 window's foot.
// - At 1440 every word each dialog shows, on each tab, reads 4.5:1 or more on its ground (WCAG 1.4.3). The off tabs, the
//   help lines and Chart's totals line were #797979 and #767676 on #f6f6f6, 4.03:1 and 4.20:1. Rows faded under 0005
//   (.is-out), "There are no collections." (.dl-empty, a collection the editor doesn't have, 0005) and disabled controls aside.
// - At 1440 each menu in them is named by the label row over it (Chart Type, Aspect Ratio, Connected Account…), not by its
//   choice ("Bar Chart", "1:1 Square"), and still shows and holds that choice as its value (WCAG 4.1.2).
// - Scout 17 (slice 4): at 390 by 844 and 320 by 640, on each tab of each, the words wrap inside the box (WCAG 1.4.10). With
//   the box at its left edge, no line of words and no control (Page Link's page rows too) ends past its inside, no line of
//   words lies on another row, and the box scrolls sideways only on Chart's Data tab, for its grid (a table, 1.4.10's
//   exception). Before, the help lines, notices, the Flip X And Y Axes label and Page Link's page rows kept their read
//   width: at 390 Chart's intro ran 49 to 555 in a box 16 to 374, and at 320 Page Link's rows ended 14 px past it.
import { BASE } from '../../lib/base.mjs';

const KINDS = ['Calendar', 'Chart', 'Page Link', 'Tag Cloud', 'RSS', 'Instagram', 'Flickr', 'SoundCloud', 'Bandsintown'];
const SIZES = [[390, 844], [720, 450], [768, 1024], [1024, 768], [1440, 900]];
const FIRST = '.dl-row select:not([disabled]), .dl-row input[type="text"]:not([disabled]), .dl-row textarea:not([disabled])';
const TABBABLE = `[...d.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')].filter((e) => e.tabIndex >= 0 && !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')`;
// The open dialog's box, what of it shows (its client area under the title and tabs; a tab itself sits in that band), the
// window, and the focused control's box (a menu's ring is drawn on its row).
const READ = `(() => { const d = document.getElementById('block-dialog');
  const B = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v * 10) / 10); };
  if (d.hidden || !d.getClientRects().length) return JSON.stringify({ open: false });
  const a = document.activeElement, inside = !!a && a !== d && d.contains(a), b = d.getBoundingClientRect();
  const band = inside && a.matches('.dl-tab') ? 0 : d.querySelector(':scope > .dl-tabs') ? 78 : 45;
  const vis = [b.left + d.clientLeft, b.top + d.clientTop + band, b.left + d.clientLeft + d.clientWidth, b.top + d.clientTop + d.clientHeight].map((v) => Math.round(v * 10) / 10);
  return JSON.stringify({ open: true, bid: d.dataset.bid, view: [innerWidth, innerHeight], box: B(d), vis, takes: !!d.querySelector('${FIRST.replace(/'/g, "\\'")}'),
    focus: inside ? { name: a.getAttribute('aria-label') || a.textContent.trim().slice(0, 24) || a.tagName, box: B(a.closest('.dl-select') || a) } : null,
    head: (() => { const t = d.querySelector('.dl-title').getBoundingClientRect(), x = Math.min(t.left + t.width / 2, b.left + d.clientWidth / 2), y = t.top + t.height / 2; return d.contains(document.elementFromPoint(x, y)); })(),
    left: !!a && a !== document.body && !inside }); })()`;
// Every word shown in the dialog, with its colour over its ground; and each menu with the label row over it.
const WORDS = `(() => { const d = document.getElementById('block-dialog');
  const rgb = (c) => c.match(/[\\d.]+/g).map(Number), lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const over = (top, under) => { const a = top.length > 3 ? top[3] : 1; return under.map((v, i) => top[i] * a + v * (1 - a)); };
  const ground = (e) => { const stack = []; for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length < 4 || c[3] > 0) { stack.push(c); if (c.length < 4 || c[3] >= 1) break; } } return stack.reverse().reduce((g, c) => over(c, g), [255, 255, 255]); };
  const seen = (e) => { for (let n = e; n && n !== d.parentElement; n = n.parentElement) { const s = getComputedStyle(n); if (Number(s.opacity) < 1 || s.visibility === 'hidden') return false; } return !!e.getClientRects().length; };
  const words = [], w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const e = t.parentElement, text = t.data.trim();
    if (!text || e.closest('.is-out, .dl-empty, select, option') || e.closest('button, input, textarea')?.disabled || !seen(e)) continue;
    const g = ground(e), c = over(rgb(getComputedStyle(e).color), g), L = [lum(c), lum(g)];
    words.push({ text: text.slice(0, 30), ratio: Math.round(((Math.max(...L) + 0.05) / (Math.min(...L) + 0.05)) * 100) / 100, fg: getComputedStyle(e).color });
  }
  const menus = [...d.querySelectorAll('.dl-select select')].map((s) => { const row = s.closest('.dl-select'), lab = row.previousElementSibling?.matches('.dl-label') ? row.previousElementSibling : null;
    return { name: s.getAttribute('aria-label'), label: lab ? [...lab.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('').trim() : null, shown: row.querySelector('.dl-sel-text')?.textContent ?? null, value: s.selectedOptions[0]?.textContent ?? null }; });
  return JSON.stringify({ words, menus }); })()`;

// The open dialog at its left edge: each line of words in its rows (Chart's grid aside; a menu's shown choice is the menu's)
// and each control that takes the focus, against the box's inside; a line lying on another row; whether the box scrolls sideways.
const NARROW = `(() => { const d = document.getElementById('block-dialog'); d.scrollLeft = 0;
  const b = d.getBoundingClientRect(), L = b.left + d.clientLeft, R = L + d.clientWidth, x = (v) => Math.round(v - b.left);
  const tag = (e) => e.tagName.toLowerCase() + [...e.classList].slice(0, 2).map((c) => '.' + c).join('');
  const rows = [...d.querySelectorAll(':scope > .dl-row, :scope > .dl-say')].filter((r) => r.getClientRects().length);
  const past = [], over = []; let lines = 0, controls = 0;
  for (const r of rows) {
    if (r.matches('.dl-grid')) continue;
    const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      const e = t.parentElement;
      if (!t.data.trim() || e.closest('.dl-sel-text, select, option') || !e.getClientRects().length) continue;
      const g = document.createRange(); g.selectNodeContents(t);
      for (const q of g.getClientRects()) {
        if (q.width < 1) continue;
        lines++;
        const say = tag(e) + ' "' + t.data.trim().slice(0, 24) + '" [' + x(q.left) + '..' + x(q.right) + ']';
        if (q.left < L - 0.5 || q.right > R + 0.5) past.push(say);
        for (const o of rows) { if (o === r) continue; const p = o.getBoundingClientRect(); if (q.left < p.right - 1 && q.right > p.left + 1 && q.top < p.bottom - 1 && q.bottom > p.top + 1) { over.push(say + ' on ' + tag(o)); break; } }
      }
    }
  }
  for (const e of d.querySelectorAll('button, input, select, textarea, [tabindex]')) {
    if (e.closest('.dl-grid, .dl-tabs') || e.tabIndex < 0 || !e.getClientRects().length) continue;
    const q = (e.closest('.dl-select') || e).getBoundingClientRect(); controls++;
    if (q.left < L - 0.5 || q.right > R + 0.5) past.push(tag(e) + ' ' + (e.getAttribute('aria-label') || e.textContent.trim().slice(0, 24)) + ' [' + x(q.left) + '..' + x(q.right) + ']');
  }
  return JSON.stringify({ box: [x(L), x(R)], lines, controls, past, over, side: d.scrollWidth > d.clientWidth + 1 }); })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add, capture = () => {} }) => {
  const read = (js) => evalJs(S, js);
  const inWin = (b, v) => !!b && b[0] >= -0.5 && b[1] >= -0.5 && b[2] <= v[0] + 0.5 && b[3] <= v[1] + 0.5;
  const whole = (f, R) => !!f && f[0] >= Math.max(R.vis[0], 0) - 0.5 && f[1] >= Math.max(R.vis[1], 0) - 0.5 && f[2] <= Math.min(R.vis[2], R.view[0]) + 0.5 && f[3] <= Math.min(R.vis[3], R.view[1]) + 0.5;
  const esc = async () => { if (read(`!document.getElementById('block-dialog').hidden`)) { browser(S, 'press', 'Escape'); await pause(250); } };
  const fit = [], low = [], names = [], menus = [];
  let opened = 0, stops = 0, words = 0;
  // A clean editor at w by h with a blank section for each kind, its block new in it: { kind: [section, block] }.
  const start = async (w, h) => {
    viewport(S, w, h);
    cleanStart(S, BASE);
    read(`(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
    await pause(600);
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    await pause(200);
    return read(`(() => { const out = {}; for (const k of ${JSON.stringify(KINDS)}) { try { const sid = fe.addSection(); fe.addBlock(sid, k, true); const b = fe.model.sections.find((x) => x.id === sid)?.blocks.at(-1); out[k] = b ? [sid, b.id] : null; } catch (e) { out[k] = null; } } return JSON.stringify(out); })()`);
  };
  // Selects the block and presses its toolbar's Edit; the open dialog's READ.
  const open = async (id) => {
    await esc();
    read(`(() => { fe.select(${JSON.stringify(id[0])}, ${JSON.stringify(id[1])}); return 1; })()`); await pause(300);
    read(`(() => { document.getElementById('site-frame').contentDocument.querySelector('[data-block-id="${id[1]}"]')?.scrollIntoView({ block: 'center' }); return 1; })()`); await pause(300);
    try { browser(S, 'click', '#block-toolbar [data-tb="edit"]'); } catch { read(`(() => { document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); return 1; })()`); }
    await pause(500);
    // At 390 the toolbar can still be moving after the canvas scrolled, so a press may miss it: Edit once more by script.
    if (!read(READ).open) { read(`(() => { fe.select(${JSON.stringify(id[0])}, ${JSON.stringify(id[1])}); return 1; })()`); await pause(400); read(`(() => { document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); return 1; })()`); await pause(500); }
    return read(READ);
  };
  for (const [w, h] of SIZES) {
    const ids = await start(w, h);
    for (const k of KINDS) {
      const id = ids[k];
      if (!id) { fit.push(`${k} ${w}x${h}: not added`); continue; }
      const O = await open(id);
      if (!O.open || O.bid !== id[1]) { fit.push(`${k} ${w}x${h}: ${JSON.stringify(O)}`); continue; }
      opened++;
      if (!inWin(O.box, O.view) || !O.head || (O.takes && !O.focus)) fit.push(`${k} ${w}x${h} open: ${JSON.stringify(O)}`);
      if (w === 1440) capture(`dialog-${k.replace(/\W+/g, '')}-${w}`); else if (w === 390 || w === 720) capture(`dialog-${k.replace(/\W+/g, '')}-${w}`);
      const tabs = read(`JSON.stringify([...document.querySelectorAll('#block-dialog [data-dl-tab]')].map((t) => t.dataset.dlTab))`);
      for (const tab of tabs.length ? tabs : [null]) {
        if (tab) { read(`(() => { document.querySelector('#block-dialog [data-dl-tab="${tab}"]').click(); return 1; })()`); await pause(300); }
        // From its first control (the tabs come before it in the Tab order; a tab is a stop of its own on the way back).
        read(`(() => { const d = document.getElementById('block-dialog'), all = ${TABBABLE}; (all.find((e) => !e.matches('.dl-tab')) || all[0])?.focus(); return 1; })()`); await pause(150);
        for (let n = 0; n < 12; n++) {
          if (n) { browser(S, 'press', 'Tab'); await pause(120); }
          const R = read(READ);
          if (!R.open || !R.focus) break; // the walk left the dialog (it holds no focus trap: a press beside it closes it)
          stops++;
          if (!inWin(R.box, R.view) || !whole(R.focus.box, R)) fit.push(`${k}${tab ? `/${tab}` : ''} ${w}x${h} stop ${n}: ${JSON.stringify(R)}`);
        }
        if (w === 1440) {
          const W = read(WORDS);
          words += W.words.length;
          for (const x of W.words) if (x.ratio < 4.5) low.push(`${k}${tab ? `/${tab}` : ''} "${x.text}" ${x.fg} ${x.ratio}`);
          for (const m of W.menus) { menus.push(`${k}: ${m.name}`); if (!m.label || m.name !== m.label || m.name === m.shown || m.value !== m.shown) names.push(`${k}${tab ? `/${tab}` : ''} ${JSON.stringify(m)}`); }
          if (k === 'Chart' && tab === 'Data') capture('dialog-Chart-Data-1440-words');
        }
      }
      await esc();
    }
  }
  add('scout16 the nine older block dialogs (Calendar, Chart, Page Link, Tag Cloud, RSS, Instagram, Flickr, SoundCloud, Bandsintown) at 390 by 844, 720 by 450, 768 by 1024, 1024 by 768 and 1440 by 900: each opens from Edit inside the window, its title on screen, the focus in it where it has a control that takes it, and on each tab a real Tab walk from its first control keeps every focused control whole inside the box, clear of its title and tabs',
    opened === KINDS.length * SIZES.length && stops >= 100 && !fit.length, `${opened} of ${KINDS.length * SIZES.length} opened, ${stops} stops; ${fit.slice(0, 6).join(' | ').slice(0, 1800)}`);
  add('scout16 the nine older block dialogs at 1440, every tab: every word shown reads 4.5:1 or more on its ground (the off tabs, help lines and Chart\'s totals line were #797979 and #767676 on #f6f6f6, 4.03:1 and 4.20:1; rows faded under 0005 and disabled controls aside)',
    words >= 100 && !low.length, `${words} words; ${low.slice(0, 12).join(' | ')}`);
  add('scout16 the nine older block dialogs at 1440, every tab: each menu is named by the label row over it (Chart Type, Aspect Ratio), not by its choice ("Bar Chart", "1:1 Square"), and still shows and holds that choice as its value',
    menus.length >= 8 && ['Chart: Chart Type', 'Instagram: Aspect Ratio', 'Flickr: Aspect Ratio'].every((m) => menus.includes(m)) && !names.length, `${menus.length} menus: ${menus.join(', ')}; ${names.slice(0, 8).join(' | ')}`);
  // Scout 17: the words wrap inside a narrow box.
  const cut = [], side = [], sideOk = [];
  let walked = 0, lines = 0, controls = 0;
  for (const [w, h] of [[390, 844], [320, 640]]) {
    const ids = await start(w, h);
    for (const k of KINDS) {
      const id = ids[k];
      if (!id) { cut.push(`${k} ${w}: not added`); continue; }
      const O = await open(id);
      if (!O.open || O.bid !== id[1]) { cut.push(`${k} ${w}: not open`); continue; }
      const tabs = read(`JSON.stringify([...document.querySelectorAll('#block-dialog [data-dl-tab]')].map((t) => t.dataset.dlTab))`);
      for (const tab of tabs.length ? tabs : [null]) {
        if (tab) { read(`(() => { document.querySelector('#block-dialog [data-dl-tab="${tab}"]').click(); return 1; })()`); await pause(300); }
        const N = read(NARROW), at = `${k}${tab ? `/${tab}` : ''} ${w}`;
        walked++; lines += N.lines; controls += N.controls;
        if (N.past.length || N.over.length) cut.push(`${at} box ${N.box.join('..')}: ${[...N.past, ...N.over].slice(0, 3).join('; ')}`);
        if (N.side) (k === 'Chart' && tab === 'Data' ? sideOk : side).push(at);
        if (['Chart', 'Page Link', 'SoundCloud', 'Instagram'].includes(k) && (!tab || tab === tabs[0])) capture(`dialog-narrow-${k.replace(/\W+/g, '')}-${w}`);
      }
      await esc();
    }
  }
  add('scout17 the nine older block dialogs at 390 by 844 and 320 by 640, every tab: the words wrap inside the box (WCAG 1.4.10): no line of words and no control (Page Link\'s page rows too) ends past its inside, no line lies on another row, and only Chart\'s Data tab, for its grid, scrolls the box sideways (before, help lines, notices, the Flip X And Y Axes label and Page Link\'s rows ran up to 251 px past it)',
    walked === 26 && lines >= 150 && controls >= 40 && !cut.length && !side.length, `${walked} tabs, ${lines} lines, ${controls} controls; sideways: ${sideOk.join(', ') || 'none'}${side.length ? `; also sideways: ${side.join(', ')}` : ''}; ${cut.slice(0, 6).join(' | ').slice(0, 1800)}`);
  // Chart's Update asks Are You Sure? in a box 350 wide by its read (CAP-T12CHARTCONFIRM.json). At 320 it ran 31 px past each
  // side of the dialog, off the window, its words and buttons cut. Now it is the dialog less 8 a side when that is narrower.
  const ask = [], seenAsk = [];
  for (const [w, h] of [[390, 844], [320, 640], [1440, 900]]) {
    const ids = await start(w, h), id = ids.Chart;
    const O = id && await open(id);
    if (!O?.open) { ask.push(`${w}: Chart not open`); continue; }
    read(`(() => { const d = document.getElementById('block-dialog'); d.querySelector('[data-dl-tab="Import / Export"]').click(); return 1; })()`); await pause(300);
    read(`(() => { const d = document.getElementById('block-dialog'), t = d.querySelector('textarea[data-dl-area]'); t.value += '\\nEf,40'; t.dispatchEvent(new Event('input', { bubbles: true })); d.querySelector('[data-dl-action="csv"]').scrollIntoView({ block: 'center' }); return 1; })()`); await pause(300);
    try { browser(S, 'click', '#block-dialog [data-dl-action="csv"]'); } catch { read(`(() => { document.querySelector('#block-dialog [data-dl-action="csv"]').click(); return 1; })()`); }
    await pause(300);
    // The box against the window and the dialog; each line of its words inside it and above the buttons; each button whole in
    // the window and the thing a press at its middle lands on; then two real Tabs, where the focus is after each.
    const BOX = `(() => { const d = document.getElementById('block-dialog'), box = d.querySelector('.dl-confirm');
      if (!box) return JSON.stringify(null);
      const R = (q) => [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v * 10) / 10), b = box.getBoundingClientRect(), D = d.getBoundingClientRect();
      const btns = [...box.querySelectorAll('[data-dl-confirm]')], top = Math.min(...btns.map((e) => e.getBoundingClientRect().top));
      const cut = [];
      for (const e of box.querySelectorAll('.dl-confirm-title, .dl-confirm-text, button')) { const g = document.createRange(); g.selectNodeContents(e);
        for (const q of g.getClientRects()) if (q.width >= 1 && (q.left < Math.max(b.left, 0) - 0.5 || q.right > Math.min(b.right, innerWidth) + 0.5 || (!e.matches('button') && q.bottom > top + 0.5))) cut.push(e.textContent.trim().slice(0, 20) + ' ' + R(q).join(',')); }
      const hit = btns.map((e) => { const q = e.getBoundingClientRect(), on = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        return { name: e.textContent.trim(), box: R(q), whole: q.left >= -0.5 && q.top >= -0.5 && q.right <= innerWidth + 0.5 && q.bottom <= innerHeight + 0.5 && q.width >= 44, hit: on === e || e.contains(on) }; });
      return JSON.stringify({ view: [innerWidth, innerHeight], box: R(b), size: [b.width, b.height], dialog: R(D), focus: document.activeElement.dataset.dlConfirm ?? null, cut, hit }); })()`;
    const A = read(BOX);
    if (!A) { ask.push(`${w}: no Are You Sure?`); continue; }
    const tabs = [];
    for (let n = 0; n < 2; n++) { browser(S, 'press', 'Tab'); await pause(150); tabs.push(read(`document.activeElement.dataset.dlConfirm ?? document.activeElement.tagName`)); }
    const inside = A.box[0] >= -0.5 && A.box[1] >= -0.5 && A.box[2] <= A.view[0] + 0.5 && A.box[3] <= A.view[1] + 0.5 && A.box[0] >= A.dialog[0] - 0.5 && A.box[2] <= A.dialog[2] + 0.5;
    const ok = inside && !A.cut.length && A.hit.length === 2 && A.hit.every((x) => x.whole && x.hit) && A.focus === 'ok' && tabs.join() === 'cancel,ok' && (w !== 1440 || A.size.join() === '350,138');
    seenAsk.push(`${w}: box ${A.box.join(',')} ${A.size.join('x')} in dialog ${A.dialog[0]}..${A.dialog[2]}, tabs ${tabs.join('>')}`);
    if (!ok) ask.push(`${w}: ${JSON.stringify({ ...A, tabs })}`);
    capture(`dialog-Chart-confirm-${w}`);
    read(`(() => { document.querySelector('#block-dialog [data-dl-confirm="cancel"]')?.click(); return 1; })()`); await pause(200);
    await esc();
  }
  add('scout18 Chart\'s Update at 390 by 844 and 320 by 640: Are You Sure? sits inside the window and the dialog, every word of it whole and above its buttons, Cancel and Confirm each whole in the window and pressed where they show, Confirm focused and a real Tab goes to Cancel and back to Confirm; at 1440 by 900 it is still the read 350 by 138 (before, it stayed 350 wide and ran 31 px past each side of the dialog at 320, off the window)',
    seenAsk.length === 3 && !ask.length, `${seenAsk.join(' | ')}; ${ask.slice(0, 3).join(' | ').slice(0, 1800)}`);
  viewport(S, 1600, 1000);
};
