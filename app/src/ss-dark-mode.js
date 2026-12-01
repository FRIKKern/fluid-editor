// Site Styles > Colors > Dark Mode (ours): Off, or Follow visitor. With Follow visitor, a visitor whose system asks for
// dark sees each section, the header and the footer in the dark theme its light theme maps to (Lightest 1 to Darkest 1,
// Light 1 to Dark 1 and so on, editable). Stored as styles.darkMode = { on, map }. The page swaps each data-section-theme
// for its mapped one, so the dark theme brings all its own rows (Edit Color Theme included); pictures are untouched.
// A switch in the published footer picks Light or Dark for the visit. The canvas shows it with Dark preview.
import { THEME_KEYS } from './theme-rows.js';

export const DARK_MODES = ['Off', 'Follow visitor'];
export const DARK_MAP = { 'Lightest 1': 'Darkest 1', 'Lightest 2': 'Darkest 2', 'Light 1': 'Dark 1', 'Light 2': 'Dark 2' };
const NAMES = Object.keys(THEME_KEYS);

export const darkOn = (styles) => styles?.darkMode?.on === 'Follow visitor';
// The theme a section of `theme` shows in dark: the stored pick, else the default pair, else itself.
export function darkTheme(theme, map = DARK_MAP) {
  const to = map?.[theme] ?? DARK_MAP[theme];
  return NAMES.includes(to) ? to : theme;
}
// For the page: data-section-theme value to its dark one ('light' stands for an empty one too). null when Off.
export function darkKeys(styles) {
  if (!darkOn(styles)) return null;
  const out = {};
  for (const name of NAMES) { const to = darkTheme(name, styles.darkMode.map); if (to !== name) out[THEME_KEYS[name]] = THEME_KEYS[to]; }
  return out;
}
// The attribute siteStylesHead puts on its style element; the script reads it there.
export const darkAttr = (styles) => { const k = darkKeys(styles); return k ? ` data-fe-dark="${JSON.stringify(k).replace(/"/g, '&quot;')}"` : ''; };
export const darkModeCss = (styles) => (darkOn(styles) ? `.fe-dark-switch { display: flex; justify-content: center; gap: 4px; padding: 12px; background: var(--section-bg, transparent); }
.fe-dark-switch button { padding: 4px 12px; border: 1px solid currentColor; border-radius: 999px; background: none; color: inherit; font: inherit; font-size: 13px; cursor: pointer; opacity: .6; }
.fe-dark-switch button[aria-pressed="true"] { opacity: 1; }\n` : '');

// The Colors card's rows (site-styles.js): the Dark Mode row, then the light themes' dark picks and Dark preview.
export function darkModeHtml(styles, { select }) {
  const on = darkOn(styles), map = styles?.darkMode?.map;
  const picks = Object.keys(DARK_MAP).map((t) => select(`darkMode.map.${t}`, t, darkTheme(t, map), NAMES)).join('');
  return `<p class="ss-lead">Show your sections in dark color themes when a visitor's system is set to dark.</p>
    ${select('darkMode.on', 'Dark Mode', on ? 'Follow visitor' : 'Off', DARK_MODES)}${on ? picks : ''}`;
}
export const darkPreviewHtml = (on) => `<div class="ss-fline ss-dark-preview"><span>Dark preview</span><button type="button" role="switch" class="ss-toggle${on ? ' is-on' : ''}" aria-label="Dark preview" aria-checked="${on}" data-ss-dark-preview><i></i></button></div>`;

// The page's part: run as `(bindDarkMode)(document)` on the published page and in the export. The editor binds it on
// its canvas with canvas set: there it follows the visitor's system only in Preview, and Dark preview always.
export function bindDarkMode(doc, { canvas = false } = {}) {
  const win = doc.defaultView, sys = win.matchMedia('(prefers-color-scheme: dark)');
  const choice = () => { try { return win.sessionStorage.getItem('fe-dark'); } catch { return null; } };
  const keys = () => { const s = [...doc.querySelectorAll('style[data-fe-dark]')].pop(); try { return s ? JSON.parse(s.dataset.feDark) : null; } catch { return null; } };
  const dark = () => (doc.documentElement.dataset.feDarkPreview === 'dark' || (canvas ? doc.body.classList.contains('is-preview') && sys.matches : (choice() || (sys.matches ? 'dark' : 'light')) === 'dark'));
  const apply = () => {
    const map = keys(), on = !!map && dark();
    for (const el of doc.querySelectorAll('.page-section, .site-header')) {
      const now = el.getAttribute('data-section-theme') ?? '';
      // A theme set since the swap (a redraw, a pick) is the section's own again.
      const own = el.dataset.feDarkSet === now && el.dataset.feLightTheme !== undefined ? el.dataset.feLightTheme : now;
      const to = on ? map[own || 'light'] ?? own : own;
      if (to !== own) { el.dataset.feLightTheme = own; el.dataset.feDarkSet = to; } else { delete el.dataset.feLightTheme; delete el.dataset.feDarkSet; }
      if (to !== now) el.setAttribute('data-section-theme', to);
    }
    if (canvas) return;
    let sw = doc.querySelector('.fe-dark-switch');
    if (!map) { sw?.remove(); return; }
    const where = doc.getElementById('footer-sections') || doc.body;
    if (!sw || sw.parentNode !== where) {
      sw?.remove();
      where.insertAdjacentHTML('beforeend', '<div class="fe-dark-switch" role="group" aria-label="Color mode"><button type="button" data-fe-dark-pick="light">Light</button><button type="button" data-fe-dark-pick="dark">Dark</button></div>');
      sw = where.lastElementChild;
    }
    for (const b of sw.querySelectorAll('button')) { const p = String(b.dataset.feDarkPick === (on ? 'dark' : 'light')); if (b.getAttribute('aria-pressed') !== p) b.setAttribute('aria-pressed', p); }
  };
  doc.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-fe-dark-pick]');
    if (!b) return;
    try { win.sessionStorage.setItem('fe-dark', b.dataset.feDarkPick); } catch { /* the pick holds for this view only */ }
    apply();
  });
  sys.addEventListener('change', apply);
  const mo = new win.MutationObserver(apply);
  mo.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-section-theme', 'data-fe-dark-preview'] });
  if (canvas) mo.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  apply();
  return apply;
}
export const DARK_MODE_SCRIPT = `(${bindDarkMode})(document);`;
