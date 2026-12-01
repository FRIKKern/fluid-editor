// A published form's Text Area (ours, inferred: not read on the oracle, decision 0005). It starts at its drawn height
// and grows with what is typed, up to 60 % of the window, then scrolls; it never goes below that first height. Once
// something is typed, a quiet line under it counts words and characters ('42 words, 230 characters'); screen readers
// hear it from a polite live region only after a pause in the typing. In any field of a form, Cmd+Enter (Mac) or
// Ctrl+Enter presses the form's Send: the same checks (form-errors.js) and the same sending look (formSubmitJs).
// A popup copy (Lightbox on) is a form.fe-form too, so it behaves the same. The editor canvas never runs this:
// the published page (page.html, exportPage) and Preview run it with FORM_POPUP_LINK_SCRIPT, so it names nothing
// outside itself.
export function bindFormTextarea(d) {
  const w = d.defaultView;
  if (w.__formTextarea) return;
  w.__formTextarea = true;
  const editing = () => d.querySelector('.fluid-engine.is-editing') && !d.body.classList.contains('is-preview');
  const areaOf = (t) => (t?.tagName === 'TEXTAREA' && t.form?.matches('form.fe-form') ? t : null);
  const grow = (t) => {
    if (!t.feH0) { t.feH0 = t.offsetHeight; t.style.boxSizing = 'border-box'; }
    t.style.height = t.feH0 + 'px';
    const need = t.scrollHeight + t.offsetHeight - t.clientHeight, h = Math.max(t.feH0, Math.min(need, Math.floor(w.innerHeight * 0.6)));
    t.style.height = h + 'px';
    t.style.overflowY = need > h ? 'auto' : 'hidden';
  };
  const words = (v) => {
    const n = (v.match(/\S+/g) || []).length, c = [...v].length;
    return `${n} ${n === 1 ? 'word' : 'words'}, ${c} ${c === 1 ? 'character' : 'characters'}`;
  };
  const count = (t) => {
    let line = t.feCount;
    if (!line) {
      line = t.feCount = d.createElement('p');
      line.className = 'form-textarea-count';
      line.style.cssText = 'margin:.4em 0 0;font-size:.8em;opacity:.6';
      const seen = d.createElement('span'), said = d.createElement('span');
      seen.setAttribute('aria-hidden', 'true');
      said.setAttribute('aria-live', 'polite');
      said.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
      line.append(seen, said);
      (t.closest('.form-item > *') || t).after(line);
    }
    const text = words(t.value);
    line.firstChild.textContent = text;
    w.clearTimeout(t.feSay);
    t.feSay = w.setTimeout(() => { line.lastChild.textContent = text; }, 900);
  };
  const follow = (e) => {
    const t = areaOf(e.target);
    if (!t || editing()) return;
    grow(t);
    count(t);
  };
  // A kept copy put back on load (form-draft.js) fires change: it grows and counts as typed words do.
  d.addEventListener('input', follow);
  d.addEventListener('change', follow);
  d.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.repeat || e.isComposing) return;
    const f = e.target.closest?.('form.fe-form');
    if (!f || editing()) return;
    const s = f.querySelector('.form-submit');
    if (!s || s.classList.contains('is-sending')) return;
    e.preventDefault();
    f.requestSubmit(s);
  });
}
export const FORM_TEXTAREA_SCRIPT = `(${bindFormTextarea})(document);`;
