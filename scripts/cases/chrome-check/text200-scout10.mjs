// Scout 10 (2026-12-12, main 5ed44bc3), slice 11: the published pages with a reader's 200 % text, at 320 by 640 and 390 by
// 844, with and without the WCAG 1.4.12 text spacing (line height 1.5, letter .12em, word .16em, paragraphs 2em after).
// 200 % text is the root font size at 32 px, as Chrome's own font-size setting at 32 sets it (the site's sizes are rem).
// Nothing may scroll sideways (WCAG 1.4.10): the page as wide as the window, the phone header's menu button and every
// heading '#' (heading-links.js) inside it. On main the header's title never wrapped and pushed the menu button out
// (333 in 320; with spacing 412 and 438), and a '#' with no room hung past the edge (About at 390: 425).
import { BASE } from '../../lib/base.mjs';

const PAGES = ['', 'about', 'contact', 'services'];
const SPACING = "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }";
const READ = `(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => {
  const W = document.documentElement.clientWidth, past = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > W + 0.5 || r.left < -0.5); };
  const burger = document.querySelector('.header-burger');
  done(JSON.stringify({ W, sw: document.documentElement.scrollWidth, collapsed: !!document.querySelector('.site-header.is-collapsed'),
    burger: burger && getComputedStyle(burger).display !== 'none' ? Math.round(burger.getBoundingClientRect().right) : null,
    hashes: document.querySelectorAll('.fe-hlink').length, past: [...document.querySelectorAll('.fe-hlink, .header-title, .header-burger')].filter(past).map((e) => e.className + ' ' + Math.round(e.getBoundingClientRect().right)) }));
}, 400)))))()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, add }) => {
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
    add(`text 200 % scout 10 ${w}${spacing ? ' with text spacing' : ''}: on the published demo, About, Contact and Services nothing scrolls sideways; the menu button and every heading '#' are inside the window`,
      all.length === PAGES.length && all.every((r) => r.W === w && r.sw === w && r.past?.length === 0 && r.collapsed && r.burger !== null && r.burger <= w) && all.some((r) => r.hashes > 0), JSON.stringify(seen));
  }
  viewport(S, 1600, 1000);
};
