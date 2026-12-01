// Preview speed (ours, not read): a chip beside the Animation editor's Preview turns 1x, 0.5x, 0.25x and back. Preview on
// the block and the stage square play a slowed copy of the row: Duration, Delay and a split Text row's Stagger stretched,
// a Spring's bounce kept (the ease is read on 0..1). The stored row never changes; the page and exports play at full speed.
// On Scroll is scrolled by hand and Follow tracks the pointer, so neither has the chip.
import { seconds } from './animations.js';

export const PREVIEW_SPEEDS = [1, 0.5, 0.25];
let speed = 1;
export const previewSpeed = () => speed;
export function nextPreviewSpeed() { speed = PREVIEW_SPEEDS[(PREVIEW_SPEEDS.indexOf(speed) + 1) % PREVIEW_SPEEDS.length]; return speed; }
const slows = (a) => a.trigger !== 'scroll' && a.trigger !== 'follow';
export const speedChipHtml = (a) => (slows(a) ? `<button type="button" class="an-speed" data-anim="speed" aria-label="Preview speed, ${speed}x">${speed}x</button>` : '');
const s = (n) => `${Math.round(n * 1000) / 1000}s`;
// A copy of the row played at speed (1, 0.5 or 0.25); at 1 an equal copy. slow tells splitStep the Stagger is stretched.
export function slowedRow(a, sp = speed) {
  const t = JSON.parse(JSON.stringify(a));
  if (!(sp > 0) || sp === 1 || !slows(a)) return t;
  t.duration = s(seconds(a) / 1000 / sp);
  t.delay = s((Math.max(0, parseFloat(a.delay)) || 0) / sp);
  if (a.stagger != null && Number.isFinite(parseFloat(a.stagger))) t.stagger = s(parseFloat(a.stagger) / sp);
  t.slow = sp;
  return t;
}
