// A published form split into steps (form-steps.js) shows above its fields a bar of its steps (ours, as multi-step forms
// show; decision 0005): each named by its Page Break's title, else 'Step 2'; the current one marked, done ones ticked and
// pressable, coming ones greyed, and a thin progress line under them. The bar's name is the 'Step 2 of 3' line. A press on
// a done step goes back to it through the form's own Back; a coming step cannot be pressed, each step being checked before
// the next. On phones the bar shows the current step's title and 'Step 2 of 3' only (site.css).
// Every helper here goes into the page as text (STEP_BAR_SCRIPT), so none reads a module binding but these four.

export const stepState = (i, at) => (i < at ? 'done' : i === at ? 'current' : 'next');

export const stepsSaid = (at, n, title) => `Step ${at + 1} of ${n}${title ? `: ${title}` : ''}`;

// The bar for steps [{ title }] with step `at` current.
export function stepBar(steps, at) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n = steps.length, name = (s, i) => (s.title || '').trim() || `Step ${i + 1}`;
  const items = steps.map((s, i) => {
    const st = stepState(i, at), t = esc(name(s, i));
    const inner = `<span class="form-step-mark" aria-hidden="true">${st === 'done' ? '✓' : i + 1}</span><span class="form-step-title">${t}</span>`;
    if (st === 'done') return `<li class="form-step-item is-done"><button type="button" class="form-step-go" data-step-go="${i}" aria-label="${t}, done: go back to it">${inner}</button></li>`;
    if (st === 'current') return `<li class="form-step-item is-current" aria-current="step">${inner}</li>`;
    return `<li class="form-step-item is-next" aria-disabled="true">${inner}</li>`;
  }).join('');
  const cur = name(steps[at] || {}, at), pct = n > 1 ? Math.round((at / (n - 1)) * 100) : 100;
  return `<div class="form-step-bar" role="group" aria-label="${esc(stepsSaid(at, n, ((steps[at] || {}).title || "").trim()))}">`
    + `<ol class="form-step-list">${items}</ol>`
    + `<p class="form-step-now" aria-hidden="true"><span class="form-step-now-title">${esc(cur)}</span><span class="form-step-now-count">Step ${at + 1} of ${n}</span></p>`
    + `<div class="form-step-line" aria-hidden="true"><span style="width:${pct}%"></span></div></div>`;
}

// Draws the bar on every form set up in steps and keeps it on the form's current step; a press on a done step goes back
// as many times as it takes through the form's Back.
export function bindStepBar(doc) {
  const win = doc.defaultView;
  if (win.__formStepBar) return;
  win.__formStepBar = true;
  const draw = () => {
    for (const f of doc.querySelectorAll('form.fe-form.has-steps')) {
      const steps = [...f.querySelectorAll(':scope > .form-step')];
      if (steps.length < 2) continue;
      const at = Math.max(0, Math.min(steps.length - 1, +f.dataset.step || 0));
      const list = steps.map((s, i) => ({ title: (s.getAttribute('aria-label') || '').trim() === `Step ${i + 1}` ? '' : s.getAttribute('aria-label') || '' }));
      const key = `${at}|${list.map((s) => s.title).join('|')}`, old = f.querySelector(':scope > .form-step-bar');
      if (old && f.dataset.feBar === key) continue;
      f.dataset.feBar = key;
      const box = doc.createElement('div');
      box.innerHTML = stepBar(list, at);
      if (old) old.replaceWith(box.firstChild); else f.insertBefore(box.firstChild, steps[0]);
    }
  };
  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('.form-step-go'), f = b?.closest('form.fe-form.has-steps');
    if (!f) return;
    ev.preventDefault();
    const back = f.querySelector('.form-step-back');
    for (let k = (+f.dataset.step || 0) - +b.dataset.stepGo; k > 0 && back; k--) back.click();
  });
  draw();
  new win.MutationObserver(draw).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-step'] });
}

export const STEP_BAR_SCRIPT = `(() => { const stepState = ${stepState}; const stepsSaid = ${stepsSaid}; const stepBar = ${stepBar}; (${bindStepBar})(document); })();`;
