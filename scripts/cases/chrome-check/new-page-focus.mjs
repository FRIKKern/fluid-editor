// Where the focus lands after New Page → Create (page-list.js; ours, not read on the oracle). Scout 4 found it on <body> once
// the new page had opened, so the next Tab started from the top of the document. Here, by keys only, at 1440 by 900 (Blank)
// and 390 by 844 (About): the Pages button, Enter, ArrowDown to New Page, Enter, the starter, Enter, a name and Enter. The
// editor opens on the new page with the focus on its name (the Pages button, named after the page), with a ring; a plain
// reload of that page afterwards does not take the focus again.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const read = () => evalJs(S, `(() => { const a = document.activeElement, t = document.getElementById('pages-toggle');
    return JSON.stringify({ search: location.search, name: document.querySelector('.page-name-text')?.textContent.trim() || '', focus: a === document.body ? 'body' : a === t ? 'pages-toggle' : (a?.id || a?.className || a?.tagName || ''),
      ring: !!a && a !== document.body && a.matches(':focus-visible'), label: t?.getAttribute('aria-label') || '', starter: a?.dataset?.starter || '', box: a?.classList?.contains('pl-name') || false }); })()`);
  const key = async (k, ms = 200) => { browser(S, 'press', k); await pause(ms); };
  for (const [w, h, kind, typed, slug] of [[1440, 900, 'blank', 'Focus wide', 'focus-wide'], [390, 844, 'about', 'Focus phone', 'focus-phone']]) {
    const N = `new page focus ${w}`;
    viewport(S, w, h); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
    // Shift+Tab from the next control in the bar puts a keyboard focus on the Pages button.
    evalJs(S, `(() => { const t = document.getElementById('pages-toggle'), all = [...document.querySelectorAll('#top-bar button:not([disabled]), #top-bar a[href]')].filter((e) => e.getClientRects().length); (all[all.indexOf(t) + 1] || t).focus(); return 1; })()`);
    if (read().focus !== 'pages-toggle') await key('Shift+Tab', 150);
    await key('Enter');
    for (let i = 0; i < 14 && evalJs(S, `(() => String(document.activeElement?.hasAttribute?.('data-new')))()`) !== true; i++) await key('ArrowDown', 80);
    await key('Enter');
    for (let i = 0; i < 8 && read().starter !== kind; i++) await key('ArrowDown', 80);
    const start = read();
    await key('Enter');
    const step = read();
    if (step.box) browser(S, 'fill', '.pl-name', typed);
    await pause(150);
    await key('Enter', 1500);
    try { waitFor(S, `(() => !!window.fe && location.search === '?page=${slug}')()`, 20); } catch {}
    await pause(900);
    const made = read();
    add(`${N}: by keys, the ${kind} starter and a name reach the name step`, start.starter === kind && step.box, JSON.stringify({ start, step }));
    add(`${N}: Create opens the new page with the focus on its name, the Pages button, not on <body>`, made.search === `?page=${slug}` && made.name === typed && made.focus === 'pages-toggle' && made.label === `${typed}, Pages`, JSON.stringify(made));
    add(`${N}: the focused name shows its ring`, made.focus === 'pages-toggle' && made.ring, JSON.stringify(made));
    // A reload of the same page is not a page just made: the focus is not taken.
    goto(S, `${BASE}/index.html?page=${slug}`); try { waitFor(S, '(() => !!window.fe)()', 20); } catch {} await pause(900);
    const again = read();
    add(`${N}: opening the page again later leaves the focus alone`, again.search === `?page=${slug}` && again.focus === 'body', JSON.stringify(again));
  }
  evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
};
