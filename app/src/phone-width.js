// The Mobile view's width chip (ours, not read on the oracle): a small chip above the phone canvas reads the width it is
// drawn at and opens a list of phone widths. A pick redraws the canvas at that width, as a window resize would; the page,
// the undo list and the Desktop view are untouched. The width is kept for the session. Keys: Enter, Space or the arrows
// open the list; in it the arrows, Home and End move, Enter or Space picks, Escape or Tab closes.
// The fold line (ours): a dashed 'First screen' line across the canvas at the height that phone shows before a scroll,
// in the editor only (never in Preview or on the page). The list's 'Show first screen' switch turns it off for the session.
// Under it, 'Show phone bars' draws a phone's status and home bars over the canvas (phone-bars.js), in Preview too, turned
// with Rotate (preview-bars.js).
import { barsKept, keepBars, drawBars } from './phone-bars.js';
import { drawPreviewBars } from './preview-bars.js';
export const PHONE_WIDTHS = [360, 375, 390, 414, 428];
export const FIRST_SCREEN = { 360: 640, 375: 667, 390: 844, 414: 896, 428: 926 };
const KEY = 'fluid-editor:phone-width:v1';
const FOLD_KEY = 'fluid-editor:fold-line:v1';
const DEFAULT = 428;

// The list's options, shared with the Desktop view's width chip (desk-width.js).
export function widthOptions(label, widths, name) {
  return `<div class="pw-options" role="listbox" aria-label="${label}">${widths.map((w) => `<button type="button" role="option" tabindex="-1" data-w="${w}">${name(w)}</button>`).join('')}</div>`;
}

// The width a person picked this session, or null when none is (Check Page's tap rows, page-check.js).
export function pickedWidth() {
  try { const w = Number(sessionStorage.getItem(KEY)); return PHONE_WIDTHS.includes(w) ? w : null; } catch { return null; }
}

// The width the phone canvas is drawn at: the pick, or the stage's width when that is narrower (the frame shrinks to it).
// Preview's Rotate draws it sideways at its own width, so the chip keeps the pick there.
export function phoneDrawnWidth(pick, room, sideways = false) {
  return room > 0 && room < pick && !sideways ? Math.round(room) : pick;
}

function stored() {
  try { const w = Number(sessionStorage.getItem(KEY)); return PHONE_WIDTHS.includes(w) ? w : DEFAULT; } catch { return DEFAULT; }
}

