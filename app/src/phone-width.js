// The Mobile view's width chip (ours, not read on the oracle): a small chip above the phone canvas reads the width it is
// drawn at and opens a list of phone widths. A pick redraws the canvas at that width, as a window resize would; the page,
// the undo list and the Desktop view are untouched. The width is kept for the session. Keys: Enter, Space or the arrows
// open the list; in it the arrows, Home and End move, Enter or Space picks, Escape or Tab closes.
export const PHONE_WIDTHS = [360, 375, 390, 414, 428];
const KEY = 'fluid-editor:phone-width:v1';
const DEFAULT = 428;

function stored() {
  try { const w = Number(sessionStorage.getItem(KEY)); return PHONE_WIDTHS.includes(w) ? w : DEFAULT; } catch { return DEFAULT; }
}

export function bindPhoneWidth({ stage, redraw }) {
  let width = stored();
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
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Phone width');
  list.hidden = true;
  list.innerHTML = PHONE_WIDTHS.map((w) => `<button type="button" role="option" tabindex="-1" data-w="${w}">${w} px</button>`).join('');
  box.append(chip, list);
  stage.append(box);
  const options = [...list.children];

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

  draw();
  return {
    // Shown in the Mobile view only; leaving it closes the list.
    show(on) { box.hidden = !on; if (!on) close(false); },
    get width() { return width; },
  };
}
