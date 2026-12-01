// The Desktop view's width chip (ours, not read on the oracle): as the phone chip (phone-width.js), a chip above the canvas
// reads the width it is drawn at and opens a list: Fit (the stage's own width), 1024, 1280, 1440 and 1920. A pick redraws the
// canvas at that width, centred on grey, as a window resize would; the page, the undo list and the Mobile view are untouched,
// and Preview keeps it. The width is kept for the session. Keys as the phone chip's.
// A width wider than the stage is not scaled down: the chrome's places are read 1:1 off the frame, so it is greyed in the
// list, and a kept pick the window no longer fits draws at Fit until it does again.
import { widthOptions } from './phone-width.js';

export const DESK_WIDTHS = [1024, 1280, 1440, 1920];
const KEY = 'fluid-editor:desk-width:v1';

function stored() {
  try { const w = Number(sessionStorage.getItem(KEY)); return DESK_WIDTHS.includes(w) ? w : 0; } catch { return 0; }
}

export function bindDeskWidth({ stage, redraw }) {
  let width = stored(); // 0: Fit
  let shown = false;
  const box = document.createElement('div');
  box.className = 'desk-width';
  box.hidden = true;
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'pw-chip';
  chip.setAttribute('aria-haspopup', 'listbox');
  chip.setAttribute('aria-expanded', 'false');
  const list = document.createElement('div');
  list.className = 'pw-list';
  list.hidden = true;
  list.innerHTML = widthOptions('Desktop width', [0, ...DESK_WIDTHS], (w) => (w ? `${w} px` : 'Fit'));
  box.append(chip, list);
  stage.append(box);
  const options = [...list.querySelectorAll('[role="option"]')];
  const room = () => stage.clientWidth;
  const drawn = () => (shown && width && width <= room() ? width : 0);

  const draw = () => {
    const w = drawn();
    stage.classList.toggle('is-deskw', !!w);
    if (w) stage.style.setProperty('--desk-width', `${w}px`); else stage.style.removeProperty('--desk-width');
    chip.textContent = w ? `${w} px` : 'Fit';
    chip.setAttribute('aria-label', `Desktop width, ${w ? `${w} px` : 'Fit'}`);
    for (const o of options) {
      const ow = Number(o.dataset.w);
      o.setAttribute('aria-selected', String(ow === width));
      o.setAttribute('aria-disabled', String(ow > room()));
    }
  };
  const close = (focusChip) => {
    if (list.hidden) return;
    list.hidden = true;
    chip.setAttribute('aria-expanded', 'false');
    if (focusChip) chip.focus();
  };
  const open = () => {
    draw();
    list.hidden = false;
    chip.setAttribute('aria-expanded', 'true');
    (options.find((o) => Number(o.dataset.w) === width) || options[0]).focus();
  };
  const pick = (w) => {
    if (w > room()) return; // greyed: wider than the stage
    close(true);
    if (w === width) return;
    const before = drawn();
    width = w;
    try { if (w) sessionStorage.setItem(KEY, String(w)); else sessionStorage.removeItem(KEY); } catch {}
    draw();
    if (drawn() !== before) redraw();
  };

  chip.addEventListener('click', () => (list.hidden ? open() : close(false)));
  chip.addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    if (list.hidden) open(); else close(true);
  });
  list.addEventListener('click', (e) => { const o = e.target.closest('[data-w]'); if (o) pick(Number(o.dataset.w)); });
  list.addEventListener('keydown', (e) => {
    const at = options.indexOf(document.activeElement);
    let to = null;
    if (e.key === 'ArrowDown') to = Math.min(at + 1, options.length - 1);
    else if (e.key === 'ArrowUp') to = Math.max(at - 1, 0);
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = options.length - 1;
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (at >= 0) pick(Number(options[at].dataset.w)); return; }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
    else if (e.key === 'Tab') { close(false); return; }
    else return;
    e.preventDefault(); e.stopPropagation();
    options[to].focus();
  });
  document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) close(false); });
  // A window resize may make a kept pick fit, or no longer fit.
  window.addEventListener('resize', () => { const before = drawn(); draw(); if (drawn() !== before) redraw(); });

  draw();
  return {
    // Shown in the Desktop view only; the Mobile view draws the phone width, so the pick waits until Desktop comes back.
    show(on) { const before = drawn(); box.hidden = !on; shown = on; if (!on) close(false); draw(); if (drawn() !== before) redraw(); },
    get width() { return width; },
  };
}
