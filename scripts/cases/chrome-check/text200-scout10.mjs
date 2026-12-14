// Scout 10 (2026-12-12, main 5ed44bc3), slice 11: the published pages with a reader's 200 % text, at 320 by 640 and 390 by
// 844, with and without the WCAG 1.4.12 text spacing (line height 1.5, letter .12em, word .16em, paragraphs 2em after).
// 200 % text is the root font size at 32 px, as Chrome's own font-size setting at 32 sets it (the site's sizes are rem).
// Nothing may scroll sideways (WCAG 1.4.10): the page as wide as the window, the phone header's menu button and every
// heading '#' (heading-links.js) inside it. On main the header's title never wrapped and pushed the menu button out
// (333 in 320; with spacing 412 and 438), and a '#' with no room hung past the edge (About at 390: 425).
// Scout 12 (2026-12-12, main 776727c8), slice 4: with spacing, every published form's labels and each '(required)' sit
// inside the window and inside every box around them that hides overflow. On main Name's 'Last Name (required)' kept its
// half of the row, and '(required)' ran past the field into the form's grid, which cuts it (Contact at 390: 217 to 413).
// Scout 14 (2026-12-13, main 59fa42d0), slice 3: a published Quote's words and source grow with a reader's text as a
// paragraph does. On main they were px (24.4 and 16) and stayed so at root 32, while paragraphs, Accordion and Form grew.
// At 390 by 844, a new Quote alone in a section, read at root 16 and root 32: each at least 1.5 times its size, inside the
// window and inside every box round it that hides overflow, and nothing scrolls sideways.
// Scout 17 (2026-12-13, main 982e9e1e), slice 5: every published heading '#' (Copy link) is the top element at its centre,
// so a press lands on it and copies the link. On main a later block whose grid area takes in the heading's last line
// painted over it: the demo at 768 (3 of 8, '24 columns and two gutter tracks' under its paragraph) and About at 320 and
// at root 32 ('Chase Nevins-Agaro' under 'Co-founder, Chief Strategy Officer'); a real press there copied nothing.
// Slice 6: Page Not Found at 320 with root 32: its Search the site box ran 45 px past the window (19 to 365 in 320).
// Phone room (2026-12-13, main 548061ff): on a published phone page no block's words lie on another block's words. The
// stored phone layouts let a block start inside the rows of the one above it; when the upper one's words wrap, its rows
// grow but the lower one stays on its row. On main About's 'Chase Nevins-Agaro' lay 18 px into 'Co-founder, Chief
// Strategy Officer' at 320, and at root 32 both names lay 14 to 21 px into their lines at 320 and 390.
// Word room (2026-12-14, main fa656f5d): the same on a computer, at every width (word-room.js, docs/decisions/0010). On
// main the demo's headings lay on their paragraphs at 768 (44, 44, 28 px), 1024 (45, 52) and 1280 (34, 61), About's names
// on their titles at 768 (3 px), and at root 32 both pages at 768, 1024, 1280 and 1440 (up to 64 px).
// Header room (2026-12-14, scout 18 on main 551cd371, slice 1): a reader's text size set while the page is open fires no
// resize. At 320 and 360 with root 32 the phone header's title wraps to two lines, but the first section kept the padding
// of the one-line header (render.js HEADER_SCRIPT padded it on load, resize and fonts only), so the title's second line lay
// on the first heading: About by 52 px, Home by 44 and the demo by 14 at 320. The padding now follows the header's height.
import { BASE } from '../../lib/base.mjs';

