// The Mobile view's width chip (ours, not read on the oracle): a small chip above the phone canvas reads the width it is
// drawn at and opens a list of phone widths. A pick redraws the canvas at that width, as a window resize would; the page,
// the undo list and the Desktop view are untouched. The width is kept for the session. Keys: Enter, Space or the arrows
// open the list; in it the arrows, Home and End move, Enter or Space picks, Escape or Tab closes.
// The fold line (ours): a dashed 'First screen' line across the canvas at the height that phone shows before a scroll,
// in the editor only (never in Preview or on the page). The list's 'Show first screen' switch turns it off for the session.
// Its 'Show phone bars' switch draws the phone's status and home bars over the canvas (phone-bars.js), off by default.
import { barsOf, underStatus } from './phone-bars.js';
export const PHONE_WIDTHS = [360, 375, 390, 414, 428];
export const FIRST_SCREEN = { 360: 640, 375: 667, 390: 844, 414: 896, 428: 926 };
const KEY = 'fluid-editor:phone-width:v1';
const FOLD_KEY = 'fluid-editor:fold-line:v1';
const BARS_KEY = 'fluid-editor:phone-bars:v1';
const DEFAULT = 428;

// The list's options, shared with the Desktop view's width chip (desk-width.js).
export function widthOptions(label, widths, name) {
  return `<div class="pw-options" role="listbox" aria-label="${label}">${widths.map((w) => `<button type="button" role="option" tabindex="-1" data-w="${w}">${name(w)}</button>`).join('')}</div>`;
}

function stored() {
  try { const w = Number(sessionStorage.getItem(KEY)); return PHONE_WIDTHS.includes(w) ? w : DEFAULT; } catch { return DEFAULT; }
}

export function bindPhoneWidth({ stage, redraw }) {
  let width = stored();
  let foldOn = true;
  try { foldOn = sessionStorage.getItem(FOLD_KEY) !== '0'; } catch {}
  let barsOn = false;
  try { barsOn = sessionStorage.getItem(BARS_KEY) === '1'; } catch {}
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
    + '<button type="button" class="pw-bars" role="switch" tabindex="-1">Show phone bars</button>';
  box.append(chip, list);
  stage.append(box);
  const options = [...list.querySelectorAll('[role="option"]')];
  const sw = list.querySelector('.pw-fold');
  const barsSw = list.querySelector('.pw-bars');
  const fold = document.createElement('div');
  fold.className = 'fold-line';
  fold.setAttribute('aria-hidden', 'true');
  fold.innerHTML = '<span>First screen</span>';
  const foldHost = document.createElement('div'); // clips the line to the stage, so a low line never adds scroll room
  foldHost.className = 'fold-host';
  foldHost.setAttribute('aria-hidden', 'true');
  foldHost.append(fold);
  const frame = stage.querySelector('#site-frame');
  // The phone bars: fixed over the frame's first screen while it scrolls; the amber rings move with their blocks.
  const barsHost = document.createElement('div');
  barsHost.className = 'bars-host';
  barsHost.setAttribute('aria-hidden', 'true');
  barsHost.innerHTML = '<div class="pb-status"><span class="pb-clock">9:41</span><span class="pb-sig"></span><span class="pb-bat"></span></div>'
    + '<div class="pb-home"><span></span></div><div class="pb-rings"></div>';
  const [statusBand, homeBand, rings] = barsHost.children;
  const placeBars = () => {
    barsSw.setAttribute('aria-checked', String(barsOn));
    const win = frame?.contentWindow, d = frame?.contentDocument;
    if (!shown || !barsOn || !win || !d || document.body.classList.contains('is-preview')) { barsHost.remove(); return; }
    const fr = frame.getBoundingClientRect(), st = stage.getBoundingClientRect();
    const x = Math.round(fr.left - st.left), y = Math.round(fr.top - st.top), w = `${Math.round(fr.width)}px`;
    const { top, bottom } = barsOf(width);
    Object.assign(statusBand.style, { left: `${x}px`, top: `${y}px`, width: w, height: `${top}px` });
    Object.assign(homeBand.style, { left: `${x}px`, top: `${y + FIRST_SCREEN[width] - bottom}px`, width: w, height: `${bottom}px` });
    homeBand.hidden = !bottom;
    const sy = win.scrollY || 0;
    const blocks = [...(d.querySelector('section[data-section-id]')?.querySelectorAll('.fe-block[data-block-id]') || [])]
      .map((el) => ({ id: el.dataset.blockId, r: el.getBoundingClientRect() }))
      .filter((b) => b.r.width && b.r.height) // hidden on the phone
      .map((b) => ({ ...b, top: b.r.top + sy }));
    const under = new Set(underStatus(blocks, width));
    rings.replaceChildren(...blocks.filter((b) => under.has(b.id)).map((b) => {
      const ring = document.createElement('div');
      ring.className = 'pb-ring';
      ring.dataset.for = b.id;
      Object.assign(ring.style, { left: `${x + Math.round(b.r.left)}px`, top: `${y + Math.round(b.r.top)}px`, width: `${Math.round(b.r.width)}px`, height: `${Math.round(b.r.height)}px` });
      ring.innerHTML = '<span>Under the status bar on phones</span>';
      return ring;
    }));
    if (!barsHost.isConnected) stage.append(barsHost);
  };
  // Over the canvas, under the section chrome and the toolbar; it moves with the canvas's scroll.
  const placeFold = () => {
    placeBars();
    sw.setAttribute('aria-checked', String(foldOn));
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
  new MutationObserver(placeFold).observe(document.body, { attributes: true, attributeFilter: ['class'] }); // Preview

  const draw = () => {
    stage.style.setProperty('--phone-width', `${width}px`);
    chip.textContent = `${width} px`;
    chip.setAttribute('aria-label', `Phone width, ${width} px`);
    for (const o of options) o.setAttribute('aria-selected', String(Number(o.dataset.w) === width));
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
    (options.find((o) => Number(o.dataset.w) === width) || options[0]).focus();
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
  barsSw.addEventListener('click', () => {
    barsOn = !barsOn;
    try { sessionStorage.setItem(BARS_KEY, barsOn ? '1' : '0'); } catch {}
    placeBars();
  });
  list.addEventListener('keydown', (e) => {
    if (e.target === barsSw) {
      if (e.key === 'Enter' || e.key === ' ') return; // the switch's own click
      if (e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); sw.focus(); return; }
      if (e.key === 'ArrowDown' || e.key === 'End') { e.preventDefault(); e.stopPropagation(); return; }
      if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); options[0].focus(); return; }
    }
    if (e.target === sw && e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); barsSw.focus(); return; }
    if (e.target === sw) {
      if (e.key === 'Enter' || e.key === ' ') return; // the switch's own click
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
