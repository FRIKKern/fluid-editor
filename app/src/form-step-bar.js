// A published form split into steps (form-steps.js) shows a bar of its steps above its fields (ours, as multi-step forms
// show; not read on the oracle, decision 0005). Each step is named by its Page Break's title, else 'Step 2'; the current
// one is aria-current="step", done ones ticked, filled and pressable (back to it, through the form's own Back), coming
// ones greyed and not pressable, since each step is checked before the next. A thin line under them shows how far.
// The bar's name says 'Step 2 of 3: Details', so the plain count line only speaks to screen readers. On phones the bar
// shows the current step's title and 'Step 2 of 3' only (site.css).
// stepBar, stepState and stepsSaid ride into the page as text with bindStepBar, so each uses nothing from outside itself
// (stepBar's state comes in as an argument there).

// A step's state against the current one: 'done', 'now' or 'next'.
export function stepState(i, at) {
  return i < at ? 'done' : i === at ? 'now' : 'next';
}

// What the bar is named: 'Step 2 of 3', with ': Details' when the step has a title.
export function stepsSaid(at, n, title) {
  return `Step ${at + 1} of ${n}${title ? `: ${title}` : ''}`;
}

// The bar's inside for steps ([{ title }]) with the step at current.
export function stepBar(steps, at, state = stepState) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n = steps.length, name = (s, i) => (s.title || '').trim() || `Step ${i + 1}`;
  const items = steps.map((s, i) => {
    const st = state(i, at), mark = `<span class="form-step-mark" aria-hidden="true">${st === 'done' ? '\u2713' : i + 1}</span>`;
    const label = `<span class="form-step-name">${esc(name(s, i))}</span>`;
    if (st === 'done') return `<li class="form-step-item is-done"><button type="button" class="form-step-go" data-step="${i}" aria-label="${esc(`Back to ${name(s, i)}`)}">${mark}${label}</button></li>`;
    return `<li class="form-step-item is-${st}"${st === 'now' ? ' aria-current="step"' : ''}>${mark}${label}</li>`;
  }).join('');
  const far = n > 1 ? Math.round((at / (n - 1)) * 100) : 100;
  return `<p class="form-step-bar-count" aria-hidden="true">Step ${at + 1} of ${n}</p><ol class="form-step-list">${items}</ol><div class="form-step-line" aria-hidden="true"><span class="form-step-line-fill" style="width:${far}%"></span></div>`;
}

export function bindStepBar(doc, bar, state, said) {
  const win = doc.defaultView;
  if (win.__formStepBar) return;
  win.__formStepBar = true;
  const stepsIn = (f) => [...f.querySelectorAll(':scope > .form-step')];
  const titleOf = (s) => s.querySelector(':scope > .form-break:not([hidden])')?.textContent.trim() || '';
  const draw = () => {
    for (const f of doc.querySelectorAll('form.fe-form.has-steps')) {
      const steps = stepsIn(f), at = +f.dataset.step || 0;
      if (!steps.length) continue;
      let b = f.querySelector(':scope > .form-step-bar');
      if (!b) { b = doc.createElement('nav'); b.className = 'form-step-bar'; f.prepend(b); }
      if (b.dataset.at === String(at) && b.dataset.n === String(steps.length)) continue;
      b.dataset.at = at;
      b.dataset.n = steps.length;
      const list = steps.map((s) => ({ title: titleOf(s) }));
      b.setAttribute('aria-label', said(at, steps.length, list[at].title));
      b.innerHTML = bar(list, at, state);
    }
  };
  // A done step goes back to it as Back does, one step at a time, so the form's own move and focus run.
  doc.addEventListener('click', (ev) => {
    const go = ev.target.closest?.('.form-step-go'), f = go?.closest('form.fe-form.has-steps');
    if (!f) return;
    ev.preventDefault();
    const back = f.querySelector('.form-step-back');
    for (let i = +f.dataset.step || 0, to = +go.dataset.step; i > to && back; i--) back.click();
  });
  draw();
  new win.MutationObserver(draw).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-step'] });
}

export const FORM_STEP_BAR_SCRIPT = `(${bindStepBar})(document, ${stepBar}, ${stepState}, ${stepsSaid});`;
