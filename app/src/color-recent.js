// Recent custom colours (ours, not read on the oracle): the last six picked in a block's colour popup or the Text Color Custom
// tab, newest first. They are kept in this browser's storage, never in the page; a storage that throws reads as none.
import { eyeButtonHtml } from './site-palette.js';

const KEY = 'fe.recentColors', MAX = 6, HEX = /^#[0-9A-F]{6}$/i;
const hexValue = (value) => {
  const hex = typeof value === 'string' ? value.trim() : '';
  return HEX.test(hex) ? hex.toUpperCase() : '';
};
const cleanColors = (list) => Array.isArray(list) ? [...new Set(list.map(hexValue).filter(Boolean))].slice(0, MAX) : [];
export function recentColors() {
  try {
    return cleanColors(JSON.parse(localStorage.getItem(KEY) || '[]'));
  } catch { return []; }
}
export function addRecentColor(hex) {
  const h = hexValue(hex);
  if (!h) return;
  const next = cleanColors([h, ...recentColors()]);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* kept nowhere */ }
}
// The row: a swatch a colour, each named by its hex. Nothing kept, no row.
export function recentRowHtml(cls, list) {
  const colors = list === undefined ? recentColors() : cleanColors(list);
  return colors.length ? `<div class="cr-row ${cls}" role="group" aria-label="Recent colors"><span class="cr-label">Recent</span>${colors.map((h) => `<button type="button" class="cr-swatch" data-recent-color="${h}" aria-label="${h}" title="${h}" style="background:${h}"></button>`).join('')}</div>` : '';
}
// Pick a color from the screen, where the browser has the EyeDropper API.
export const recentEyeHtml = (cls) => eyeButtonHtml('data-recent-eye', `ss-eye ${cls}`);