const PAGES = ['', 'about', 'contact', 'services'];
const SPACING = "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }";
const QUOTE = `(() => { const blk = document.getElementById('block-qt14'), q = blk?.querySelector('blockquote'), src = blk?.querySelector('.source');
  if (!q || !src) return JSON.stringify(null);
  const W = document.documentElement.clientWidth, cut = (e) => { const r = e.getBoundingClientRect(); if (r.left < -0.5 || r.right > W + 0.5) return true;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p), o = p.getBoundingClientRect();
      if ((/hidden|clip|auto|scroll/.test(s.overflowX) || /hidden|clip|auto|scroll/.test(s.overflowY)) && (r.left < o.left - 0.5 || r.right > o.right + 0.5 || r.top < o.top - 0.5 || r.bottom > o.bottom + 0.5)) return true; } return false; };
  return JSON.stringify({ W, sw: document.documentElement.scrollWidth, root: getComputedStyle(document.documentElement).fontSize, quote: parseFloat(getComputedStyle(q).fontSize), source: parseFloat(getComputedStyle(src).fontSize),
    h: Math.round(blk.getBoundingClientRect().height), cut: [q, src].filter(cut).map((e) => e.tagName + ' ' + Math.round(e.getBoundingClientRect().bottom)) }); })()`;
const READ = `(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => {
  const W = document.documentElement.clientWidth, past = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > W + 0.5 || r.left < -0.5); };
  const burger = document.querySelector('.header-burger');
  // A form's label, legend, caption or '(required)', past the window or past an ancestor that hides overflow.
  const labels = [...document.querySelectorAll('main .fe-form :is(label.title, label.caption, legend, .caption-row, .req)')].filter((e) => e.getClientRects().length);
  const cut = (e) => { const r = e.getBoundingClientRect(); if (r.left < -0.5 || r.right > W + 0.5) return true;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p), q = p.getBoundingClientRect();
      if (/hidden|clip|auto|scroll/.test(s.overflowX) && (r.left < q.left - 0.5 || r.right > q.right + 0.5)) return true; } return false; };
  done(JSON.stringify({ W, sw: document.documentElement.scrollWidth, collapsed: !!document.querySelector('.site-header.is-collapsed'),
    burger: burger && getComputedStyle(burger).display !== 'none' ? Math.round(burger.getBoundingClientRect().right) : null,
    hashes: document.querySelectorAll('.fe-hlink').length, forms: document.querySelectorAll('main .fe-form').length, labels: labels.length, reqs: labels.filter((e) => e.matches('.req')).length,
    cut: labels.filter(cut).map((e) => e.className + ' "' + e.textContent.trim().slice(0, 24) + '" ' + Math.round(e.getBoundingClientRect().left) + '..' + Math.round(e.getBoundingClientRect().right)), past: [...document.querySelectorAll('.fe-hlink, .header-title, .header-burger')].filter(past).map((e) => e.className + ' ' + Math.round(e.getBoundingClientRect().right)) }));
}, 400)))))()`;
// Each shown heading '#', scrolled to the window's middle: what a press at its centre lands on.
const HLINKS = `(async () => { const W = document.documentElement.clientWidth, out = [], wait = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150))));
  await wait();
  for (const b of document.querySelectorAll('.fe-hlink')) { if (!b.getClientRects().length) continue;
    b.scrollIntoView({ block: 'center', behavior: 'instant' }); await wait();
    const q = b.getBoundingClientRect(), top = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
    out.push({ name: (b.getAttribute('aria-label') || '').replace(/^Copy link to /, '').slice(0, 32), box: [q.left, q.top, q.width, q.height].map(Math.round),
      top: top === b || b.contains(top) ? 'self' : top ? top.tagName + '.' + String(top.className).slice(0, 24) + ' "' + (top.textContent || '').trim().slice(0, 24) + '"' : null }); }
  window.scrollTo(0, 0);
  return JSON.stringify({ W, sw: document.documentElement.scrollWidth, n: out.length, covered: out.filter((r) => r.top !== 'self') }); })()`;
