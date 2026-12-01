// A form split into steps (form-steps.js) shows a bar of its steps above its fields (ours, inferred: not read on the
// oracle, decision 0005). Each step is named by its Page Break's title, else 'Step 2'; the current one is marked
// aria-current="step", done ones are ticked and can be pressed to go back (through the form's own Back), coming ones are
// grey and cannot be pressed, since each step is checked before the next. A thin line under them shows how far along.
// On phones only the current step shows, with 'Step 2 of 3'. The bar's name says 'Step 2 of 3: Details'.

// Where step i stands while step at is shown.
export const stepState = (i, at) => (i < at ? 'done' : i === at ? 'current' : 'next');

// The words for step at (0-based) of n: 'Step 2 of 3', with the step's title after a colon when it has one.
export const stepsSaid = (at, n, title) => `Step ${at + 1} of ${n}${title ? `: ${title}` : ''}`;

// The bar for steps ([{ title }]) with step at shown. The page script writes stepState and stepsSaid ahead of it.
export function stepBar(steps, at) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n = steps.length, nameOf = (s, i) => (s && s.title) || `Step ${i + 1}`;
  const tick = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 6.5l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const items = steps.map((s, i) => {
    const st = stepState(i, at), name = esc(nameOf(s, i));
    const dot = `<span class="form-step-dot" aria-hidden="true">${st === 'done' ? tick : i + 1}</span>`;
    if (st === 'done') return `<li class="form-step-item is-done" data-state="done"><button type="button" class="form-step-go" data-go="${i}" aria-label="${name}, done: go back to it">${dot}<span class="form-step-name">${name}</span></button></li>`;
    if (st === 'current') return `<li class="form-step-item is-current" data-state="current" aria-current="step">${dot}<span class="form-step-name">${name}</span><span class="form-step-of" aria-hidden="true">Step ${at + 1} of ${n}</span></li>`;
    return `<li class="form-step-item is-next" data-state="next">${dot}<span class="form-step-name">${name}</span></li>`;
  }).join('');
  const far = n > 1 ? Math.round((at / (n - 1)) * 100) : 100;
  return `<nav class="form-step-bar" aria-label="${esc(stepsSaid(at, n, (steps[at] && steps[at].title) || ''))}" data-at="${at}/${n}"><ol class="form-step-list">${items}</ol><div class="form-step-line" aria-hidden="true"><span class="form-step-fill" style="width:${far}%"></span></div></nav>`;
}

// Draws the bar on every form with steps and keeps it with the shown step (the form's data-step). A press on a done step
// presses the form's Back until that step shows, so it moves as Back does.
export function bindStepBar(doc, bar) {
  const win = doc.defaultView;
  if (win.__formStepBar) return;
  win.__formStepBar = true;
  const draw = () => {
    for (const f of doc.querySelectorAll('form.fe-form.has-steps')) {
      const steps = [...f.querySelectorAll(':scope > .form-step')];
      if (!steps.length) continue;
      const at = Math.max(0, Math.min(steps.length - 1, +f.dataset.step || 0)), key = `${at}/${steps.length}`;
      const old = f.querySelector(':scope > .form-step-bar');
      if (old && old.dataset.at === key) continue;
      const titles = steps.map((s) => { const h = s.querySelector(':scope > .form-break:not([hidden])'); return { title: h ? h.textContent.trim() : '' }; });
      const box = doc.createElement('div');
      box.innerHTML = bar(titles, at);
      if (old) old.replaceWith(box.firstChild); else f.insertBefore(box.firstChild, steps[0]);
    }
  };
  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('.form-step-go'), f = b && b.closest('form.fe-form.has-steps');
    if (!f) return;
    ev.preventDefault();
    const back = f.querySelector('.form-step-back');
    for (let i = +f.dataset.step || 0, to = +b.dataset.go; back && i > to; i--) back.click();
  });
  draw();
  // A move sets the form's data-step; a newer Save or a Lightbox copy brings new forms.
  new win.MutationObserver(draw).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-step'] });
}

// The bar's helpers are written ahead of it, since this runs as text on every published page and in Export HTML.
export const FORM_STEP_BAR_SCRIPT = `(() => { const stepState = ${stepState}; const stepsSaid = ${stepsSaid}; ${stepBar} (${bindStepBar})(document, stepBar); })();`;
