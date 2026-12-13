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

export default async ({ S, evalJs, goto, waitFor, viewport, pause, add }) => {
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
  viewport(S, 1600, 1000);
};
