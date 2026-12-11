// The Desktop view's width chip (ours, not read on the oracle): as the phone chip (phone-width.js), a chip above the canvas
// reads the width it is drawn at and opens a list: Fit to window (the stage's own width), Tablet 768 and Tablet 834 (tablet-width.js),
// 1024, 1280, 1440 and 1920. A tablet width reads 'Tablet 768', with a note under the chip that the desktop layout is drawn
// at 768 px; in Preview a Rotate beside the chip turns it to its landscape (1024 or 1194). A pick redraws the
// canvas at that width, centred on grey, as a window resize would; the page, the undo list and the Mobile view are untouched,
// and Preview keeps it. The width is kept for the session. Keys as the phone chip's.
// A width wider than the stage is not scaled down: the chrome's places are read 1:1 off the frame, so it is greyed in the
// list with its reason under it, 'Needs a window at least 1360 px wide' (view-fit.js), read with it as its description, and
// a kept pick the window no longer fits draws at Fit until it does again.
import { widthOptions } from './phone-width.js';
import { TABLET_WIDTHS, deskWidthName, tabletSideways } from './tablet-width.js';
import { needsWindow } from './view-fit.js';

export const DESK_WIDTHS = [1024, 1280, 1440, 1920];
const ALL = [...TABLET_WIDTHS, ...DESK_WIDTHS];
const KEY = 'fluid-editor:desk-width:v1';

// The chip's list: Fit, the tablet widths, then the desktop ones.
export function deskWidthListHtml() {
  return widthOptions('Desktop width', [0, ...ALL], deskWidthName);
}

function stored() {
  try { const w = Number(sessionStorage.getItem(KEY)); return ALL.includes(w) ? w : 0; } catch { return 0; }
}

export function bindDeskWidth({ stage, redraw }) {
  let width = stored(); // 0: Fit
  let shown = false;
  let previewing = false;
  let turned = false; // Preview's Rotate: a tablet width drawn at its landscape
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
  list.innerHTML = deskWidthListHtml();
  const rotate = document.createElement('button');
  rotate.type = 'button';
  rotate.className = 'pd-rotate';
  rotate.textContent = 'Rotate';
  rotate.hidden = true;
  const note = document.createElement('div');
  note.className = 'dw-note';
  note.hidden = true;
  box.append(chip, rotate, note, list);
  stage.append(box);
  const options = [...list.querySelectorAll('[role="option"]')];
  for (const o of options) { // the name stays the width; a greyed one's reason is its description
    o.setAttribute('aria-label', o.textContent);
    const why = document.createElement('span');
    why.className = 'pw-why';
    why.id = `bp-why-${o.dataset.w}`; // bp-: an id Markdown's raw HTML may not take (markdown.js PAGE_ID)
    why.hidden = true;
    o.append(why);
  }
  const room = () => stage.clientWidth;
  const tablet = () => TABLET_WIDTHS.includes(width);
  const wanted = () => (turned && tablet() ? tabletSideways(width) : width);
  const drawn = () => (shown && wanted() && wanted() <= room() ? wanted() : 0);

  const draw = () => {
    const w = drawn();
    stage.classList.toggle('is-deskw', !!w);
    if (w) stage.style.setProperty('--desk-width', `${w}px`); else stage.style.removeProperty('--desk-width');
    const t = !!w && tablet();
    chip.textContent = deskWidthName(w ? width : 0);
    chip.setAttribute('aria-label', `Desktop width, ${chip.textContent}`);
    box.classList.toggle('is-tablet', shown && tablet()); // Preview keeps the chip, so Rotate can turn it back
    note.hidden = !t;
    note.textContent = t ? `Tablet: desktop layout at ${w} px` : '';
    rotate.hidden = !previewing || !shown || !tablet();
    rotate.setAttribute('aria-pressed', String(turned));
    rotate.setAttribute('aria-label', turned ? 'Rotate, tablet sideways' : 'Rotate, tablet upright');
    for (const o of options) {
      const ow = Number(o.dataset.w);
      o.setAttribute('aria-selected', String(ow === width));
      const off = ow > room(), why = o.querySelector('.pw-why');
      o.setAttribute('aria-disabled', String(off));
      why.hidden = !off;
      why.textContent = off ? needsWindow(ow, stage) : '';
      if (off) o.setAttribute('aria-describedby', why.id); else o.removeAttribute('aria-describedby');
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
    turned = false;
    try { if (w) sessionStorage.setItem(KEY, String(w)); else sessionStorage.removeItem(KEY); } catch {}
    draw();
    if (drawn() !== before) redraw();
  };

  const redrawn = (change) => { const before = drawn(); change(); draw(); if (drawn() !== before) redraw(); };
  rotate.addEventListener('click', () => redrawn(() => { turned = !turned; }));
  // Enter and Space are the button's own click; the editor's keys do not take them.
  rotate.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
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
    // Rotate shows in Preview only; leaving it draws the tablet upright.
    preview(on) { redrawn(() => { previewing = on; if (!on) turned = false; }); },
    get width() { return width; },
  };
}