export function bindPhoneWidth({ stage, redraw }) {
  let width = stored();
  let foldOn = true;
  try { foldOn = sessionStorage.getItem(FOLD_KEY) !== '0'; } catch {}
  let shown = false;
  const box = document.createElement('div');
  box.className = 'phone-width';
  box.hidden = true;
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'pw-chip';
  chip.setAttribute('aria-haspopup', 'listbox');
  chip.setAttribute('aria-expanded', 'false');
  const list = document.createElement('div');
  list.className = 'pw-list';
  list.hidden = true;
  list.innerHTML = widthOptions('Phone width', PHONE_WIDTHS, (w) => `${w} px`)
    + '<button type="button" class="pw-fold" role="switch" tabindex="-1">Show first screen</button>'
    + '<button type="button" class="pw-fold pw-bars" role="switch" tabindex="-1">Show phone bars</button>';
  box.append(chip, list);
  stage.append(box);
  const options = [...list.querySelectorAll('[role="option"]')];
  const sw = list.querySelector('.pw-fold'), barsSw = list.querySelector('.pw-bars'), sws = [sw, barsSw];
  let barsOn = barsKept();
  const barsHost = document.createElement('div');
  barsHost.className = 'bars-host';
  barsHost.setAttribute('aria-hidden', 'true');
  const fold = document.createElement('div');
  fold.className = 'fold-line';
  fold.setAttribute('aria-hidden', 'true');
  fold.innerHTML = '<span>First screen</span>';
  const foldHost = document.createElement('div'); // clips the line to the stage, so a low line never adds scroll room
  foldHost.className = 'fold-host';
  foldHost.setAttribute('aria-hidden', 'true');
  foldHost.append(fold);
  const frame = stage.querySelector('#site-frame');
  // Over the canvas, under the section chrome and the toolbar; it moves with the canvas's scroll.
  const placeFold = () => {
    name();
    // No room right of the phone (a narrow window, view-fit.js): the chip comes inside, top left, as the Desktop width chip.
    const fq = frame?.getBoundingClientRect(), sq = stage.getBoundingClientRect();
    box.classList.toggle('is-inside', !!fq && !box.hidden && fq.right - sq.left + 22 + box.offsetWidth + 8 > sq.width);
    sw.setAttribute('aria-checked', String(foldOn));
    barsSw.setAttribute('aria-checked', String(barsOn));
    if (document.body.classList.contains('is-preview')) drawPreviewBars(barsHost, { stage, frame, width, turned: stage.classList.contains('is-sideways'), on: shown && barsOn });
    else drawBars(barsHost, { stage, frame, width, screen: FIRST_SCREEN[width], on: shown && barsOn });
    const win = frame?.contentWindow;
    if (!shown || !foldOn || !win || document.body.classList.contains('is-preview')) { foldHost.remove(); return; }
    const fr = frame.getBoundingClientRect(), st = stage.getBoundingClientRect();
    fold.style.left = `${Math.round(fr.left - st.left)}px`;
    fold.style.width = `${Math.round(fr.width)}px`;
    fold.style.top = `${Math.round(fr.top - st.top + FIRST_SCREEN[width] - (win.scrollY || 0))}px`;
    if (!foldHost.isConnected) stage.append(foldHost);
  };
  const watchFrame = () => frame?.contentWindow?.addEventListener('scroll', placeFold, { passive: true });
  frame?.addEventListener('load', () => { watchFrame(); placeFold(); });
  if (frame?.contentDocument?.readyState === 'complete' && frame.contentDocument.URL !== 'about:blank') watchFrame();
  window.addEventListener('resize', placeFold);
  new window.ResizeObserver(() => name()).observe(stage); // a side panel opening narrows the stage too
  new MutationObserver(placeFold).observe(document.body, { attributes: true, attributeFilter: ['class'] }); // Preview
  new MutationObserver(placeFold).observe(stage, { attributes: true, attributeFilter: ['class'] }); // Rotate (preview-device.js)

  // The chip names the width the author sees: the pick, or the stage's own width when the window is narrower than it
  // (the frame shrinks to the stage, so at a 390 window a kept 428 is drawn 390 wide). The pick stays kept for a wider window.
  const drawnWidth = () => phoneDrawnWidth(width, stage.clientWidth, stage.classList.contains('is-sideways'));
  const name = () => {
    const w = drawnWidth();
    if (chip.textContent === `${w} px`) return;
    chip.textContent = `${w} px`;
    chip.setAttribute('aria-label', `Phone width, ${w} px`);
    for (const o of options) o.setAttribute('aria-selected', String(Number(o.dataset.w) === w));
  };
  const draw = () => {
    stage.style.setProperty('--phone-width', `${width}px`);
    chip.textContent = '';
    name();
  };
  const close = (focusChip) => {
    if (list.hidden) return;
    list.hidden = true;
    chip.setAttribute('aria-expanded', 'false');
    if (focusChip) chip.focus();
  };
  const open = () => {
    list.hidden = false;
    chip.setAttribute('aria-expanded', 'true');
    (options.find((o) => Number(o.dataset.w) === drawnWidth()) || options[0]).focus();
  };
  const pick = (w) => {
    close(true);
    if (w === width) return;
    width = w;
    try { sessionStorage.setItem(KEY, String(w)); } catch {}
    draw();
    redraw();
    requestAnimationFrame(placeFold);
  };

  chip.addEventListener('click', () => (list.hidden ? open() : close(false)));
  chip.addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    if (list.hidden) open(); else close(true);
  });
  list.addEventListener('click', (e) => { const o = e.target.closest('[data-w]'); if (o) pick(Number(o.dataset.w)); });
  sw.addEventListener('click', () => {
    foldOn = !foldOn;
    try { sessionStorage.setItem(FOLD_KEY, foldOn ? '1' : '0'); } catch {}
    placeFold();
  });
  barsSw.addEventListener('click', () => { barsOn = !barsOn; keepBars(barsOn); placeFold(); });
  list.addEventListener('keydown', (e) => {
    const k = sws.indexOf(e.target);
    if (k >= 0) {
      if (e.key === 'Enter' || e.key === ' ') return; // the switch's own click
      if (e.key === 'ArrowDown' && k < sws.length - 1) { e.preventDefault(); e.stopPropagation(); sws[k + 1].focus(); return; }
      if (e.key === 'ArrowUp' && k > 0) { e.preventDefault(); e.stopPropagation(); sws[k - 1].focus(); return; }
      if (e.key === 'ArrowUp' || e.key === 'End') { e.preventDefault(); e.stopPropagation(); options[options.length - 1].focus(); return; }
      if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); options[0].focus(); return; }
    }
    if (e.key === 'ArrowDown' && document.activeElement === options[options.length - 1]) { e.preventDefault(); e.stopPropagation(); sw.focus(); return; }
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

  draw();
  placeFold();
  return {
    // Shown in the Mobile view only; leaving it closes the list.
    show(on) { box.hidden = !on; shown = on; if (!on) close(false); requestAnimationFrame(placeFold); },
    get width() { return width; },
  };
}
