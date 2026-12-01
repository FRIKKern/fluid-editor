// A published form split into steps (form-steps.js) shows a bar of its steps above its fields (ours, as multi-step forms
// show; not read on the oracle, decision 0005). Each step is named by its Page Break's title, else 'Step 2'; the current
// one is aria-current="step", done ones are ticked, filled and pressable, coming ones greyed and not, since each step is
// checked before the next. A thin line under them fills as the form goes on. The plain 'Step 2 of 3' line stays for
// screen readers; the bar's own name says it with the title. On phones the bar shows only the current step's line.
// The script serializes these functions, so each takes what it calls as an argument.

// A step before the current one is done, the current one is now, the rest are next.
export function stepState(i, at) {
  return i < at ? 'done' : i === at ? 'now' : 'next';
}

// 'Step 2 of 3: Details', or 'Step 2 of 3' when the step has no title.
export function stepsSaid(at, n, title) {
  return `Step ${at + 1} of ${n}${title ? `: ${title}` : ''}`;
}

// The bar for steps ([{ title }]) with step at shown. The script hands it state and say, as it cannot read this module.
export function stepBar(steps, at, state = stepState, say = stepsSaid) {
  const e = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const n = steps.length, said = say(at, n, steps[at]?.title || '');
  const items = steps.map((s, i) => {
    const st = state(i, at), name = e(s.title || `Step ${i + 1}`);
    const mark = `<span class="form-step-mark" aria-hidden="true">${st === 'done' ? '<span class="form-step-tick">✓</span>' : i + 1}</span>`;
    if (st === 'done') return `<li class="form-step-item is-done"><button type="button" class="form-step-go" data-go="${i}">${mark}<span class="form-step-name">${name}</span><span class="fe-sr"> (done)</span></button></li>`;
    if (st === 'now') return `<li class="form-step-item is-now" aria-current="step">${mark}<span class="form-step-name">${name}</span></li>`;
    return `<li class="form-step-item is-next">${mark}<span class="form-step-name">${name}</span></li>`;
  }).join('');
  const fill = n > 1 ? Math.round((at / (n - 1)) * 100) : 100;
  return `<nav class="form-step-bar" aria-label="${e(said)}" data-at="${at}" data-n="${n}"><ol class="form-step-list">${items}</ol>`
    + `<p class="form-step-now" aria-hidden="true">${e(said)}</p><div class="form-step-line" aria-hidden="true"><span style="width:${fill}%"></span></div></nav>`;
}

// Draws the bar on every stepped form, again when its step changes, and a press on a done step goes back to it through
// the form's own Back, as many times as it takes.
export function bindStepBar(doc, bar, state, say) {
  const win = doc.defaultView;
  if (win.__formStepBar) return;
  win.__formStepBar = true;
  const titleOf = (s) => {
    const h = s.querySelector(':scope > .form-break');
    return (h && !h.hidden && h.textContent.trim()) || '';
  };
  const draw = () => {
    for (const f of doc.querySelectorAll('form.fe-form.has-steps')) {
      const steps = [...f.querySelectorAll(':scope > .form-step')];
      if (steps.length < 2) continue;
      const at = Math.max(0, Math.min(steps.length - 1, +f.dataset.step || 0));
      const old = f.querySelector(':scope > .form-step-bar');
      if (old && +old.dataset.at === at && +old.dataset.n === steps.length) continue;
      const t = doc.createElement('template');
      t.innerHTML = bar(steps.map((s) => ({ title: titleOf(s) })), at, state, say);
      if (old) old.replaceWith(t.content); else f.insertBefore(t.content, steps[0]);
    }
  };
  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('.form-step-go'), f = b?.closest('form.fe-form.has-steps');
    if (!f) return;
    ev.preventDefault();
    const to = +b.dataset.go;
    for (let i = +f.dataset.step || 0; i > to; i--) f.querySelector('.form-step-back')?.click();
  });
  draw();
  // A newer Save draws the page again, a Lightbox form is cloned into the body, and each move sets the form's data-step.
  new win.MutationObserver(draw).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-step'] });
}

export const FORM_STEP_BAR_SCRIPT = `(${bindStepBar})(document, ${stepBar}, ${stepState}, ${stepsSaid});`;
