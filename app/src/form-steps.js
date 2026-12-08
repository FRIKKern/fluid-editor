// A form's Page Break fields split it into steps (ours, inferred: not read on the oracle, decision 0005).
// The canvas draws every field: a break is a dashed line with its title, and one at the start, at the end or next to
// another draws nothing (site.css). The published page, Preview and a Lightbox copy show one step at a time, with
// 'Step 2 of 3', Back and Next under it and Send only on the last: a step 'Check your answers' (form-check-step.js)
// after the owner's. Next checks the step's own fields with the form's
// error lines (form-errors.js, its hold of a send, here per step) and moves on only when they pass; the focus goes to
// the new step's first field. Enter or Ctrl+Enter on an earlier step is a Next.
import { escapeHtml as e } from './render.js';
import { STEP_BAR_SCRIPT } from './form-step-bar.js';
import { STEP_HISTORY_SCRIPT } from './form-step-history.js';

const titleOf = (f) => (f.label || '').replace(/\(required\)$/, '');

// The steps of a form's fields: a break ends one, and a step with no field that draws is no step. Each is the break's
// title before it ('' for the first) and its fields.
export function stepsOf(fields = []) {
  const steps = [];
  let cur = { title: '', fields: [] };
  const end = () => { if (cur.fields.some((f) => f.kind !== 'hidden')) steps.push(cur); else if (steps.length) steps.at(-1).fields.push(...cur.fields); };
  for (const f of fields) {
    if (f.kind === 'break') { end(); cur = { title: steps.length ? titleOf(f) : '', fields: [] }; } else cur.fields.push(f);
  }
  end();
  return steps;
}

export const breakHtml = (f) => `<div class="form-break"><p class="form-break-title">${e(titleOf(f))}</p></div>`;

// The break's view in Edit Form Fields: its Title, and the Duplicate and Delete every field has.
export const breakViewHtml = (f, line, actions) => `${line('Title', 'label', 'Page Break', titleOf(f))}${actions}`;

export function bindFormSteps(doc) {
  const win = doc.defaultView;
  if (win.__formSteps) return;
  win.__formSteps = true;
  const stepsIn = (f) => [...f.querySelectorAll(':scope > .form-step')];
  const send = (f) => f.querySelector(':scope > .form-button-wrapper');
  const setup = () => {
    for (const f of doc.querySelectorAll('form.fe-form:not([data-fe-steps])')) {
      if (!f.querySelector(':scope > .form-break')) continue;
      f.dataset.feSteps = '';
      const groups = [];
      let cur = { head: null, items: [] };
      const end = () => { if (cur.items.length) groups.push(cur); else if (cur.head) cur.head.hidden = true; };
      for (const el of [...f.children]) {
        if (el.classList.contains('form-break')) { end(); cur = { head: el, items: [] }; }
        else if (el.classList.contains('form-item') || el.classList.contains('form-followed')) cur.items.push(el);
      }
      end();
      if (groups[0]?.head) groups[0].head.hidden = true;
      if (groups.length < 2) continue;
      f.classList.add('has-steps');
      groups.forEach((g, i) => {
        const s = doc.createElement('div');
        s.className = 'form-step';
        s.tabIndex = -1;
        s.setAttribute('role', 'group');
        s.setAttribute('aria-label', (g.head && !g.head.hidden && g.head.textContent.trim()) || `Step ${i + 1}`);
        f.insertBefore(s, send(f));
        if (g.head) s.append(g.head);
        s.append(...g.items);
      });
      // The last step lists every answer with a Change link (form-check-step.js fills it as it shows).
      const c = doc.createElement('div');
      c.className = 'form-step form-check-step';
      c.tabIndex = -1;
      c.setAttribute('role', 'group');
      c.setAttribute('aria-label', 'Check your answers');
      f.insertBefore(c, send(f));
      const nav = doc.createElement('div'), look = (send(f)?.querySelector('.form-submit')?.className || '').replace('form-submit', '').trim();
      nav.className = 'form-step-nav';
      nav.innerHTML = `<p class="form-step-count" aria-live="polite"></p><div class="form-step-buttons"><button type="button" class="form-step-back ${look}">Back</button><button type="button" class="form-step-next ${look}">Next</button></div>`;
      f.insertBefore(nav, send(f));
      show(f, 0, false);
    }
  };
  const show = (f, i, focus) => {
    const steps = stepsIn(f), n = steps.length, last = i === n - 1;
    steps.forEach((s, k) => { s.hidden = k !== i; });
    f.dataset.step = i;
    f.querySelector('.form-step-count').textContent = `Step ${i + 1} of ${n}`;
    f.querySelector('.form-step-back').hidden = i === 0;
    f.querySelector('.form-step-next').hidden = last;
    if (send(f)) send(f).hidden = !last;
    const checking = steps[i].classList.contains('form-check-step');
    if (checking) win.__feCheckStep?.(f, steps[i]);
    if (!focus) return;
    // On the check step the focus goes to its title, so it is read out on arrival.
    const c = checking ? steps[i].querySelector('.form-check-title') : [...steps[i].querySelectorAll('input, select, textarea, button')].find((x) => !x.disabled && x.getClientRects().length);
    (c || steps[i]).focus();
  };
  // The form's error lines for one step's fields; the first held back, or null.
  const check = (s) => (win.__feCheckFields ? win.__feCheckFields(s) : null);
  const move = (f, d) => {
    const i = +f.dataset.step || 0, steps = stepsIn(f);
    if (d > 0) { const bad = check(steps[i]); if (bad) { bad.focus(); return; } }
    // After a Change on the check step, Next goes straight back to it; Back drops that.
    const changed = d > 0 && f.dataset.feChange != null;
    delete f.dataset.feChange;
    show(f, changed ? steps.length - 1 : Math.max(0, Math.min(steps.length - 1, i + d)), true);
  };
  // The browser history's Back and Forward (form-step-history.js) show steps through these.
  win.__feFormSteps = { stepsIn, show, check };
  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('.form-step-next, .form-step-back'), f = b?.closest('form.fe-form.has-steps');
    if (!f) return;
    ev.preventDefault();
    move(f, b.classList.contains('form-step-next') ? 1 : -1);
  });
  // Before the form's own checks (form-errors.js listens on the document): a send from an earlier step is a Next, and
  // one from the last that an earlier step would hold goes back to that step with its lines.
  win.addEventListener('submit', (ev) => {
    const f = ev.target;
    if (!f.matches?.('form.fe-form.has-steps')) return;
    const steps = stepsIn(f), i = +f.dataset.step || 0;
    const held = i < steps.length - 1 ? -1 : steps.slice(0, i).findIndex((s) => [...s.querySelectorAll('input, select, textarea')].some((c) => c.willValidate && !c.validity.valid));
    if (i === steps.length - 1 && held < 0) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (held < 0) return move(f, 1);
    show(f, held, false);
    (check(steps[held]) || steps[held]).focus();
  }, true);
  setup();
  // The page is drawn again on a newer Save, and a Lightbox form is cloned into the body: those are set up as they come.
  new win.MutationObserver(setup).observe(doc.documentElement, { childList: true, subtree: true });
}
// The bar of steps above the fields (form-step-bar.js) and the steps' history entries (form-step-history.js) ride along.
export const FORM_STEPS_SCRIPT = `(${bindFormSteps})(document);${STEP_BAR_SCRIPT}${STEP_HISTORY_SCRIPT}`;
