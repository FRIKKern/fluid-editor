// A form split into steps (form-steps.js) shows a bar of its steps above its fields (ours, inferred: not read on the
// oracle, decision 0005): each named by its Page Break's title (else 'Step 2'), the current one marked, done ones ticked
// and filled, coming ones greyed, a thin progress line under them. A done step is a button that goes back to it as Back
// does; a coming one is not, since each step is checked before the next. The bar's name says 'Step 2 of 3: Details', so
// the plain count line is only for screen readers. On phones only the current step's title and 'Step 2 of 3' show (site.css).

// Where step i stands while step at is shown.
export function stepState(i, at) {
  return i < at ? 'done' : i === at ? 'now' : 'next';
}

// What the bar is called: 'Step 2 of 3', and the step's title after a colon when it has one of its own.
export function stepsSaid(at, n, title) {
  const said = `Step ${at + 1} of ${n}`;
  return title && title !== `Step ${at + 1}` ? `${said}: ${title}` : said;
}

// The bar's markup for steps ([{ title }]) with step at shown.
export function stepBar(steps, at) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n = steps.length, name = (s, i) => (s.title || '').trim() || `Step ${i + 1}`;
  const items = steps.map((s, i) => {
    const st = stepState(i, at), mark = `<span class="form-step-dot" aria-hidden="true">${st === 'done' ? '✓' : i + 1}</span><span class="form-step-title">${esc(name(s, i))}</span>`;
    const inner = st === 'done' ? `<button type="button" class="form-step-go" data-go="${i}">${mark}</button>` : mark;
    return `<li class="form-step-item is-${st}"${st === 'now' ? ' aria-current="step"' : ''}>${inner}</li>`;
  }).join('');
  const now = steps[at] ? name(steps[at], at) : '', share = n > 1 ? Math.round((at / (n - 1)) * 100) : 100;
  return `<nav class="form-step-bar" aria-label="${esc(stepsSaid(at, n, now))}" data-at="${at}"><ol class="form-step-list">${items}</ol>`
    + `<p class="form-step-phone" aria-hidden="true"><span class="form-step-phone-title">${esc(now)}</span> <span class="form-step-phone-count">Step ${at + 1} of ${n}</span></p>`
    + `<div class="form-step-line" aria-hidden="true"><span style="width:${share}%"></span></div></nav>`;
}

// Draws the bar on every stepped form and again whenever its step changes; a press on a done step goes back through
// the form's own Back, so its focus and checks stay as they are.
export function bindStepBar(doc) {
  const win = doc.defaultView;
  if (win.__formStepBar) return;
  win.__formStepBar = true;
  const draw = () => {
    for (const f of doc.querySelectorAll('form.fe-form.has-steps')) {
      const at = +f.dataset.step || 0, old = f.querySelector(':scope > .form-step-bar');
      if (old && old.dataset.at === String(at)) continue;
      const steps = [...f.querySelectorAll(':scope > .form-step')].map((s) => ({ title: s.getAttribute('aria-label') || '' }));
      if (steps.length < 2) continue;
      const box = doc.createElement('div');
      box.innerHTML = stepBar(steps, at);
      if (old) old.replaceWith(box.firstChild); else f.insertBefore(box.firstChild, f.querySelector(':scope > .form-step'));
      f.classList.add('has-step-bar');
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
  new win.MutationObserver(draw).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-step'] });
}
export const STEP_BAR_SCRIPT = `(() => { const stepState = ${stepState}; const stepsSaid = ${stepsSaid}; const stepBar = ${stepBar}; (${bindStepBar})(document); })();`;
