// Scout 8 (2026-12-11, main 7899bac6) on the published Contact page, page.html?page=contact, at 1440 by 900 and at 390
// by 844, by real Tab, Enter and Escape presses and a real pointer press. Each row marked (main: fails) failed on main.
//   slice 1  the Contact form's button reads "Send", not "SendSend" (main: fails). The importer read the oracle button's
//            textContent, which holds the label twice; it now reads it once (scripts/lib/label-once.mjs), checked here on
//            a doubled button.
//   slice 2  Send with the fields empty, at rest or while the page still glides to Send: the first field held back takes
//            the focus and is scrolled into the window, its line under it, nothing over it (main: fails mid-glide, the
//            glide wins and First Name stays above the window, 601 px at 390 and 506 at 1440 in the scout's walk). Asked
//            for less motion, it is there at once (form-errors.js).
//   slice 3  at 390, Enter on Open Menu opens a panel over the whole window in the first section's background: nothing of
//            the page shows through, every row is at least 44 tall and reachable, the links read at 4.5:1 (main: fails).
//            Tab stays inside, Escape gives the focus back to the button (kept). The same on a Black first section, as
//            Dark Mode switches a section's theme. At 1440 the header stays a row over the page, no panel.
//   slice 4  a field focused by Tab has a 2px ring in the text colour, 3:1 or more on its section, outside the accent
//            edge, which stays (main: fails, the 1.6:1 accent alone); a checkbox too. A pointer press on a checkbox shows
//            the accent alone, as the oracle. The ring is not clipped and nothing covers the field. On Dark too (390).
// Ours, not read on the oracle: parity/items.json P7 (the panel) and T9 (the ring, WCAG 2.4.7/1.4.11).
import { BASE } from '../../lib/base.mjs';
import { cdp } from '../../lib/cmux.mjs';
import { LABEL_ONCE } from '../../lib/label-once.mjs';

const J = JSON.stringify;
// Colour helpers for the page: rgb() or color(srgb …) to { r, g, b, a }, and the WCAG contrast of two colours.
const LIB = `const rgb = (c) => { const s = String(c), m = (s.match(/[\\d.]+/g) || []).map(Number); if (s.startsWith('color(')) return { r: m[0] * 255, g: m[1] * 255, b: m[2] * 255, a: m[3] ?? 1 }; return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return Math.round(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)) * 100) / 100; };
  const box = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v)); };
  const bgOf = (sec) => getComputedStyle(sec.querySelector(':scope > .section-background') || sec).backgroundColor;
  const top = (e) => { const q = e.getBoundingClientRect(), hit = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2); return !!hit && (hit === e || e.contains(hit)); };`;

// The focused element: what it is, where, its edge and ring, against its section.
const FOCUS = `(() => { ${LIB}
  const a = document.activeElement, sec = a?.closest?.('.page-section'), cs = a && getComputedStyle(a);
  if (!a || a === document.body) return JSON.stringify({ tag: 'BODY' });
  const probe = document.createElement('i'); probe.style.color = 'var(--form-ring)'; (sec || document.body).append(probe); const ring = getComputedStyle(probe).color; probe.remove();
  const inForm = !!a.closest('.fe-form'), q = a.getBoundingClientRect(), pad = (parseFloat(cs.outlineOffset) || 0) + (parseFloat(cs.outlineWidth) || 0);
  // Every ancestor that clips: the ring's box (the field and its outline) must stay inside it.
  const clips = []; for (let p = a.parentElement; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX !== 'visible' || s.overflowY !== 'visible' || s.clipPath !== 'none') { const r = p.getBoundingClientRect(); if (q.left - pad < r.left - 0.5 || q.right + pad > r.right + 0.5 || q.top - pad < r.top - 0.5 || q.bottom + pad > r.bottom + 0.5) clips.push(p.className || p.tagName); } }
  const line = (a.getAttribute('aria-describedby') || '').split(' ').filter(Boolean).map((id) => document.getElementById(id)).filter((l) => l?.classList.contains('form-error')).pop();
  return JSON.stringify({ tag: a.tagName, type: a.type || '', name: a.name || a.getAttribute('aria-label') || '', inForm, inHeader: !!a.closest('#header'), burger: a.classList.contains('header-burger'),
    first: inForm && a === a.closest('form').querySelector('input, select, textarea'), invalid: a.getAttribute('aria-invalid'), visible: a.matches(':focus-visible'),
    box: box(a), win: [innerWidth, innerHeight], line: line ? box(line) : null, lineText: line?.textContent || '', onTop: top(a),
    outline: [cs.outlineStyle, cs.outlineWidth, cs.outlineOffset, cs.outlineColor], shadow: cs.boxShadow, border: cs.borderTopColor, ring,
    sectionBg: sec ? bgOf(sec) : null, ringRatio: sec && cs.outlineStyle !== 'none' ? ratio(cs.outlineColor, bgOf(sec)) : null, clips }); })()`;