// The named heading's '#' in the window's middle, settled, with a stand-in clipboard (no real copy reaches the machine's
// clipboard); where the next pointerdown lands is noted (__hlDown).
const AIM = (name) => `(async () => { const b = [...document.querySelectorAll('.fe-hlink')].find((x) => x.getAttribute('aria-label') === ${JSON.stringify(`Copy link to ${name}`)});
  if (!b) return JSON.stringify(null);
  window.__hlCopied = null;
  try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__hlCopied = String(t); return Promise.resolve(); } } }); } catch {}
  b.scrollIntoView({ block: 'center', behavior: 'instant' });
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 300))));
  const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, top = document.elementFromPoint(x, y);
  window.__hlDown = null;
  addEventListener('pointerdown', (e) => { window.__hlDown = { x: Math.round(e.clientX), y: Math.round(e.clientY), self: e.target === b || b.contains(e.target), on: (e.target.tagName + '.' + String(e.target.className)).slice(0, 32) }; }, { capture: true, once: true });
  return JSON.stringify({ top: top === b || b.contains(top) ? 'self' : top ? top.tagName : null, stub: String(navigator.clipboard?.writeText).includes('__hlCopied'), at: [Math.round(q.left + q.width / 2), Math.round(q.top + q.height / 2)], want: '#' + encodeURIComponent(b.closest('.fe-hlink-h')?.id || '') }); })()`;
const PRESSED = `(() => JSON.stringify({ down: window.__hlDown, copied: window.__hlCopied, said: [...document.querySelectorAll('[role="status"]')].map((e) => e.textContent.trim()).filter(Boolean),
  active: document.activeElement ? (document.activeElement.tagName + '.' + String(document.activeElement.className)).slice(0, 40) : null }))()`;
const MISSING = `(() => { const W = document.documentElement.clientWidth, i = [...document.querySelectorAll('.fe-missing-search input[type="search"]')].find((e) => e.getClientRects().length), l = i?.closest('label');
  const box = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; };
  return JSON.stringify(i ? { W, sw: document.documentElement.scrollWidth, root: getComputedStyle(document.documentElement).fontSize, font: getComputedStyle(i).fontSize, input: box(i), label: l ? box(l) : null } : null); })()`;

// Every pair of shown blocks in one section grid, the earlier by phone row first: whether any line of the earlier's words
// lies on a line of the later's. pairs counts the later blocks that start inside an earlier one's rows, where it can happen.
const ROOM = `(() => { const sy = scrollY, out = { W: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, pairs: 0, on: [] };
  const words = (blk) => { const r = [], tw = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT); for (let n = tw.nextNode(); n; n = tw.nextNode()) { const p = n.parentElement;
    if (!n.data.trim() || !p || p.closest('.fe-hlink, style, script')) continue; const g = document.createRange(); g.selectNodeContents(n);
    for (const q of g.getClientRects()) if (q.width > 0.5 && q.height > 0.5) r.push([q.left, q.top + sy, q.right, q.bottom + sy]); } return r; };
  const hit = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
  for (const grid of new Set([...document.querySelectorAll('main .fe-block')].map((b) => b.parentElement))) {
    const bl = [...grid.children].filter((b) => b.classList.contains('fe-block') && b.getClientRects().length).map((b) => { const c = getComputedStyle(b);
      return { b, rs: parseInt(c.gridRowStart), re: parseInt(c.gridRowEnd), cs: parseInt(c.gridColumnStart), ce: parseInt(c.gridColumnEnd), w: words(b) }; });
    for (const A of bl) for (const B of bl) { if (A === B || !(A.rs < B.rs || (A.rs === B.rs && A.cs < B.cs))) continue;
      if (A.rs < B.rs && B.rs < A.re && A.cs < B.ce && B.cs < A.ce && A.w.length && B.w.length) out.pairs++;
      const x = A.w.find((a) => B.w.some((b) => hit(a, b))); if (!x) continue; const y = B.w.find((b) => hit(x, b));
      out.on.push(A.b.textContent.trim().slice(0, 24) + ' on ' + B.b.textContent.trim().slice(0, 24) + ' ' + Math.round(x[3] - y[1])); } }
  return JSON.stringify(out); })()`;
