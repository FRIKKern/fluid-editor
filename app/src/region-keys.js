// F6 and Shift+F6 between the editor's regions (J14). Ours, not read on the oracle. In the order top bar, canvas, the open
// panel (block Edit panel, Edit Section, Site Styles, Layers or Add Block) and the block toolbar, skipping what is not shown,
// and round. Each region takes the focus back where it was left: the top bar on its last button used, a panel on its last
// control, else its first; the canvas and the toolbar are the editor's to enter (the selected block, or the first section's
// chrome; the toolbar's first button). A short label is read out. It works while writing in a Text too: the edit stays open.
// Not in a dialog, which keeps the focus inside.
export const isRegionKey = (e) => e.key === 'F6' && !e.metaKey && !e.ctrlKey && !e.altKey;

// The region after (or, back, before) current among those shown, round; from none: the first (or, back, the last).
export function nextRegion(shown, current, back = false) {
  const n = shown.length;
  if (!n) return null;
  const at = shown.indexOf(current);
  if (at < 0) return shown[back ? n - 1 : 0];
  return shown[(at + (back ? -1 : 1) + n) % n];
}

const visible = (el) => !!el && el.isConnected && !el.closest('[hidden]') && el.getClientRects().length > 0;
const FOCUSABLE = 'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
const first = (root) => [...root.querySelectorAll(FOCUSABLE)].find(visible) || null;

// Read out, not shown: a status line off the screen.
function reader(doc) {
  let box = null;
  return (text) => {
    if (!box?.isConnected) {
      box = doc.createElement('div');
      box.className = 'region-say';
      box.setAttribute('role', 'status');
      Object.assign(box.style, { position: 'fixed', left: '-10000px', top: '0', width: '1px', height: '1px', overflow: 'hidden' });
      doc.body.append(box);
    }
    box.textContent = '';
    box.textContent = text;
  };
}

// regions(): [{ name, label, el, shown, enter?, owns? }] in order. el is the region's box in the editor's document; owns(a)
// says a focused element outside it is the region's too (the canvas: its frame and the section chrome). enter() focuses the
// region itself; without one the region's last focused control is taken, else its first. say(text) reads the label out.
export function regionKeys({ doc, regions, say = reader(doc), leave = () => {} }) {
  const kept = new Map();
  const list = () => regions().filter((r) => r.shown);
  const of = (a) => regions().find((r) => r.el?.contains(a) || r.owns?.(a)) || null;
  doc.addEventListener('focusin', (e) => { const r = of(e.target); if (r && !r.enter) kept.set(r.name, e.target); }, true);
  const modal = () => [...doc.querySelectorAll('[aria-modal="true"]')].some(visible);
  const go = (r) => {
    if (r.enter) return r.enter();
    const k = kept.get(r.name);
    const to = k && k !== r.el && r.el.contains(k) && visible(k) && !k.disabled ? k : first(r.el) || r.el;
    if (to === r.el && !to.hasAttribute('tabindex')) to.tabIndex = -1;
    to.focus({ preventScroll: true });
  };
  return {
    key(e) {
      if (!isRegionKey(e) || modal()) return false;
      const a = doc.activeElement, now = of(a);
      // A dialog of its own (a popover, a confirm) keeps the focus: only the regions' own boxes let F6 through.
      const box = a?.closest?.('[role="dialog"], [role="alertdialog"]');
      if (box && !(now && (now.el === box || box.contains(now.el) || now.el.contains(box)))) return false;
      const shown = list(), to = nextRegion(shown.map((r) => r.name), now?.name, e.shiftKey);
      if (!to) return false;
      e.preventDefault(); e.stopPropagation();
      if (now && now.name !== to) leave(now.name);
      const r = shown.find((x) => x.name === to);
      go(r);
      say(r.label);
      return true;
    },
  };
}
