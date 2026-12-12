// Scout 10 (2026-12-12, main 5ed44bc3), slice 11: the published pages with a reader's 200 % text, at 320 by 640 and 390 by
// 844, with and without the WCAG 1.4.12 text spacing (line height 1.5, letter .12em, word .16em, paragraphs 2em after).
// 200 % text is the root font size at 32 px, as Chrome's own font-size setting at 32 sets it (the site's sizes are rem).
// Nothing may scroll sideways (WCAG 1.4.10): the page as wide as the window, the phone header's menu button and every
// heading '#' (heading-links.js) inside it. On main the header's title never wrapped and pushed the menu button out
// (333 in 320; with spacing 412 and 438), and a '#' with no room hung past the edge (About at 390: 425).
// Scout 12 (2026-12-12, main 776727c8), slice 4: with spacing, every published form's labels and each '(required)' sit
// inside the window and inside every box around them that hides overflow. On main Name's 'Last Name (required)' kept its
// half of the row, and '(required)' ran past the field into the form's grid, which cuts it (Contact at 390: 217 to 413).
import { BASE } from '../../lib/base.mjs';

const PAGES = ['', 'about', 'contact', 'services'];
const SPACING = "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }";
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
  viewport(S, 1600, 1000);
};