// The site header's words and the page's first heading's words, each as one box round its lines (no heading '#'), and
// whether the two boxes meet (by more than 1 px, as ROOM's words).
const HEAD = `(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => {
  const words = (e) => { const r = [], tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = tw.nextNode(); n; n = tw.nextNode()) { const p = n.parentElement;
    if (!n.data.trim() || !p || p.closest('.fe-hlink, style, script')) continue; const g = document.createRange(); g.selectNodeContents(n);
    for (const q of g.getClientRects()) if (q.width > 0.5 && q.height > 0.5) r.push(q); } return r; };
  const box = (rs) => (rs.length ? [Math.min(...rs.map((q) => q.left)), Math.min(...rs.map((q) => q.top)), Math.max(...rs.map((q) => q.right)), Math.max(...rs.map((q) => q.bottom))] : null);
  const hd = document.querySelector('.site-header'), h = [...document.querySelectorAll('main#page :is(h1, h2, h3, h4)')].find((e) => words(e).length);
  const t = hd && hd.querySelector('.header-title'), a = hd && box(words(hd)), b = h && box(words(h));
  done(JSON.stringify({ W: document.documentElement.clientWidth, root: getComputedStyle(document.documentElement).fontSize, title: t ? words(t).length : null,
    header: a && a.map(Math.round), heading: b && b.map(Math.round), name: h ? h.textContent.trim().slice(0, 24) : null,
    on: !!(a && b && a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1) }));
}, 400)))))()`;
export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, add }) => {
  const forms = {};
  for (const [w, h] of [[320, 640], [390, 844]]) for (const spacing of [false, true]) {
    viewport(S, w, h);
    const seen = {};
    for (const page of PAGES) {
      goto(S, `${BASE}/page.html${page ? `?page=${page}` : ''}`);
      try { waitFor(S, `(() => !!document.querySelector('main#page .page-section') && !!document.querySelector('.site-header'))()`, 20); } catch {}
      await pause(600);
      evalJs(S, `(() => { document.documentElement.style.fontSize = '32px'; ${spacing ? `const s = document.createElement('style'); s.textContent = ${JSON.stringify(SPACING)}; document.head.append(s);` : ''} dispatchEvent(new Event('resize')); return 1; })()`);
      await pause(500);
      try { const r = evalJs(S, READ); seen[page || 'demo'] = typeof r === 'string' ? JSON.parse(r) : r; } catch (e) { seen[page || 'demo'] = { error: String(e.message || e).slice(0, 120) }; }
    }
    const all = Object.values(seen);
    if (spacing) forms[w] = Object.fromEntries(Object.entries(seen).filter(([, r]) => r.forms).map(([p, r]) => [p, { forms: r.forms, labels: r.labels, reqs: r.reqs, cut: r.cut }]));
    add(`text 200 % scout 10 ${w}${spacing ? ' with text spacing' : ''}: on the published demo, About, Contact and Services nothing scrolls sideways; the menu button and every heading '#' are inside the window`,
      all.length === PAGES.length && all.every((r) => r.W === w && r.sw === w && r.past?.length === 0 && r.collapsed && r.burger !== null && r.burger <= w) && all.some((r) => r.hashes > 0), JSON.stringify(seen));
  }
  const fs = Object.values(forms).flatMap((o) => Object.values(o));
  add("text 200 % scout 12 with text spacing at 320 and 390: on every published page with a form, each form label, legend, caption and '(required)' is inside the window and not cut by a box that hides overflow",
    Object.keys(forms).length === 2 && Object.values(forms).every((o) => Object.keys(o).length > 0) && fs.every((r) => r.labels > 0 && r.cut?.length === 0) && fs.some((r) => r.reqs > 0), JSON.stringify(forms));
  // A new Quote as Add Block makes it, alone in the second section, saved as Save does.
  viewport(S, 1600, 1000);
  goto(S, `${BASE}/index.html`);
  try { waitFor(S, '(() => !!window.fe)()', 20); } catch {}
  await pause(800);
  evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); m.sections[1].blocks = []; m.sections[1].rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(m); await new Promise((res) => setTimeout(res, 300));
    fe.addBlock(fe.model.sections[1].id, 'Quote'); await new Promise((res) => setTimeout(res, 300));
    const n = JSON.parse(JSON.stringify(fe.model)); const b = n.sections[1].blocks.find((x) => x.label === 'Quote'); if (b) b.id = 'qt14';
    localStorage.setItem('fluid-editor:model:v2', JSON.stringify(n)); return 1; })()`);
  viewport(S, 390, 844);
  const quote = {};
  for (const root of [16, 32]) {
    goto(S, `${BASE}/page.html?saved`);
    try { waitFor(S, `(() => !!document.getElementById('block-qt14'))()`, 20); } catch {}
    await pause(600);
    evalJs(S, `(() => { document.documentElement.style.fontSize = '${root}px'; dispatchEvent(new Event('resize')); document.getElementById('block-qt14')?.scrollIntoView({ block: 'center' }); return 1; })()`);
    await pause(500);
    try { const r = evalJs(S, QUOTE); quote[root] = typeof r === 'string' ? JSON.parse(r) : r; } catch (e) { quote[root] = { error: String(e.message || e).slice(0, 120) }; }
  }
  evalJs(S, `(() => { localStorage.removeItem('fluid-editor:model:v2'); return 1; })()`);
  const [a, b] = [quote[16], quote[32]];
  add('text 200 % scout 14 at 390: a published Quote at root 32 sets its words and source at least 1.5 times their size at root 16, inside the window and not cut by a box that hides overflow, nothing scrolling sideways',
    !!a?.quote && !!b?.quote && b.quote >= 1.5 * a.quote && b.source >= 1.5 * a.source && [a, b].every((r) => r.cut?.length === 0 && r.sw === r.W && r.W === 390), JSON.stringify(quote));

  const json = (r) => (typeof r === 'string' ? JSON.parse(r) : r);
  const hl = {}, presses = {};
  for (const [w, h, root] of [[320, 640, 16], [390, 844, 16], [768, 1024, 16], [1440, 900, 16], [320, 640, 32]]) {
    viewport(S, w, h);
    for (const page of ['', 'about']) {
      const key = `${w}${root === 32 ? ' root 32' : ''} ${page || 'demo'}`;
      goto(S, `${BASE}/page.html${page ? `?page=${page}` : ''}`);
      try { waitFor(S, `(() => !!document.querySelector('main#page .page-section') && document.querySelectorAll('.fe-hlink').length > 0)()`, 20); } catch {}
      await pause(600);
      if (root === 32) { evalJs(S, `(() => { document.documentElement.style.fontSize = '32px'; dispatchEvent(new Event('resize')); return 1; })()`); await pause(500); }
      try { hl[key] = json(evalJs(S, HLINKS)); } catch (e) { hl[key] = { error: String(e.message || e).slice(0, 120) }; }
      // A real press by mouse on a '#' main covered: the demo's at 768. About's at 320 is pressed too and only noted: below
      // 500 wide the window is emulated by another connection (cdp-run.mjs narrow), and there a real press didn't follow
      // the hit test at its centre on main (it copied while the paragraph was on top).
      const name = w === 768 && !page ? '24 columns and two gutter tracks' : w === 320 && root === 16 && page === 'about' ? 'Chase Nevins-Agaro' : null;
      if (!name) continue;
      let aim = null, got = null;
      try { aim = json(evalJs(S, AIM(name))); } catch (e) { aim = { error: String(e.message || e).slice(0, 120) }; }
      await pause(300);
      if (aim?.stub && aim.at) {
        mouse(S, 'move', aim.at[0], aim.at[1]); await pause(60); mouse(S, 'down', aim.at[0], aim.at[1], { buttons: 1 }); await pause(40); mouse(S, 'up', aim.at[0], aim.at[1]); await pause(400);
        try { got = json(evalJs(S, PRESSED)); } catch (e) { got = { error: String(e.message || e).slice(0, 120) }; }
      }
      presses[key] = { name, aim, got };
    }
  }
  const pressed = [presses['768 demo']];
  add("scout17 published heading '#' at 320, 390, 768 and 1440 and at 320 with root 32, on the demo and About: each shown '#' is the top element at its centre, and a real press on the demo's at 768 copies the heading's link and says Link copied",
    Object.keys(hl).length === 10 && Object.values(hl).every((r) => r.n > 0 && r.covered?.length === 0 && r.sw === r.W)
      && pressed.every((p) => p?.aim?.stub && p.aim.top === 'self' && p.aim.want.length > 1 && typeof p.got?.copied === 'string' && p.got.copied.endsWith(p.aim.want) && p.got.said.includes('Link copied')),
    JSON.stringify({ hl, presses }));

  const room = {};
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1280, 800], [1440, 900]]) for (const root of [16, 32]) {
    viewport(S, w, h);
    for (const page of PAGES) {
      const key = `${w}${root === 32 ? ' root 32' : ''} ${page || 'demo'}`;
      goto(S, `${BASE}/page.html${page ? `?page=${page}` : ''}`);
      try { waitFor(S, `(() => !!document.querySelector('main#page .page-section'))()`, 20); } catch {}
      await pause(600);
      if (root === 32) { evalJs(S, `(() => { document.documentElement.style.fontSize = '32px'; dispatchEvent(new Event('resize')); return 1; })()`); await pause(500); }
      try { room[key] = json(evalJs(S, ROOM)); } catch (e) { room[key] = { error: String(e.message || e).slice(0, 120) }; }
    }
  }
  // Every page and width is read (48), and the demo and About have blocks that start inside another's rows at each width
  // they are checked at, so the row can't pass on an empty page.
  const shared = ['320 about', '390 about', '320 root 32 about', '390 root 32 about', ...[768, 1024, 1280, 1440].flatMap((w) => ['', ' root 32'].flatMap((r) => [`${w}${r} demo`, `${w}${r} about`]))];
  add("word room at 320, 390, 768, 1024, 1280 and 1440, root 16 and 32: on the published demo, About, Contact and Services no block's words lie on another block's words, and the demo and About have blocks that start inside another's rows",
    Object.keys(room).length === 48 && Object.values(room).every((r) => r.W && r.sw === r.W && r.on?.length === 0) && shared.every((k) => room[k]?.pairs > 0),
    JSON.stringify(room));

  const head = {};
  for (const [w, h] of [[320, 640], [360, 740]]) {
    viewport(S, w, h);
    for (const page of ['', 'about', 'home']) {
      const key = `${w} root 32 ${page || 'demo'}`;
      goto(S, `${BASE}/page.html${page ? `?page=${page}` : ''}`);
      try { waitFor(S, `(() => !!document.querySelector('main#page .page-section') && !!document.querySelector('.site-header'))()`, 20); } catch {}
      await pause(600);
      // No resize: as a reader's text size changed while the page is open.
      evalJs(S, `(() => { document.documentElement.style.fontSize = '32px'; return 1; })()`);
      await pause(500);
      try { head[key] = json(evalJs(S, HEAD)); } catch (e) { head[key] = { error: String(e.message || e).slice(0, 120) }; }
    }
  }
  // Every page and width is read (6), each with the header's title wrapped to two lines or more and a first heading found,
  // so the row can't pass empty.
  add("header room scout 18 at 320 and 360, root 32 set with the page open: on the published demo, About and Home the site header's words, its title on two lines, don't meet the first heading's words",
    Object.keys(head).length === 6 && Object.values(head).every((r) => r.W > 0 && r.root === '32px' && r.title >= 2 && r.header && r.heading && r.on === false), JSON.stringify(head));

  viewport(S, 320, 640);
  goto(S, `${BASE}/page.html?page=nope-page`);
  try { waitFor(S, `(() => !!document.querySelector('.fe-missing-search input[type="search"]'))()`, 20); } catch {}
  await pause(600);
  evalJs(S, `(() => { document.documentElement.style.fontSize = '32px'; dispatchEvent(new Event('resize')); return 1; })()`);
  await pause(500);
  let missing = null;
  try { missing = json(evalJs(S, MISSING)); } catch (e) { missing = { error: String(e.message || e).slice(0, 120) }; }
  add('scout17 Page Not Found at 320 with root 32: the Search the site box and its label are inside the window, at 200 % text, nothing scrolling sideways',
    !!missing?.input && missing.W === 320 && missing.sw === 320 && missing.root === '32px' && parseFloat(missing.font) >= 24 && missing.input[0] >= 0 && missing.input[1] <= 320.5
      && !!missing.label && missing.label[0] >= 0 && missing.label[1] <= 320.5, JSON.stringify(missing));
  viewport(S, 1600, 1000);
};
