import { stepId, UNDO_LIMIT } from './step-labels.js';
// A block panel's Stroke choices (No Stroke, Solid, Dashed) are one Tab stop, as on the oracle (CAP-T12STROKEKEYS.json, a Text
// block, R4 and R5 alike; R3 read the Tabs only). Tab from the field before reaches the picked choice, and the next Tab leaves the
// group; Shift+Tab comes back to the picked one. With the focus on a choice, ArrowRight and ArrowDown pick the next one and
// ArrowLeft and ArrowUp the one before, the focus on it. The markup gives only the picked choice tabindex 0 (block-panel.js
// strokeSegs). The key stops at the panel, so the block does not move. The click draws the panel again, so the focus then goes
// to the choice it picked, found again by its place among the panel's choices.
// Not read: an arrow past the last choice or before the first (ours goes round, as a group of native radio inputs does, which the
// oracle's are), Shift or another modifier with an arrow, other block kinds (every panel that draws strokeSegs gets this), the
// phone view.
// The Thickness choices (S, M, L and the custom one) are one Tab stop the same way (CAP-T12THICKKEYS.json, J1 to J3): the arrows
// go round all four, and an arrow onto the custom one shows its range with the size it left (setDesign in editor.js). The
// oracle keeps that size checked while the custom choice has the focus, and so does ours (thickness() in block-panel.js,
// CAP-T12THICKPICK.json).
// Not read: undo steps per arrow, a modifier with an arrow, other block kinds (every panel that draws thickness() gets this).
// The Padding choices (S, M, L and the custom one, under a background or a stroke) are one Tab stop too (CAP-T12PADKEYS.json, K1 to
// K4), but only ArrowLeft and ArrowRight move them, round all four; ArrowDown and ArrowUp do nothing (they still stop here, so the
// block does not move). An arrow onto the custom one picks it, with the size it left (setDesign in editor.js).
// Not read: undo steps per arrow, a modifier with an arrow, other block kinds (every panel that draws padRows gets this).
export const STROKE = '[role=radio][data-dset="stroke"]';
export const THICKNESS = '[data-rove="thickness"] > [role=radio]';
export const PADDING = '[data-rove="pad"] > [role=radio]';
// Corner's Uniform and Individual choice the same way as Padding's (CAP-T12CORNERKEYS.json, K1 and K2): ArrowLeft and ArrowRight
// move and pick, ArrowDown and ArrowUp do nothing. Not read: an arrow past either end (ours goes round, as Padding's does on the
// oracle), undo steps, a modifier, other block kinds (every panel that draws stackCornerRow gets this: Text, Video, the Stack).
export const CORNER = '[data-rove="corner"] > [role=radio]';
export function strokeArrows(panel) {
  panel.addEventListener('keydown', (e) => {
    const sel = [STROKE, THICKNESS, PADDING, CORNER].find((s) => e.target.closest?.(s));
    const t = sel && e.target.closest(sel);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!t || !step || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    if ((sel === PADDING || sel === CORNER) && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) return;
    const group = [...t.parentElement.querySelectorAll(sel)];
    const to = group[(group.indexOf(t) + step + group.length) % group.length];
    const k = [...panel.querySelectorAll(sel)].indexOf(to);
    to.click();
    [...panel.querySelectorAll(sel)][k]?.focus();
  });
  // A real press on a Thickness choice leaves the focus on it, as on the oracle (CAP-T12THICKPICK.json, K1 and K2: on M, then on
  // the custom one). The click draws the panel again first (editor.js listens before this), so the choice is found again by its
  // place in its old group. Only a press (detail > 0): the arrows' and the checks' click() focus as they need. Not read for the
  // other groups.
  panel.addEventListener('click', (e) => {
    const t = e.detail > 0 && e.target.closest?.(THICKNESS);
    if (!t || panel.contains(t)) return;
    const k = [...t.parentElement.querySelectorAll(':scope > [role=radio]')].indexOf(t);
    [...panel.querySelectorAll(THICKNESS)][k]?.focus();
  });
}
// Every other choice group in the block panel (a role=radiogroup with no rule of its own: Social Links' Border, Style, Alignment
// and Size, Embed's Embed as, an accordion's alignment and S, M, L rows, a Stack's Direction and Position, Blur type, Image mode,
// a form's Button Alignment and First Input Highlight, and the like) takes the Stroke rule: one Tab stop on its picked choice (the
// first when none is), ArrowRight and ArrowDown pick the next and ArrowLeft and ArrowUp the one before, round, Home and End the
// ends, each a pick as a press is; the key stops at the panel, so the block stays. Ours, not read on the oracle. A group that
// carries data-rove or whose choices bring their own tabindex keeps its own rule. The panel's markup does not set the stops: each
// draw is marked here (data-rove="any"), so new groups need nothing.
export const ANY = '[data-rove="any"]';
const choices = (g) => [...g.querySelectorAll('[role=radio]')].filter((r) => r.closest('[role=radiogroup]') === g && !r.disabled);
const markGroups = (panel) => {
  for (const g of panel.querySelectorAll('[role=radiogroup]')) {
    const own = g.dataset.rove && g.dataset.rove !== 'any';
    const rs = choices(g);
    if (own || !rs.length || (!g.dataset.rove && rs.some((r) => r.hasAttribute('tabindex')))) continue;
    g.dataset.rove = 'any';
    const on = rs.find((r) => r.getAttribute('aria-checked') === 'true') || rs[0];
    for (const r of rs) r.tabIndex = r === on ? 0 : -1;
  }
};
// The choice a key moves to among n, from the one at at: the arrows go round, Home and End to the ends; any other key, or one
// with a modifier, null. Edit Section's Background type, Gradient type and Pattern, Add a Section's View size and the top
// bar's Device take the same rule (editor.js binds choiceArrows to their panels; ours, not read).
export function choiceIndex(key, at, n, mod = {}) {
  if (mod.metaKey || mod.ctrlKey || mod.altKey || mod.shiftKey || !(n > 0) || at < 0 || at >= n) return null;
  const k = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: n - 1 }[key];
  return k === undefined ? null : (k + n) % n;
}
export function choiceArrows(panel) {
  markGroups(panel);
  new MutationObserver(() => markGroups(panel)).observe(panel, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-checked'] });
  panel.addEventListener('keydown', (e) => {
    const g = e.target.closest?.(ANY), t = g && e.target.closest('[role=radio]');
    if (!t || t.closest('[role=radiogroup]') !== g) return;
    const rs = choices(g), k = choiceIndex(e.key, rs.indexOf(t), rs.length, e);
    if (k === null) return;
    e.preventDefault(); e.stopPropagation();
    const to = rs[k];
    // The pick may draw the panel again: the group is found again by its name and place among the groups of that name.
    const name = g.getAttribute('aria-label'), same = (root) => [...root.querySelectorAll(ANY)].filter((x) => x.getAttribute('aria-label') === name);
    const gi = same(panel).indexOf(g), ri = rs.indexOf(to);
    to.click();
    if (to.isConnected) { to.focus(); return; }
    markGroups(panel);
    const ng = same(panel)[gi];
    (ng && choices(ng)[ri])?.focus();
  });
}
// Tab from the Corner field after typing goes to the next stop as drawn before the value lands, which the redraw would drop
// to the body: on a Video at 0, typing 20 then Tab reaches the Uniform/Individual choice, not the Reset button the value brings
// (CAP-T12VIDEOCORNER.json, sessions 1 and 2). Shift+Tab after typing goes to the stop before it, found again among the stops
// that share its key by place (a fill and a stroke both have a Color swatch: Shift+Tab goes to the stroke's). With 0 typed over
// 20, Tab goes to the row's Reset, hidden (tabindex -1, opacity 0, aria-hidden); Tab from it goes on to the choice, and
// Shift+Tab from there skips it (CAP-T12CORNERTAB.json, sessions 1 to 4). It stays in the form, hidden, when the focus leaves it
// (R in sessions 3 and 4), up to the panel's next redraw; a window switch away and back leaves the focus on it, and Enter on
// it puts the focus in the Corner field with no step (CAP-T12CORNERRESET.json, W and E in sessions C2 and C3; the switch as
// the page sees one: blur and focusout, then focus and focusin). A Text's or the Stack's field takes the same rule: not read.
const stopKey = (x) => (x.dataset.stack ? `[data-stack="${x.dataset.stack}"]` : x.dataset.btab ? `[data-btab="${x.dataset.btab}"]` : x.dataset.shapeAct ? `[data-shape-act="${x.dataset.shapeAct}"]` : x.getAttribute('aria-label') ? `[aria-label="${CSS.escape(x.getAttribute('aria-label'))}"]` : null);
const hiddenReset = (panel) => {
  const at = panel.querySelector('input[data-stack-field="corner"]')?.closest('.st-corner-field');
  if (!at) return null;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'st-corner-reset'; b.tabIndex = -1; b.textContent = '×'; b.style.cssText = 'opacity:0;pointer-events:none';
  b.setAttribute('aria-label', 'Reset to default value'); b.setAttribute('aria-hidden', 'true');
  b.addEventListener('click', () => panel.querySelector('input[data-stack-field="corner"]')?.focus());
  at.append(b);
  return b;
};
export function cornerFieldTab(panel) {
  panel.addEventListener('keydown', (e) => {
    const f = e.target;
    if (e.key !== 'Tab' || e.metaKey || e.ctrlKey || e.altKey || !f.matches?.('input[data-stack-field="corner"]') || f.value === f.defaultValue) return;
    const all = [...panel.querySelectorAll('button, input, select, textarea, [tabindex]')].filter((x) => x.tabIndex >= 0 && !x.disabled && x.getClientRects().length);
    const next = all[all.indexOf(f) + (e.shiftKey ? -1 : 1)], key = next && stopKey(next);
    if (!key) return;
    const nth = [...panel.querySelectorAll(key)].indexOf(next);
    e.preventDefault();
    f.dispatchEvent(new Event('change', { bubbles: true }));
    const to = panel.querySelectorAll(key)[nth] || (key === '[data-stack="cornerreset"]' ? hiddenReset(panel) : null);
    to?.focus({ preventScroll: true });
  });
}
// The Background switch (a checkbox): the first Space or Enter after Edit opened the panel does nothing; then each Space turns
// it over, and Enter never does; the focus stays on it (CAP-T12BGKEYS.json: G in sessions 1 to 4, Enter first in 2 and 4). A
// wait, an arrow key or Tab away and back before it don't use up that first press; after it, Tab away and back doesn't bring it
// back (J, K, M, P: read once each). Not read: other block kinds, the panel opened again on the same block, the phone view.
let bgFresh = true;
export const bgKeysFresh = () => { bgFresh = true; };
export function backgroundKeys(panel) {
  let eat = false;
  const on = (e) => e.target.matches?.('input[type="checkbox"][data-design="background"]') && !e.metaKey && !e.ctrlKey && !e.altKey;
  panel.addEventListener('keydown', (e) => {
    if (!on(e) || (e.key !== ' ' && e.key !== 'Enter') || !bgFresh) return;
    bgFresh = false;
    if (e.key === ' ') { e.preventDefault(); eat = true; }
  });
  // Holding back the keydown is enough in Chrome (review-3 plant a); the keyup, where a checkbox turns over, is held back too.
  panel.addEventListener('keyup', (e) => { if (eat && e.key === ' ') { e.preventDefault(); eat = false; } });
}
// Arrow keys on the Thickness range under a second apart are one undo step, as on the oracle (CAP-T12THICKJOIN.json, a Text,
// sessions O1 to O3: keys 0.3 and 0.95 s apart join, 1.1, 1.3, 2.3 and 3 s apart are a step each; G of CAP-T12THICKUNDO.json),
// as Wave Intensity's keys are (scrolling-panel.js DRAG_PAUSE). A Shift+Tab and Tab between two keys 0.15 s apart do not end
// the run (P). A press, a Cmd+Z or Cmd+Shift+Z, or another step in between does. Each key is measured from the one before.
// Another step is known by its step id, not by its text: one that leaves the very text the run started from still ends it
// (ours; a change typed in the Thickness field and typed back is one way).
// Not read: keys that join and end where they began (ours keeps the step, as Wave Intensity's), the phone view, other block
// kinds, the other ranges.
export function thickKeys(panel, wait = 1000) {
  let keyed = false, last = null;
  panel.addEventListener('keydown', (e) => { if (e.target.matches?.('input[type="range"][data-design="strokePx"]')) keyed = true; }, true);
  addEventListener('pointerdown', () => { keyed = false; last = null; }, true);
  // where: the block and view; before: the model before this key; stack: the undo stack; runs: undos and redos so far.
  // Returns the step to take: the last key's when this key joins it (that step is taken off the stack), else this key's own.
  // The last key's step is the stack's top only when exactly one named step came since it was asked for (its own; a key that
  // changed nothing has none) and the stack grew by that one, so a step pushed past pushStep ends the run too.
  return (where, before, stack, runs) => {
    const t = performance.now(), own = last && stepId() === last.id + 1 && stack.length === Math.min(last.len + 1, UNDO_LIMIT);
    const join = keyed && own && last.where === where && last.runs === runs && stack.at(-1) === last.from && t - last.t < wait;
    if (join) stack.pop();
    const from = join ? last.from : before;
    last = keyed ? { where, from, runs, t, id: stepId(), len: stack.length } : null;
    return from;
  };
}
