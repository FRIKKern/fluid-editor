// A Button block's icon: a line icon before or after its words, drawn in the button's text colour
// at its text size (site.css .fe-btn-icon). Ours; the oracle's button has none. The icon is hidden
// from screen readers, so the button's name stays its words.
import { linkKind } from './link-kinds.js';
import { MORE_ICONS } from './button-icons-more.js';

export const ICONS = [
  ['arrow', 'Arrow', '<path d="M5 12h14M13 6l6 6-6 6"/>'],
  ['download', 'Download', '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'],
  ['email', 'Email', '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3.5 6l8.5 7 8.5-7"/>'],
  ['phone', 'Phone', '<path d="M6.5 3.5h3l1.5 4.5-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4.5 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>'],
  ['link', 'Outside link', '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'],
  ...MORE_ICONS,
];
const iconOf = (k) => ICONS.find(([id]) => id === k); // a name this build does not know draws nothing

// The svg for a block's icon, or '' for none. b.btnIconAt is 'before' or unset (after).
export function iconHtml(b, at) {
  const i = iconOf(b.btnIcon);
  if (!i || (b.btnIconAt === 'before') !== (at === 'before')) return '';
  return `<svg class="fe-btn-icon fe-btn-icon--${i[0]} fe-btn-icon--${at}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${i[2]}</svg>`;
}
// The words between the icons: what render.js puts in the button's <a>.
export const labelWithIcon = (b, words) => `${iconHtml(b, 'before')}${words}${iconHtml(b, 'after')}`;

// The Design tab's rows: Icon, a grid of None and each icon in two rows (names as tips; one Tab stop, the arrow keys
// move, shape-grid-keys.js), and with an icon picked, Place, Before or After.
const ICON_SVG = (inner) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
export function iconRowsHtml(c) {
  const cur = iconOf(c.icon) ? c.icon : '';
  const tiles = [['', 'None', '<path d="M5 19L19 5"/>'], ...ICONS].map(([v, l, d]) => { const on = v === cur; return `<button type="button" role="radio" class="bp-btn-icon-tile${on ? ' is-on' : ''}" aria-checked="${on}" tabindex="${on ? 0 : -1}" aria-label="${l}" title="${l}" data-btn-icon="${v}">${ICON_SVG(d)}</button>`; }).join('');
  const row = `<div class="sp-row bp-btn-icon-row bp-btn-icon-head"><span class="sp-label">Icon</span></div><div class="bp-btn-icons" role="radiogroup" aria-label="Icon">${tiles}</div>`;
  if (!cur) return row;
  const seg = (v, label) => { const on = (c.iconAt || 'after') === v; return `<button type="button" role="radio" class="sp-seg sp-txt${on ? ' is-on' : ''}" aria-checked="${on}" data-btn-icon-at="${v}" aria-label="${label}">${label}</button>`; };
  return row + `<div class="sp-row bp-btn-icon-row"><span class="sp-label">Place</span><span class="sp-ctl" role="radiogroup" aria-label="Place">${seg('before', 'Before')}${seg('after', 'After')}</span></div>`;
}

// One change to a block's icon. Turning an icon on from None takes the one the link asks for:
// Email for a mailto link, Phone for a tel one.
export function setIcon(b, key, v) {
  if (key === 'at') { if (v === 'before') b.btnIconAt = 'before'; else delete b.btnIconAt; return; }
  if (!iconOf(v)) { delete b.btnIcon; delete b.btnIconAt; return; }
  const kind = linkKind(b.href);
  b.btnIcon = !b.btnIcon && (kind === 'email' || kind === 'phone') ? kind : v;
}
