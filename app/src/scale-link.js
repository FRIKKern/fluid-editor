// The chain button by Scale X and Scale Y, in a block's Transforms and in an animation's pose (ours, not read on the
// oracle). On, a change to either box sets both. It sits inside the pair, just left of the X box, so the read row widths
// hold and a press in either box never reaches it (scout 12). Its state is the block's scaleLock, one per field group:
// 'design' (Transforms) and 'pose' (Animation's Scale).
// Unset is off, so blocks made before move freely; once it has been switched on, new blocks start with it on.
const CHAIN = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
export const scaleLinkHtml = (group, on) => `<button type="button" class="sc-link${on ? ' is-on' : ''}" data-scale-link="${group}" aria-pressed="${on}" aria-label="${on ? 'Unlink Scale X and Y' : 'Link Scale X and Y'}">${CHAIN}</button>`;
export const scaleLinked = (b, group) => !!b?.scaleLock?.[group];
// The other box of a Scale pair, or null: Transforms' sx and sy; a pose's 'to:2X' and 'to:3Y'.
export const designTwin = (k) => ({ sx: 'sy', sy: 'sx' })[k] || null;
export const poseTwin = (key) => {
  const m = /^([^:]+):([23])[XY]$/.exec(key || '');
  return m ? `${m[1]}:${m[2] === '2' ? '3Y' : '2X'}` : null;
};
// ArrowUp and ArrowDown step a Scale box by 1, Shift by 10, from the number it shows.
export const scaleStep = (text, key, shift) => {
  const n = parseFloat(String(text).replace(/,/g, '')) || 0;
  return n + (key === 'ArrowUp' ? 1 : -1) * (shift ? 10 : 1);
};
