// Recent custom colours (ours, not read on the oracle): the last six picked in a block's colour popup or the Text Color Custom
// tab, newest first. They are kept in this browser's storage, never in the page; a storage that throws reads as none.
import { eyeButtonHtml } from './site-palette.js';

const KEY = 'fe.recentColors', MAX = 6, HEX = /^#[0-9A-F]{6}$/;
const store = () => globalThis.localStorage;
export function recentColors() {
  try {
    const v = JSON.parse(store().getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((h) => typeof h === 'string' && HEX.test(h)).slice(0, MAX) : [];
  } catch { return []; }
}
export function addRecentColor(hex) {
  const h = String(hex || '').toUpperCase();
  if (!HEX.test(h)) return;
  const next = [h, ...recentColors().filter((x) => x !== h)].slice(0, MAX);
  try { store().setItem(KEY, JSON.stringify(next)); } catch { /* kept nowhere */ }
}
// The row: a swatch a colour, each named by its hex. Nothing kept, no row.
export const recentRowHtml = (cls, list = recentColors()) => (list.length ? `<div class="cr-row ${cls}" role="group" aria-label="Recent colors"><span class="cr-label">Recent</span>${list.map((h) => `<button type="button" class="cr-swatch" data-recent-color="${h}" aria-label="${h}" title="${h}" style="background:${h}"></button>`).join('')}</div>` : '');
// Pick a color from the screen, where the browser has the EyeDropper API.
export const recentEyeHtml = (cls) => eyeButtonHtml('data-recent-eye', `ss-eye ${cls}`);
