// The font list under a Font row (U12, parity/findings/CAP-U12FONTLIST.json). Boxes, heads, names and order are read; nothing in it was picked, since
// Site Styles is read only. Inferred: a press stores the name and the list stays open, as Shape's does; Search filters by the words; In Use holds what the
// rows use. The oracle draws each name as a picture of its own font; ours draws it as text in that font, loaded when its row comes into view.
import { FONT_GROUPS, OTHER_FONTS } from './font-names.js';
import { fontFamilyCss, fontName, isFontStack, pickedFonts, resolveSiteStyles } from './site-style-packs.js';

const GLOBE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.6 6 3.6 9s-.6 6-3.6 9c-3-3-3.6-6-3.6-9S9 6 12 3z"/></svg>';
const UPLOAD = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 4h14M12 21V8M6.5 13.5L12 8l5.5 5.5"/></svg>';
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 13l4.5 4.5L19 7"/></svg>';

// The list stops short of the window's bottom by 38 (read at window 1000 only). In a short window it keeps 8 from the top,
// as the dot popover does, so its search box stays on screen.
const LIST_HEIGHT = 550;
export const fontListTop = (rowBottom, windowHeight) => Math.max(8, Math.min(rowBottom, windowHeight - LIST_HEIGHT - 38));

export function fontInRow(styles, key) {
  const pack = resolveSiteStyles(styles).font;
  return styles?.type?.[key]?.family || (key === 'h' ? pack?.h : pack?.p) || 'Poppins';
}
const inUse = (styles) => [...new Set([...pickedFonts(styles), ...['h', 'p'].map((k) => fontInRow(styles, k))])];

const row = (f, now) => `<button type="button" class="ss-fl-row${f === now ? ' is-on' : ''}" data-ss-font="${f.replace(/"/g, '&quot;')}" aria-label="${fontName(f)}" aria-pressed="${f === now}" tabindex="-1"${isFontStack(f) ? ` style="font-family:${fontFamilyCss(f).replace(/"/g, '&quot;')}"` : ''}><span>${fontName(f)}</span>${f === now ? CHECK : ''}</button>`;
const group = (head, names, now) => (names.length ? `<h3 class="ss-fl-h">${head}</h3>${names.map((f) => row(f, now)).join('')}` : '');

// Recently Used (ours, not read on the oracle): the last five fonts picked from any font list in this browser, newest first.
// Kept in browser storage under its own key, never in the page model; a storage that throws reads as empty.
const RECENT_KEY = 'fe-recent-fonts', RECENT_MAX = 5;
export const recentFonts = {
  list() {
    try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(v) ? v.filter((f) => typeof f === 'string').slice(0, RECENT_MAX) : []; } catch { return []; }
  },
  add(f) {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify([f, ...recentFonts.list().filter((x) => x !== f)].slice(0, RECENT_MAX))); } catch {}
  },
};

export function fontRowsHtml(styles, key, query = '') {
  const now = fontInRow(styles, key), q = query.trim().toLowerCase(), hit = (f) => !q || fontName(f).toLowerCase().includes(q);
  const used = inUse(styles), recent = recentFonts.list().filter((f) => !used.includes(f));
  const use = q ? '' : `${group('In Use', used, now)}<p class="ss-fl-note">Fewer fonts, faster site. <span data-unbuilt>Learn More</span></p>${group('Recently Used', recent, now)}`;
  return use + FONT_GROUPS.map(([h, names]) => group(h, names.filter(hit), now)).join('') + group('Other', OTHER_FONTS.filter(hit), now);
}

export function fontListHtml(styles, key, query = '') {
  return `<div class="ss-fl-top"><label class="ss-fl-search"><input type="text" aria-label="Search all fonts" placeholder="Search all fonts" value="${query.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"><button type="button" class="ss-fl-i" aria-label="Filter by language or script" data-unbuilt>${GLOBE}</button></label><button type="button" class="ss-fl-i ss-fl-up" aria-label="Upload and manage custom fonts" data-unbuilt>${UPLOAD}</button></div>
  <div class="ss-fl-scroll">${fontRowsHtml(styles, key, query)}</div>`;
}
// The keys in the list (ours, not read on the oracle). The rows are one Tab stop: the picked font's row holds it, else the
// first. ArrowDown from the search box goes to the first row; ArrowUp, ArrowDown, Home and End move between rows (heads are
// not rows); ArrowUp from the first row goes back to the search box; Enter or Space picks as a press does.
export function fontRowFocus(host, row) {
  const rows = [...host.querySelectorAll('.ss-fl-row')], on = row || rows.find((r) => r.classList.contains('is-on')) || rows[0];
  for (const r of rows) r.tabIndex = r === on ? 0 : -1;
  if (row) row.focus();
}
export function fontListKey(e, list) {
  if (e.metaKey || e.ctrlKey || e.altKey) return false;
  const rows = [...list.querySelectorAll('.ss-fl-row')], at = rows.indexOf(e.target), search = list.querySelector('.ss-fl-search input');
  const go = (row) => { e.preventDefault(); if (row === search) search.focus(); else fontRowFocus(list, row); return true; };
  if (e.target === search) return e.key === 'ArrowDown' && rows.length ? go(rows[0]) : false;
  if (at < 0) return false;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) e.target.click(); return true; }
  if (e.key === 'ArrowUp' && at === 0) return go(search);
  const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[e.key];
  return to === undefined ? false : go(rows[Math.min(rows.length - 1, to)]);
}
// A name's own font, for its row only: just the letters it needs, when its row comes into view.
const asked = new Set();
export function watchFontRows(host) {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      const f = target.dataset.ssFont;
      if (isFontStack(f)) continue;
      target.style.fontFamily = fontFamilyCss(f);
      if (asked.has(f)) continue;
      asked.add(f);
      const n = fontName(f);
      document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=${n.replace(/ /g, '+')}&text=${encodeURIComponent(n)}&display=swap">`);
    }
  }, { root: host });
  host.querySelectorAll('.ss-fl-row').forEach((e) => seen.observe(e));
  return seen;
}
