// Preview's phone on its side (ours, not read on the oracle): in Preview with the Mobile view on, the phone width chip stays
// above the canvas and a Rotate button beside it turns the phone sideways. Turned, the canvas is drawn at the phone's height
// as its width (the first screen heights in phone-width.js, 667 to 926), past the phone breakpoint, as a turned phone shows
// the page. Rotate again, or leaving Preview, draws the phone upright; the editing view is never drawn turned.
import { FIRST_SCREEN } from './phone-width.js';
import { tabletSideways } from './tablet-width.js';

// The width a phone, or a tablet (tablet-width.js), of this width shows the page at when turned sideways.
export function sideways(width) {
  return FIRST_SCREEN[width] || tabletSideways(width) || width;
}

export function bindPreviewDevice({ stage, phoneWidth, redraw }) {
  let turned = false;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pd-rotate';
  button.textContent = 'Rotate';
  button.setAttribute('aria-pressed', 'false');
  button.hidden = true;
  const draw = () => {
    stage.style.setProperty('--phone-side', `${sideways(phoneWidth.width)}px`);
    stage.classList.toggle('is-sideways', turned);
    button.setAttribute('aria-pressed', String(turned));
    button.setAttribute('aria-label', turned ? 'Rotate, phone sideways' : 'Rotate, phone upright');
  };
  const turn = (on) => {
    if (on === turned) return;
    turned = on;
    draw();
    redraw();
  };
  button.addEventListener('click', () => turn(!turned));
  // Enter and Space are the button's own click; the editor's keys do not take them.
  button.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
  draw();
  return {
    button,
    // Shown in Preview only; leaving it draws the phone upright.
    preview(on) { button.hidden = !on; if (!on) turn(false); },
    // A width picked on the chip turns at its own height.
    draw,
  };
}
