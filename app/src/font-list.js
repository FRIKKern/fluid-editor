// The font list under a Font row (U12, parity/findings/CAP-U12FONTLIST.json). Boxes, heads, names and order are read; nothing in it was picked, since
// Site Styles is read only. Inferred: a press stores the name and the list stays open, as Shape's does; Search filters by the words; In Use holds what the
// rows use. The oracle draws each name as a picture of its own font; ours draws it as text in that font, loaded when its row comes into view.
import { FONT_GROUPS, OTHER_FONTS } from './font-names.js';
import { pairsHtml } from './font-pairs.js';
import { customFontCss, customFontNames, fontFamilyCss, fontName, isFontStack, pickedFonts, resolveSiteStyles } from './site-style-packs.js';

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
export const inUse = (styles) => { const own = customFontNames(styles); return [...new Set([...pickedFonts(styles), ...['h', 'p'].map((k) => fontInRow(styles, k))])].filter((f) => !own.includes(f)); };

// Custom fonts (ours, not read on the oracle): a file picked from Upload becomes { name, src } in siteStyles.fonts, its name taken
// from the file's. 2 MB at most, of the four kinds a page can draw; anything else is refused with a note and adds nothing.
export const FONT_FILE_MAX = 2 * 1024 * 1024;
export const FONT_FILE_KINDS = ['woff2', 'woff', 'ttf', 'otf'];
// A comma would make the name a stack, quotes and backslashes would end its CSS string: those go.
export const fontFileName = (file) => file.replace(/\.[^.]*$/, '').replace(/[",\\<>]/g, '').replace(/\s+/g, ' ').trim() || 'Custom Font';
export function fontFileRefusal(name, size) {
  const kind = /\.([^.]+)$/.exec(name)?.[1]?.toLowerCase();
  if (!FONT_FILE_KINDS.includes(kind)) return `${name} is not a font file: use .woff2, .woff, .ttf or .otf`;
  if (size > FONT_FILE_MAX) return `${name} is larger than 2 MB`;
  return '';
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const customRow = (f, now) => `<div class="ss-fl-custom">${row(f, now, true)}<button type="button" class="ss-fl-rm" data-ss-font-remove="${esc(f)}" aria-label="Remove ${esc(f)}">Remove</button></div>`;

const row = (f, now, own, tail = '') => `<button type="button" class="ss-fl-row${f === now ? ' is-on' : ''}${tail ? ' ss-fl-pairrow' : ''}" data-ss-font="${f.replace(/"/g, '&quot;')}"${own ? ' data-ss-custom' : ''} aria-label="${fontName(f)}" aria-pressed="${f === now}" tabindex="-1"${isFontStack(f) ? ` style="font-family:${fontFamilyCss(f).replace(/"/g, '&quot;')}"` : ''}><span>${fontName(f)}</span>${f === now ? CHECK : ''}${tail}</button>`;
// tail(f), when given, draws more under a row's name (Pairs with's samples, font-pair-preview.js).
const group = (head, names, now, tail) => (names.length ? `<h3 class="ss-fl-h">${head}</h3>${names.map((f) => row(f, now, false, tail?.(f) || '')).join('')}` : '');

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
  const own = customFontNames(styles), used = inUse(styles), recent = recentFonts.list().filter((f) => !used.includes(f) && !own.includes(f));
  const mine = own.filter(hit), custom = mine.length ? `<h3 class="ss-fl-h">Custom</h3>${mine.map((f) => customRow(f, now)).join('')}` : '';
  const use = custom + (q ? '' : `${group('In Use', used, now)}<p class="ss-fl-note">Fewer fonts, faster site. <span data-unbuilt>Learn More</span></p>${group('Recently Used', recent, now)}${pairsHtml(styles, key, group, now)}`);
  return use + FONT_GROUPS.map(([h, names]) => group(h, names.filter(hit), now)).join('') + group('Other', OTHER_FONTS.filter(hit), now);
}

export function fontListHtml(styles, key, query = '') {
  return `<div class="ss-fl-top"><label class="ss-fl-search"><input type="text" aria-label="Search all fonts" placeholder="Search all fonts" value="${query.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"><button type="button" class="ss-fl-i" aria-label="Filter by language or script" data-unbuilt>${GLOBE}</button></label><button type="button" class="ss-fl-i ss-fl-up" aria-label="Upload and manage custom fonts">${UPLOAD}</button><input type="file" class="ss-fl-file" accept=".woff2,.woff,.ttf,.otf" hidden><p class="ss-fl-refuse" role="status"></p></div>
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
// A custom font's rows draw from its own file: the editor's head holds the faces of the site's custom fonts.
export function customFontFaces(doc, styles) {
  const css = customFontCss(styles), at = doc.head.querySelector('style[data-fe-custom-fonts]');
  if (at) { if (at.textContent !== css) at.textContent = css; } else if (css) doc.head.insertAdjacentHTML('beforeend', `<style data-fe-custom-fonts>${css}</style>`);
}
// A Pairs with sample line: its font's letters for the sample, then the line drops its grey once the face is there. A name
// the fonts service does not hold (a custom font, whose face customFontFaces put in the head) still gets its wait.
const askedPair = new Map();
function pairLineLoad(el) {
  if (!document.fonts) return;
  const f = el.dataset.ssPairFont, n = fontName(f), text = el.textContent, key = `${f}\n${text}`;
  if (!askedPair.has(key)) {
    askedPair.set(key, new Promise((done) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css?family=${n.replace(/ /g, '+')}&text=${encodeURIComponent(text)}&display=swap`;
      link.onload = link.onerror = done;
      document.head.append(link);
    }));
  }
  askedPair.get(key).then(() => document.fonts.load(`16px "${n}"`, text)).then((faces) => { if (faces.length) el.classList.remove('is-wait'); }, () => {});
}
export function watchFontRows(host) {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      const f = target.dataset.ssFont;
      target.querySelectorAll('.ss-fl-pair .is-wait').forEach(pairLineLoad);
      if (isFontStack(f)) continue;
      target.style.fontFamily = fontFamilyCss(f);
      if (asked.has(f) || target.hasAttribute('data-ss-custom')) continue;
      asked.add(f);
      const n = fontName(f);
      document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=${n.replace(/ /g, '+')}&text=${encodeURIComponent(n)}&display=swap">`);
    }
  }, { root: host });
  host.querySelectorAll('.ss-fl-row').forEach((e) => seen.observe(e));
  return seen;
}
