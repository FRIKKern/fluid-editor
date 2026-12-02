// The Animation editor's Preview speed (ours, not read): a chip beside Preview reads 1x, and a press turns it to 0.5x,
// 0.25x and back. Preview on the block and the stage square play a slowed copy of the row: Duration and Delay stretched,
// a split Text row's Stagger too (playSplit reads slowmo), a Spring's bounce as it is (its shape does not hang on the
// Duration). The row itself never changes: no undo step, and the published page and exports play at full speed.
// On Scroll is scrolled by hand and Follow follows the mouse, so neither has the chip.
import { seconds } from './animations.js';

export const PREVIEW_SPEEDS = [1, 0.5, 0.25];
let speed = 1;
export const previewSpeed = () => speed;
const slows = (a) => a && a.trigger !== 'scroll' && a.trigger !== 'follow';
const label = (s) => `${s}x`;

export function slowedRow(a, s = speed) {
  if (!slows(a) || !(s > 0) || s === 1) return a;
  const sec = (v) => `${Number((v / s).toFixed(3))}s`;
  return { ...a, duration: sec(seconds(a) / 1000), delay: sec(Math.max(0, parseFloat(a.delay) || 0)), slowmo: s };
}

export const speedChipHtml = (a) => (slows(a)
  ? `<button type="button" class="an-footbtn an-speed" data-an-speed style="flex:none;width:64px" aria-label="Preview speed, ${label(speed)}">${label(speed)}</button>`
  : '');

if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-an-speed]');
    if (!b) return;
    speed = PREVIEW_SPEEDS[(PREVIEW_SPEEDS.indexOf(speed) + 1) % PREVIEW_SPEEDS.length];
    b.textContent = label(speed);
    b.setAttribute('aria-label', `Preview speed, ${label(speed)}`);
  });
}
