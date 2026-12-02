// Stay after press on an On Press row (ours, not read): a press, or Enter or Space on the focused block, flips the
// block between held and not; held, it stays at Press's End, and the next press plays it back to rest. The block
// says which it is with aria-pressed. Without the switch the row plays while the pointer or key is down, as before.
// The published page and the export run these as text (animations.js MOTION_SCRIPT), so they use nothing from outside.
export function pressFlip(st, el, press) {
  if (!press?.stay) return;
  st.held = !st.held;
  el.setAttribute('aria-pressed', String(st.held));
}
export function pressHeld(st, press) { return press?.stay ? !!st.held : st.down; }
