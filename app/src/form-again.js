// After a published form is sent, its Post-Submit message (and the Keep a copy line, form-copy.js) is followed by
// 'Send another response'. A press empties the form (every field, choice, file and rating; its steps back to the
// first; its kept draft, form-draft.js, cleared), shows it again in place of the message with the focus in its first
// field, and a status line says 'Form ready for another response'. The Keep a copy of the last send stays, under the
// form, until the next send. A form set to redirect after sending has none, nor has a Newsletter. A popup copy
// (Lightbox on) offers it inside the popup. Ours, as form services offer (decision 0005).
// The published page (page.html, exportPage) and Preview run it with FORM_POPUP_LINK_SCRIPT, so the bound code names
// nothing outside itself: SEND_ANOTHER_SCRIPT hands it resetPlan, sendAnotherHtml, detailFields and keepHtml.
// With Keep my details ticked (form-keep-details.js) the Name, Email and Phone hold what was sent, the draft holds
// only them, and the focus goes to the first field left empty.
import { detailFields, keepHtml } from './form-keep-details.js';

// What a press would do to form f: how many controls hold an answer to clear, and the step to go back to (null when
// the form has no steps). null when the form redirects after sending.
export function resetPlan(f) {
  if (!f || f.dataset?.redirect) return null;
  const holds = (c) => {
    if (['hidden', 'submit', 'button', 'reset'].includes(c.type)) return false;
    if (c.type === 'checkbox' || c.type === 'radio') return !!c.checked;
    if (c.type === 'file') return !!((c._k && c._k.length) || (c.files && c.files.length) || c.value);
    if (c.tagName === 'SELECT') return c.selectedIndex > 0;
    return (c.value || '') !== '';
  };
  const clear = [...f.querySelectorAll('input, select, textarea')].filter(holds).length;
  return { clear, step: f.dataset?.step != null ? 0 : null };
}

export const sendAnotherHtml = () => '<p class="form-again" style="margin:1em 0 0"><button type="button" class="form-again-button" style="font:inherit;color:inherit;background:none;border:1px solid currentColor;border-radius:4px;padding:.4em 1em;cursor:pointer">Send another response</button></p>';

export function bindSendAnother(d, plan, html, keepOf, keepBox) {
  const w = d.defaultView;
  if (w.__sendAnother) return;
  w.__sendAnother = true;
  // After the Keep a copy line: its listener (form-copy.js) is bound before this one.
  d.addEventListener('fe-form-sent', (e) => {
    const f = e.target;
    if (!f.matches?.('form.fe-form')) return;
    const wr = f.parentNode, post = wr?.querySelector(':scope > .form-post');
    wr?.querySelector(':scope > .form-copy')?.remove(); // the last send's copy, kept under the form
    post?.querySelector('.form-again')?.remove();
    if (!post || !plan(f)) return;
    const after = post.querySelector('.form-copy') || post.querySelector('.form-submission-text');
    if (after) after.insertAdjacentHTML('afterend', html()); else post.insertAdjacentHTML('beforeend', html());
    if (keepOf(f).length) post.querySelector('.form-again')?.insertAdjacentHTML('beforeend', keepBox());
  });
  d.addEventListener('click', (e) => {
    const b = e.target.closest?.('.form-again-button'), wr = b?.closest('.form-wrapper'), f = wr?.querySelector(':scope > form.fe-form');
    const p = f && plan(f);
    if (!p) return;
    const keep = b.closest('.form-again').querySelector('.form-again-keep input')?.checked ? keepOf(f) : [];
    const kept = keep.map((c) => c.value);
    b.closest('.form-again').remove();
    // The copy of the last send stays usable, in the row under the form, until the next send.
    const copy = wr.querySelector(':scope > .form-post .form-copy');
    if (copy) { copy.style.gridArea = '2 / 1'; wr.append(copy); }
    const cs = [...f.querySelectorAll('input, select, textarea')];
    const was = cs.map((c) => (c.type === 'checkbox' || c.type === 'radio' ? c.checked : c.value));
    f.reset();
    wr.classList.remove('is-submitted');
    // A changed control tells what follows it (follow-ups, a required Checkbox, counters, a File Upload's list).
    cs.forEach((c, i) => {
      if (c.type === 'file') c._k = [];
      if ((c.type === 'checkbox' || c.type === 'radio' ? c.checked : c.value) === was[i] && c.type !== 'file') return;
      c.dispatchEvent(new w.Event('input', { bubbles: true }));
      c.dispatchEvent(new w.Event('change', { bubbles: true }));
    });
    if (p.step !== null) for (let i = +f.dataset.step || 0; i > p.step; i--) f.querySelector('.form-step-back')?.click();
    // The kept draft (form-draft.js) goes, as a send clears it: the events above wrote the empty form there.
    const blk = f.closest('.sqs-block-form') || f.closest('.form-lightbox')?.h?.closest('.sqs-block-form');
    try { if (blk) w.sessionStorage.removeItem(`fe-form-draft:${w.location.pathname}${w.location.search}:${blk.id}`); } catch {}
    // The kept details go back after it, so the draft the events write holds only them. The country first: its change
    // sets the number's +code.
    keep.forEach((c, i) => {
      if (c.value === kept[i]) return;
      c.value = kept[i];
      c.dispatchEvent(new w.Event('input', { bubbles: true }));
      c.dispatchEvent(new w.Event('change', { bubbles: true }));
    });
    const first = cs.find((c) => !c.disabled && c.type !== 'hidden' && c.getClientRects().length && !(keep.includes(c) && c.value !== ''));
    if (first) first.focus();
    let say = wr.querySelector(':scope > .form-again-say');
    if (!say) {
      say = d.createElement('span');
      say.className = 'form-again-say fe-sr';
      say.setAttribute('role', 'status');
      wr.append(say);
    }
    say.textContent = '';
    w.setTimeout(() => { say.textContent = keep.length ? 'Form ready for another response, your details kept' : 'Form ready for another response'; }, 100);
  });
}
export const SEND_ANOTHER_SCRIPT = `(${bindSendAnother})(document, ${resetPlan}, ${sendAnotherHtml}, ${detailFields}, ${keepHtml});`;