// The header and its open menu: the panel's place and background, each row, what a press at points over the window reaches.
const MENU = `(() => { ${LIB}
  const h = document.getElementById('header'), b = h.querySelector('.header-burger'), cs = getComputedStyle(h);
  const first = [...document.querySelectorAll('main#page .page-section')].find((s) => s.getClientRects().length);
  const rows = [...h.querySelectorAll('.header-nav a, .header-actions a')].filter((e) => e.getClientRects().length).map((e) => ({ name: e.textContent.trim(), box: box(e), onTop: top(e), ratio: ratio(getComputedStyle(e).color, cs.backgroundColor) }));
  const pts = []; for (let i = 1; i < 6; i++) for (let k = 1; k < 10; k++) { const x = innerWidth * i / 6, y = innerHeight * k / 10, hit = document.elementFromPoint(x, y); if (!hit || !h.contains(hit)) pts.push([Math.round(x), Math.round(y), hit?.tagName]); }
  const a = document.activeElement;
  return JSON.stringify({ open: h.classList.contains('is-menu-open'), collapsed: h.classList.contains('is-collapsed'), expanded: b?.getAttribute('aria-expanded'), label: b?.getAttribute('aria-label'),
    burgerShown: !!b && getComputedStyle(b).display !== 'none', burgerOnTop: !!b && b.getClientRects().length > 0 && top(b), position: cs.position, box: box(h), win: [innerWidth, innerHeight], bg: cs.backgroundColor,
    firstBg: first ? bgOf(first) : null, theme: h.dataset.sectionTheme, rows, pageShows: pts, navShown: [...h.querySelectorAll('.header-nav a')].filter((e) => e.getClientRects().length).length,
    focus: a === b ? 'burger' : h.contains(a) ? 'menu:' + a.textContent.trim() : a?.tagName, locked: document.documentElement.style.overflow === 'hidden' }); })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, add }) => {
  const act = (...a) => { try { browser(S, ...a); } catch {} }; // a missing control is a red row, not a stopped check
  const key = async (k, ms = 120) => { act('press', k); await pause(ms); };
  const open = async (w, h) => {
    viewport(S, w, h);
    goto(S, `${BASE}/page.html?page=contact`);
    waitFor(S, `(() => document.documentElement.dataset.rendered === 'true' && !!document.querySelector('.fe-form .form-submit'))()`, 20);
    await pause(700);
    evalJs(S, `(() => { document.activeElement?.blur?.(); window.scrollTo({ top: 0, behavior: 'instant' }); return 1; })()`);
  };
  const read = () => evalJs(S, FOCUS);
  // Real Tab presses from where the focus is until ok(focus) holds, at most n.
  const tabTo = async (ok, n = 40) => { let f = read(); for (let i = 0; i < n && !ok(f); i++) { await key('Tab', 80); f = read(); } return f; };
  const inWin = (b, win) => !!b && b[1] >= 0 && b[3] <= win[1] && b[0] >= 0 && b[2] <= win[0];
  const meet = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  // Dark Mode switches a section and the header by their data-section-theme (ss-dark-mode.js); this does the same.
  const darken = (t) => evalJs(S, `(() => { const s = [...document.querySelectorAll('main#page .page-section')].find((x) => x.getClientRects().length); for (const e of [s, document.getElementById('header')]) e.setAttribute('data-section-theme', ${J(t)}); return 1; })()`);

  // Slice 1, the importer: a button that holds its label twice is read once.
  const once = evalJs(S, `(() => { const d = document.createElement('div'); d.innerHTML = '<button type="submit"><span class="form-submit-button-state"><span>Send</span><span aria-hidden="true">Send</span></span></button><button> Sign Up </button>';
    const [a, b] = d.querySelectorAll('button'); return JSON.stringify([a.textContent, (${LABEL_ONCE})(a), (${LABEL_ONCE})(b), (${LABEL_ONCE})(null)]); })()`);
  add('contact scout 8: slice 1, the importer reads a button that holds its label twice ("SendSend") once: Send; Sign Up stays Sign Up',
    J(once) === J(['SendSend', 'Send', 'Sign Up', '']), J(once));

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const N = `contact scout 8 ${w}`;
    await open(w, h);

    // Slice 1: the published button.
    const label = evalJs(S, `(() => JSON.stringify(document.querySelector('.fe-form .form-submit').textContent.trim()))()`);
    add(`${N}: slice 1, the Contact form's button reads Send, once`, label === 'Send', J(label));

    // Slice 4: Tab from the top of the page to the form's first field, then on to a checkbox.
    const field = await tabTo((f) => f.inForm);
    add(`${N}: slice 4, a field focused by Tab has a 2px ring in the text colour outside its edge, 3:1 or more on its section`,
      field.inForm && field.visible && field.outline[0] === 'solid' && field.outline[1] === '2px' && parseFloat(field.outline[2]) >= 1 && field.ringRatio >= 3, J(field));
    add(`${N}: slice 4, the field keeps the accent edge under the ring, the ring is not clipped and nothing covers the field`,
      field.inForm && field.border === field.ring && !field.clips.length && field.onTop && inWin(field.box, field.win), J({ border: field.border, ring: field.ring, clips: field.clips, onTop: field.onTop, box: field.box }));
    await tabTo((f) => f.type === 'checkbox', 12); await pause(300); // past the circle's .2s colour change
    const check = read();
    add(`${N}: slice 4, a checkbox focused by Tab has a 2px ring in the text colour outside its accent circle`,
      check.type === 'checkbox' && check.visible && /\b2px\b/.test(check.shadow) && check.outline[3] === check.ring && check.onTop, J({ type: check.type, shadow: check.shadow, outline: check.outline, ring: check.ring }));
    // A pointer press on the last checkbox: the oracle's accent circle alone (a text field shows the ring on a press too:
    // the browser counts a text field's focus as :focus-visible however it came).
    const sel = `[...document.querySelectorAll('.fe-form input[type=checkbox]')].pop()`;
    evalJs(S, `(() => { ${sel}.scrollIntoView({ block: 'center', behavior: 'instant' }); return 1; })()`); await pause(150);
    const at = evalJs(S, `(() => { const q = ${sel}.getBoundingClientRect(); return JSON.stringify([q.left + q.width / 2, q.top + q.height / 2]); })()`);
    mouse(S, 'move', at[0], at[1]); mouse(S, 'down', at[0], at[1], { buttons: 1 }); mouse(S, 'up', at[0], at[1]); await pause(350);
    const pressed = read();
    add(`${N}: slice 4, a checkbox focused by a press shows the accent circle alone, as the oracle`,
      pressed.type === 'checkbox' && !pressed.visible && pressed.shadow === 'none' && pressed.outline[3] === pressed.ring, J({ type: pressed.type, visible: pressed.visible, shadow: pressed.shadow, outline: pressed.outline }));

    // Slice 2: Enter on Send with every field empty, from rest at the bottom of the page and while the page still glides
    // down to Send (the page's smooth scroll, as after a link to it or a press that scrolls it into view: the scout's
    // case, where the glide won over the focus and First Name stayed far above the window).
    for (const glide of [false, true]) {
      await open(w, h);
      evalJs(S, `(() => { const b = document.querySelector('.fe-form .form-submit'); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'end', behavior: ${glide ? "'smooth'" : "'instant'"} }); return 1; })()`);
      await pause(glide ? 60 : 200);
      const before = evalJs(S, `(() => JSON.stringify({ y: Math.round(scrollY), send: document.activeElement.classList.contains('form-submit') }))()`);
      await key('Enter', 1600);
      const sent = read();
      const G = glide ? ', pressed while the page still glides to Send' : '';
      add(`${N}: slice 2, Send with the fields empty${G}: the first field held back has the focus, inside the window with its line under it`,
        before.send && sent.first && sent.invalid === 'true' && inWin(sent.box, sent.win) && inWin(sent.line, sent.win) && sent.line[1] >= sent.box[3] - 1, J({ before, sent: { tag: sent.tag, first: sent.first, invalid: sent.invalid, box: sent.box, line: sent.line, lineText: sent.lineText, win: sent.win } }));
      add(`${N}: slice 2, nothing covers the focused field${G}`, sent.first && sent.onTop, J({ onTop: sent.onTop, box: sent.box }));
    }
    // Less motion: the same Send from the bottom of the page, read two frames later: already there.
    const still = JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-reduced-motion', value: 'reduce' }], js: `(async () => { const f = document.querySelector('form.fe-form'), b = f.querySelector('.form-submit');
      document.activeElement?.blur?.(); b.scrollIntoView({ block: 'end', behavior: 'instant' }); await new Promise((r) => setTimeout(r, 100)); const was = Math.round(scrollY);
      f.requestSubmit(b); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const a = document.activeElement, q = a.getBoundingClientRect();
      return JSON.stringify({ reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, was, now: Math.round(scrollY), first: a === f.querySelector('input'), box: [q.left, q.top, q.right, q.bottom].map(Math.round), win: [innerWidth, innerHeight] }); })()` }) || '{}');
    add(`${N}: slice 2, asked for less motion the first field held back is in the window at once, no glide`,
      still.reduce && still.first && inWin(still.box, still.win), J(still));

    // Slice 3: the menu.
    await open(w, h);
    if (w > 800) {
      const m = evalJs(S, MENU);
      add(`${N}: slice 3, at 1440 the header stays a row over the first section: no menu button, no panel, its links shown`,
        !m.collapsed && !m.burgerShown && !m.open && m.position === 'absolute' && rgbaZero(m.bg) && m.navShown > 0, J({ collapsed: m.collapsed, burger: m.burgerShown, position: m.position, bg: m.bg, nav: m.navShown }));
      continue;
    }
    for (const dark of [false, true]) {
      const D = dark ? `${N} dark` : N;
      if (dark) { await open(w, h); darken('black'); await pause(200); }
      // Tab to Open Menu, Enter.
      let f = read();
      for (let i = 0; i < 15 && !f.burger; i++) { await key('Tab', 80); f = read(); }
      await key('Enter', 600);
      const m = evalJs(S, MENU);
      const pairs = m.rows.flatMap((a, i) => m.rows.slice(i + 1).filter((b) => meet(a.box, b.box)).map((b) => `${a.name}/${b.name}`));
      add(`${D}: slice 3, Enter on Open Menu opens a panel over the whole window, in the first section's background, opaque`,
        f.burger && m.open && m.position === 'fixed' && J(m.box) === J([0, 0, m.win[0], m.win[1]]) && m.bg === m.firstBg && /^rgb\(/.test(m.bg) && (!dark || m.theme === 'black'),
        J({ burger: f.burger, open: m.open, position: m.position, box: m.box, win: m.win, bg: m.bg, firstBg: m.firstBg, theme: m.theme }));
      add(`${D}: slice 3, nothing of the page shows over or through the open menu`, m.open && !m.pageShows.length, J(m.pageShows));
      add(`${D}: slice 3, every row of the open menu is at least 44 tall, none meets another, each reachable by a press`,
        m.rows.length >= 4 && m.rows.every((r) => r.box[3] - r.box[1] >= 44 && r.onTop) && !pairs.length && m.burgerOnTop, J({ rows: m.rows, pairs, burgerOnTop: m.burgerOnTop }));
      add(`${D}: slice 3, the open menu's links read at 4.5:1 or more on its background`, m.rows.length >= 4 && m.rows.every((r) => r.ratio >= 4.5), J(m.rows.map((r) => [r.name, r.ratio])));
      // Focus: on the first link; Tab and Shift+Tab stay inside; Escape gives it back to the button and closes.
      const seen = [m.focus];
      for (let i = 0; i < m.rows.length + 2; i++) { await key('Tab', 80); seen.push(evalJs(S, MENU).focus); }
      await key('Shift+Tab', 80); seen.push(evalJs(S, MENU).focus);
      add(`${D}: slice 3, the open menu takes the focus on its first link, and Tab and Shift+Tab go round inside it`,
        m.focus === `menu:${m.rows[0]?.name}` && seen.every((s) => s === 'burger' || String(s).startsWith('menu:')), J(seen));
      await key('Escape', 300);
      const shut = evalJs(S, MENU);
      add(`${D}: slice 3, Escape closes the menu, gives the focus back to Open Menu and lets the page go`,
        !shut.open && shut.focus === 'burger' && shut.expanded === 'false' && shut.position !== 'fixed' && !shut.locked, J({ open: shut.open, focus: shut.focus, expanded: shut.expanded, position: shut.position, locked: shut.locked }));
    }

    // Slice 4 on a dark section (390): the ring in the section's text colour still reads at 3:1.
    await open(w, h); darken('dark'); await pause(200);
    const df = await tabTo((x) => x.inForm);
    add(`${N} dark: slice 4, on a dark section a field focused by Tab has its 2px ring at 3:1 or more, the accent edge kept`,
      df.inForm && df.visible && df.outline[0] === 'solid' && df.outline[1] === '2px' && df.ringRatio >= 3 && df.border === df.ring && !df.clips.length && df.onTop, J(df));
  }
};
const rgbaZero = (c) => /^rgba\(0, 0, 0, 0\)$|^transparent$/.test(String(c));
