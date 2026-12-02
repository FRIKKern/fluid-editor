// Phone only and Desktop only in Add Block (ours, not read on the oracle). Under Search a switch: in Mobile view 'Phone only',
// in Desktop view 'Desktop only'. With it on, the block picked is added as today and hidden on the other layout, one undo step
// with the add. Each view's switch keeps its state for the session (browser session storage; a storage that throws reads off).
const KEY = 'fe-add-only:v1';
const OTHER = { mobile: 'desktop', desktop: 'mobile' };
export const ONLY_LABEL = { mobile: 'Phone only', desktop: 'Desktop only' };

function read() {
  try { const v = JSON.parse(sessionStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
export const addOnly = {
  on: (view) => read()[view] === true,
  toggle(view) {
    const v = read();
    v[view] = !v[view];
    try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch {}
    return v[view];
  },
  // The switch's markup, for addBlockMenuHtml under Search.
  html: (view) => `<button type="button" class="am-only" role="switch" data-am="only" data-ours aria-checked="${addOnly.on(view)}"><span>${ONLY_LABEL[view]}</span><i aria-hidden="true"></i></button>`,
  // The layout the new block is hidden on when the switch is on in this view, else null.
  hides: (view) => (addOnly.on(view) ? OTHER[view] : null),
};

// The view a block shows in alone: 'mobile' when it is shown on the phone and hidden on desktop, 'desktop' the other way,
// else null. With a view given, whether the block shows only in that view.
export function onlyIn(block, view) {
  const l = block?.layout;
  const only = !l?.desktop || !l?.mobile ? null : l.desktop.hidden && !l.mobile.hidden ? 'mobile' : l.mobile.hidden && !l.desktop.hidden ? 'desktop' : null;
  return view ? only === view : only;
}
