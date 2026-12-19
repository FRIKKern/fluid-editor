import { EMAIL_HINT_SCRIPT } from './email-hint.js';
import { FORM_LIMIT_SCRIPT } from './form-limit.js';
import { FORM_STEPS_SCRIPT } from './form-steps.js';
import { CHECK_STEP_SCRIPT } from './form-check-step.js';
import { FORM_DATE_SCRIPT } from './form-date-range.js';
import { wordsFor } from './form-words.js';
import { PHONE_CHECK_SCRIPT } from './phone-check.js';
import { websiteHostValid } from './form-website.js';

// A published Form or Newsletter names what is missing or wrong under each field (ours, inferred: not read on the oracle).
// Each form is noValidate, so the browser's bubble never shows; a capture submit listener reads each control's validity
// and, while one is held back, stops the send before the form's own onsubmit runs (formSubmitJs, newsletterHtml) and
// writes a line in that field's place: 'Email is required.' or 'Email must be an email, like name@example.com.'. The
// control is aria-invalid and its aria-describedby names the line; the focus goes to the first one held back. Typing
// in a field with a line updates it, and a fixed field loses it. The editor canvas never runs this: only the published
// page (page.html, exportPage) does. Its words follow the page's <html lang> (form-words.js), read when written, as do
// the (required) marks and a default Thank you! left as it came (data-fe-thanks, form-fields.js); words the owner wrote stay.
export function bindFormErrors(doc, wordsFor, websiteValid) {
  const win = doc.defaultView;
  if (win.__formErrors) return;
  win.__formErrors = true;
  const FORMS = 'form.fe-form, form.newsletter-form';
  const words = () => wordsFor(doc.documentElement.lang);
  // The sending label (formSubmitJs, newsletterSubmitJs) and the email hint (email-hint.js) ask here too.
  win.__feWords = words;
  // Each word is set only when it differs, so the observer below does not wake itself.
  const put = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  const mark = () => {
    for (const f of doc.querySelectorAll(FORMS)) f.noValidate = true;
    const w = words();
    for (const r of doc.querySelectorAll('form.fe-form .req, form.newsletter-form .req')) put(r, w.req);
    for (const t of doc.querySelectorAll('[data-fe-thanks]')) put(t.querySelector('p') || t, w.thanks);
  };
  mark();
  // The page is drawn again on a newer Save, and a Lightbox form is cloned into the body: those are marked as they come.
  new win.MutationObserver(mark).observe(doc.documentElement, { childList: true, subtree: true });
  let n = 0;
  // A Form's field is its .form-item; a Newsletter's is each .field (First Name, Last Name, Email Address).
  const itemOf = (c) => (c.form?.classList.contains('newsletter-form') ? c.closest('.field') : c.closest('.form-item')) || c.parentNode;
  const nameOf = (item, c) => {
    const t = item.querySelector(':scope > label.title, :scope > legend');
    let s = '';
    if (t) { const k = t.cloneNode(true); k.querySelectorAll('.req').forEach((x) => x.remove()); s = k.textContent.trim(); }
    return s || c.getAttribute('aria-label') || words().field;
  };
  const controls = (item) => [...item.querySelectorAll('input, select, textarea')].filter((c) => c.form && c.willValidate && itemOf(c) === item);
  const wordOf = (item) => {
    const bad = controls(item).filter((c) => !c.validity.valid
      || (c.dataset?.feWebsite != null && c.value && !websiteValid(c.value)));
    if (!bad.length) return null;
    const c = bad[0], name = nameOf(item, c), w = words();
    if (c.validity.valueMissing) return [bad, w.required(name)];
    if (c.validity.typeMismatch && c.type === 'email') return [bad, w.email(name)];
    // A Phone number that does not fit its country (phone-check.js) says so in its own words.
    if (c.validity.customError && c.dataset.fePhone != null) return [bad, c.validationMessage];
    // A Date's Earliest date, Latest date and No weekends (form-date-range.js).
    if (c.type === 'date' && c.validity.rangeUnderflow) return [bad, w.after(w.day(c.min))];
    if (c.type === 'date' && c.validity.rangeOverflow) return [bad, w.before(w.day(c.max))];
    if (c.type === 'date' && c.validity.customError) return [bad, w.weekday];
    // A Number or Currency read as the page writes it (form-number-format.js): no number, or outside its bounds.
    if (c.validity.customError && c.dataset.feNum === 'min') return [bad, w.min(name, c.min)];
    if (c.validity.customError && c.dataset.feNum === 'max') return [bad, w.max(name, c.max)];
    if (c.validity.customError && c.dataset.feNum) return [bad, c.validationMessage];
    // A Number's Minimum, Maximum and Step (form-number.js).
    if (c.validity.rangeUnderflow) return [bad, w.min(name, c.min)];
    if (c.validity.rangeOverflow) return [bad, w.max(name, c.max)];
    if (c.validity.stepMismatch) return [bad, w.step(name, c.step)];
    return [bad, w.invalid(name)];
  };
  const clear = (item) => {
    item.querySelector(':scope > .form-error')?.remove();
    for (const c of item.querySelectorAll('[data-fe-described]')) {
      if (itemOf(c) !== item) continue;
      c.removeAttribute('aria-invalid');
      const db = c.dataset.feDescribed;
      if (db) c.setAttribute('aria-describedby', db); else c.removeAttribute('aria-describedby');
      delete c.dataset.feDescribed;
    }
  };
  const show = (item) => {
    const got = wordOf(item);
    clear(item);
    if (!got) return null;
    const [bad, text] = got, line = doc.createElement('p');
    line.className = 'form-error';
    line.id = `fe-form-error-${++n}`;
    line.textContent = text;
    item.append(line);
    for (const c of bad) {
      c.dataset.feDescribed = c.getAttribute('aria-describedby') || '';
      c.setAttribute('aria-invalid', 'true');
      c.setAttribute('aria-describedby', `${c.dataset.feDescribed} ${line.id}`.trim());
    }
    return bad[0];
  };
  // Every field in box gets its line, or loses it; the first control held back, or null. A form's steps (form-steps.js)
  // check one step at a time with it.
  const check = (box) => {
    // Each field once, in the order of its first control; a Set, as a list searched for each control grew with the square.
    const items = new Set();
    for (const c of box.querySelectorAll('input, select, textarea')) { if (c.form?.matches?.(FORMS)) items.add(itemOf(c)); }
    let first = null;
    for (const i of items) { const c = show(i); first ||= c; }
    return first;
  };
  win.__feCheckFields = check;
  doc.addEventListener('submit', (e) => {
    const f = e.target;
    if (!f.matches?.(FORMS)) return;
    const first = check(f);
    if (!first) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    // The focus alone did not bring a field far up the page into view: the page's smooth scroll (site.css) lost the
    // focus's own scroll while the lines went in (scout 8). So the focus moves without scrolling, and the field is
    // scrolled to the middle of the window, its line under it; asked for less motion it jumps there.
    first.focus({ preventScroll: true });
    first.scrollIntoView?.({ block: 'center', behavior: win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, true);
  // A field that has a line follows what is typed: the wording changes, or the line goes once the field is good. It
  // listens as the event bubbles, after a required Checkbox's own onchange has let its other boxes go (form-fields.js).
  const follow = (e) => {
    const c = e.target;
    if (!c.form?.matches?.(FORMS)) return;
    const item = itemOf(c);
    if (item.querySelector(':scope > .form-error')) show(item);
  };
  doc.addEventListener('input', follow);
  doc.addEventListener('change', follow);
}
// The mistyped-domain suggestion (email-hint.js), the Character Limit counters (form-limit.js), a form's steps
// (form-steps.js) and their Check your answers (form-check-step.js), a Date's bounds (form-date-range.js) and a Phone number's length (phone-check.js) ride along, so every page that runs this runs them too.
export const FORM_ERRORS_SCRIPT = `(${bindFormErrors})(document, ${wordsFor}, ${websiteHostValid});${EMAIL_HINT_SCRIPT}${FORM_LIMIT_SCRIPT}${FORM_STEPS_SCRIPT}${CHECK_STEP_SCRIPT}${FORM_DATE_SCRIPT}${PHONE_CHECK_SCRIPT}`;
