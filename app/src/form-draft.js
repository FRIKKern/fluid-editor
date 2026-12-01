// What a visitor typed in a published form stays through a reload or a Back until it is sent. Ours, inferred: not
// read on the oracle (decision 0005). The copy lives in this tab's sessionStorage, keyed by the page and the form
// block's id; a control is known by its place in the form, as its fe-field id changes per render. File Upload
// fields are never kept. A send (formSubmitJs fires fe-form-sent) clears the copy, so a reload shows an empty form.
// A popup copy (Lightbox on) is found through its Open Form button and keeps its values the same way.
// The published page (page.html, exportPage) runs it as source, so it names nothing outside itself.
// It returns restore(), which page.html calls again after it draws a newer Save.
export function bindFormDraft(d) {
  const w = d.defaultView;
  if (w.__formDraft) return w.__formDraft;
  let quiet = false;
  const store = (() => { try { return w.sessionStorage; } catch { return null; } })();
  const keyOf = (id) => `fe-form-draft:${w.location.pathname}${w.location.search}:${id}`;
  // The form's block: its own, or for a popup the block of the button that opened it.
  const blockOf = (f) => f.closest('.sqs-block-form') || f.closest('.form-lightbox')?.h?.closest('.sqs-block-form');
  const controls = (f) => [...f.querySelectorAll('input, select, textarea')];
  const valueOf = (c) => (c.type === 'file' ? null : c.type === 'checkbox' || c.type === 'radio' ? c.checked : c.value);
  const save = (f) => {
    const b = blockOf(f);
    if (!b || !store) return;
    try { store.setItem(keyOf(b.id), JSON.stringify(controls(f).map(valueOf))); } catch {}
  };
  const fill = (f, vals) => {
    const cs = controls(f);
    if (cs.length !== vals.length) return; // the form changed since: nothing is put back
    const moved = [];
    cs.forEach((c, i) => {
      const v = vals[i];
      if (c.type === 'file' || v === null) return;
      if (c.type === 'checkbox' || c.type === 'radio') { if (c.checked !== !!v) { c.checked = !!v; moved.push(c); } } else if (c.value !== String(v)) { c.value = String(v); moved.push(c); }
    });
    // Follow-up questions, a required Checkbox and a phone's +code follow a change: each restored control tells them.
    quiet = true;
    try { for (const c of moved) c.dispatchEvent(new w.Event('change', { bubbles: true })); } finally { quiet = false; }
  };
  const read = (b) => { try { const v = JSON.parse(store.getItem(keyOf(b.id))); return Array.isArray(v) ? v : null; } catch { return null; } };
  const restore = () => {
    if (!store) return;
    for (const b of d.querySelectorAll('.sqs-block-form')) {
      const vals = read(b);
      if (vals) for (const f of b.querySelectorAll('form.fe-form')) fill(f, vals);
    }
  };
  const typed = (e) => {
    if (quiet) return;
    const f = e.target.closest?.('form.fe-form');
    if (f && !(e.target.type === 'file')) save(f);
  };
  d.addEventListener('input', typed);
  d.addEventListener('change', typed);
  // The Open Form button's onclick has made or shown the popup by the time its press reaches the document.
  d.addEventListener('click', (e) => {
    const h = e.target.closest?.('.lightbox-handle'), n = h && h.feLb, b = h && h.closest('.sqs-block-form');
    const vals = b && store && read(b);
    if (n && vals) for (const f of n.querySelectorAll('form.fe-form')) fill(f, vals);
  });
  d.addEventListener('fe-form-sent', (e) => {
    const f = e.target, b = f.closest && blockOf(f);
    if (!b || !store) return;
    try { store.removeItem(keyOf(b.id)); } catch {}
    // The block's other copies (the popup's template, the other view's) start empty too.
    for (const o of b.querySelectorAll('form.fe-form')) if (o !== f) o.reset();
  });
  restore();
  w.__formDraft = restore;
  return restore;
}
