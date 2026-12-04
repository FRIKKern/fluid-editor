// A published form's steps (form-steps.js) live in the browser history (ours, as apps keep their steps on Back;
// decision 0005). Each Next adds an entry, its address #form-<block id>&step=2, so Back (a phone's back swipe) shows
// the earlier step with its answers and Forward the later one if the steps before it still pass. Back on the form goes
// back over those entries; a reload opens the named step when the earlier steps' required fields are filled (form-draft.js
// keeps them), else step 1. A send replaces the entry, and a sent form is left alone by Back and Forward. The steps ride
// in history.state.feFormSteps ({ [id]: { n, depth } }) beside page-state.js's own, so a #anchor entry moves no form.
// The canvas, Preview, a one-file export and a Lightbox copy add no entries. It reaches the form through
// window.__feFormSteps (bindFormSteps) and names nothing outside itself.

// The step (from 1) the address names for form formId: 1 when it names the form without a step, null for no or another form.
export function stepFromHash(hash, formId) {
  const h = String(hash || ''), cut = h.indexOf('&step='), head = cut < 0 ? h : h.slice(0, cut);
  if (!head.startsWith('#form-')) return null;
  let id = head.slice(6);
  try { id = decodeURIComponent(id); } catch { /* the hash as written */ }
  if (id !== String(formId)) return null;
  const n = cut < 0 ? 1 : Number(h.slice(cut + 6));
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

// The address of step n (from 1) of form formId.
export function stepHash(formId, n) {
  return `#form-${encodeURIComponent(formId)}${n > 1 ? `&step=${n}` : ''}`;
}

export function bindStepHistory(doc, fromHash, toHash) {
  const win = doc.defaultView;
  if (win.__formStepHistory) return;
  win.__formStepHistory = true;
  const live = () => !win.frameElement && !doc.body.classList.contains('is-preview') && !doc.querySelector('main[data-page]');
  const api = () => win.__feFormSteps;
  const idOf = (f) => (f.closest('.form-lightbox') ? '' : (f.closest('.sqs-block-form')?.id || '').replace(/^block-/, ''));
  const forms = () => [...doc.querySelectorAll('form.fe-form.has-steps')].filter(idOf);
  const sent = (f) => !!f.parentNode?.classList?.contains('is-submitted');
  const base = () => { const s = win.history.state; return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; };
  const kept = (id) => base().feFormSteps?.[id];
  const urlOf = (id, i) => win.location.pathname + win.location.search + (i > 0 ? toHash(id, i + 1) : '');
  // This entry's state with form id at step i (from 0), depth entries of its own above where it started; null drops it.
  const stateOf = (id, i, depth) => {
    const s = { ...base() }, all = { ...(s.feFormSteps || {}) };
    if (i === null) delete all[id]; else all[id] = { n: i + 1, depth };
    s.feFormSteps = all;
    return s;
  };
  const replace = (id, i, depth) => { try { win.history.replaceState(stateOf(id, i, depth), '', urlOf(id, i ?? 0)); } catch {} };
  const quietlyHeld = (s) => [...s.querySelectorAll('input, select, textarea')].some((c) => c.willValidate && !c.validity.valid);
  const at = new WeakMap();
  // A form first seen: the step the address names, when every step before it passes.
  const opened = (f) => {
    const s = api(), id = idOf(f), n = fromHash(win.location.hash, id);
    if (!s || !n || n < 2 || sent(f)) return;
    const steps = s.stepsIn(f), want = Math.min(n, steps.length) - 1, i = steps.slice(0, want).some(quietlyHeld) ? 0 : want;
    if (i !== (+f.dataset.step || 0)) { at.set(f, i); s.show(f, i, false); }
    replace(id, i, 0);
  };
  let ready = false;
  // Next, Back, the bar's done steps and a send from an earlier step all move data-step: the history follows.
  const seen = () => {
    if (!ready || !live()) return;
    for (const f of forms()) {
      const i = +f.dataset.step || 0, was = at.get(f), id = idOf(f);
      if (was === undefined) { at.set(f, i); opened(f); continue; }
      if (i === was) continue;
      at.set(f, i);
      if (sent(f)) continue;
      const k = kept(id), mine = k && k.n === was + 1 ? k.depth : 0;
      if (i > was) {
        if (!k) replace(id, was, 0);
        try { for (let j = was + 1; j <= i; j++) win.history.pushState(stateOf(id, j, mine + j - was), '', urlOf(id, j)); } catch {}
      } else if (mine >= was - i) win.history.go(i - was);
      else replace(id, i, 0);
    }
  };
  win.addEventListener('popstate', () => {
    const s = api();
    if (!s || !live()) return;
    for (const f of forms()) {
      const id = idOf(f), k = kept(id);
      if (!k || sent(f)) continue;
      const steps = s.stepsIn(f), cur = +f.dataset.step || 0, want = Math.min(Math.max(1, k.n), steps.length) - 1;
      if (want === cur) continue;
      let i = Math.min(want, cur), bad = null;
      if (want > cur) for (i = cur; i < want && !(bad = s.check(steps[i])); i++);
      at.set(f, i);
      s.show(f, i, !bad);
      if (bad) { bad.focus(); replace(id, i, 0); }
    }
  });
  // A send replaces the entry: Back after the thanks finds the form sent and leaves it so.
  doc.addEventListener('fe-form-sent', (e) => {
    const f = e.target, id = f?.matches?.('form.fe-form.has-steps') && idOf(f);
    if (id && live()) replace(id, null, 0);
  });
  new win.MutationObserver(seen).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-step'] });
  // After the page's other scripts: form-draft.js puts the answers back before a reload's step is checked.
  const start = () => win.setTimeout(() => { ready = true; seen(); }, 0);
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
}
export const STEP_HISTORY_SCRIPT = `(${bindStepHistory})(document, ${stepFromHash}, ${stepHash});`;
