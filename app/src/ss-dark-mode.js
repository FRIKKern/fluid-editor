// Site Styles > Colors > Dark Mode (ours, no oracle row): Off, or Follow visitor. With Follow visitor a visitor whose
// system asks for dark sees each section, the header and the footer in the dark theme its light theme maps to, with
// that theme's own rows (Edit Color Theme), as if the section had been given it. Pictures stay as they are.
// Stored as styles.darkMode = { follow: 'Follow visitor', map: { 'Lightest 1': 'Darkest 1', ... } }.
import { THEME_KEYS } from './theme-rows.js';

export const THEME_NAMES = Object.keys(THEME_KEYS);
export const DEFAULT_MAP = { 'Lightest 1': 'Darkest 1', 'Lightest 2': 'Darkest 2', 'Light 1': 'Dark 1', 'Light 2': 'Dark 2' };
export const FOLLOW = 'Follow visitor';
export const follows = (styles) => styles?.darkMode?.follow === FOLLOW;
export const darkMap = (styles) => ({ ...DEFAULT_MAP, ...(styles?.darkMode?.map || {}) });
// The theme a section of `theme` shows in dark; a theme the map leaves out (or maps to no theme) stays.
export const darkTheme = (theme, map = DEFAULT_MAP) => {
  const to = map?.[theme];
  return typeof to === 'string' && Object.hasOwn(THEME_KEYS, to) ? to : theme;
};

// The map as the page's attribute values (data-section-theme): light key to dark key, '' too (Light 1); null when Off.
export function darkKeys(styles) {
  if (!follows(styles)) return null;
  const map = darkMap(styles), keys = {};
  for (const name of THEME_NAMES) { const to = darkTheme(name, map); if (to !== name) keys[THEME_KEYS[name]] = THEME_KEYS[to]; }
  if (keys.light) keys[''] = keys.light;
  return keys;
}

// Binds the page (page.html, the export, the canvas): every [data-section-theme] takes its mapped dark theme while
// dark holds, and its own again after; sections drawn later follow too. keys null: everything back to light.
// opts.force: 'dark' or 'light' whatever the system says (the canvas's Dark preview). opts.toggle: the footer's
// Light / Dark switch, kept for the visit. Self-contained: the export writes it into its script as source.
export function bindDarkMode(doc, keys, opts = {}) {
  const win = doc.defaultView, st = win.__feDark || (win.__feDark = {});
  st.keys = keys; st.force = opts.force || null; st.toggle = !!opts.toggle && !!keys;
  const q = win.matchMedia('(prefers-color-scheme: dark)');
  const pick = () => { try { return st.toggle ? win.sessionStorage.getItem('fe-dark-mode') : null; } catch { return null; } };
  const apply = () => {
    const f = st.force || pick(), dark = !!st.keys && (f ? f === 'dark' : q.matches);
    for (const el of doc.querySelectorAll('[data-section-theme]')) {
      // A theme the page itself set since (a redraw, a new pick) is the light one now.
      const cur = el.getAttribute('data-section-theme'), set = el.getAttribute('data-dark-set');
      const light = set != null && cur === set ? el.getAttribute('data-light-theme') : cur;
      const want = dark && Object.hasOwn(st.keys, light) ? st.keys[light] ?? light : light;
      if (want === light) { el.removeAttribute('data-dark-set'); el.removeAttribute('data-light-theme'); } else { el.setAttribute('data-light-theme', light); el.setAttribute('data-dark-set', want); }
      if (cur !== want) el.setAttribute('data-section-theme', want);
    }
    doc.documentElement.toggleAttribute('data-fe-dark', dark);
    let sw = doc.querySelector('.fe-dark-switch');
    if (!st.toggle) { sw?.remove(); return; }
    if (!sw) {
      sw = doc.createElement('div');
      sw.className = 'fe-dark-switch'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Colour scheme');
      sw.style.cssText = 'display:flex;justify-content:center;gap:4px;padding:12px;font:13px/1 sans-serif;';
      sw.innerHTML = ['Light', 'Dark'].map((n) => `<button type="button" data-fe-scheme="${n.toLowerCase()}" style="font:inherit;padding:6px 12px;border:1px solid currentColor;border-radius:14px;background:none;color:inherit;cursor:pointer">${n}</button>`).join('');
      (doc.getElementById('footer-sections') || doc.body).append(sw);
    }
    for (const b of sw.querySelectorAll('button')) { const on = (b.dataset.feScheme === 'dark') === dark; b.setAttribute('aria-pressed', String(on)); b.style.fontWeight = on ? '700' : '400'; }
  };
  if (!st.bound) {
    st.bound = true;
    q.addEventListener('change', () => st.apply());
    doc.addEventListener('click', (e) => {
      const b = e.target.closest?.('.fe-dark-switch [data-fe-scheme]');
      if (!b) return;
      try { win.sessionStorage.setItem('fe-dark-mode', b.dataset.feScheme); } catch { /* the choice lasts this page only */ }
      st.apply();
    });
    // Our own writes change nothing the second time, so this settles at once.
    new win.MutationObserver(() => st.apply()).observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-section-theme'] });
  }
  st.apply = apply;
  apply();
}
// The export's line: the same binding, written out as source.
export const darkModeScript = (styles) => { const keys = darkKeys(styles); return keys ? `\n(${bindDarkMode})(document, ${JSON.stringify(keys)}, { toggle: true });` : ''; };

// The Colors view's row, and the Dark Mode view: Off or Follow visitor, then the map, one list per light theme.
export const darkModeValue = (styles) => (follows(styles) ? FOLLOW : 'Off');
// warning: Site Styles' note on a dark theme the author's own colours leave under the contrast line (ss-dark-contrast.js).
export function darkModeHtml(styles, { select, warning = '' }) {
  const map = darkMap(styles);
  const rows = follows(styles) ? `<div class="ss-group">Dark theme for each light theme</div>${THEME_NAMES.filter((n) => !/^Dark/.test(n)).map((n) => select(`darkMode.map.${n}`, n, darkTheme(n, map), THEME_NAMES)).join('')}` : '';
  return `${select('darkMode.follow', 'Dark Mode', darkModeValue(styles), ['Off', FOLLOW])}<p class="ss-theme-help">With Follow visitor, a visitor whose device is set to dark sees each section in its dark theme. A Light and Dark switch at the bottom of the footer lets them choose for the visit; Preview shows it too.</p>${follows(styles) ? warning : ''}${rows}`;
}
