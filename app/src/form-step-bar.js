// A published form split into steps (form-steps.js) shows a bar of its steps above its fields (ours, as multi-step
// forms show; decision 0005): each named by its Page Break's title, else 'Step 2'; the current one marked, done ones
// ticked and pressable to go back, coming ones greyed, and a thin progress line under them. On phones (site.css) only
// the current step's title and 'Step 2 of 3'. The bar's name says 'Step 2 of 3: Details' for screen readers.
// These run on the page as text (STEP_BAR_SCRIPT), so they are function declarations that need no import.

// 'done' before the current step, 'now' on it, 'next' after it.
export function stepState(i, at) {
  return i < at ? 'done' : i === at ? 'now' : 'next';
}

export function stepsSaid(at, n, title) {
  return `Step ${at + 1} of ${n}${title ? `: ${title}` : ''}`;
}

// The bar for steps ([{ title }]) at step at (0-based): a done step is a button, the rest are words.
export function stepBar(steps, at) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const n = steps.length, name = (k) => (steps[k] && steps[k].title) || `Step ${k + 1}`;
  const items = steps.map((s, k) => {
    const st = stepState(k, at), words = `<span class="form-step-dot" aria-hidden="true">${st === 'done' ? '✓' : k + 1}</span><span class="form-step-title">${esc(name(k))}</span>`;
    if (st === 'done') return `<li class="form-step-item is-done"><button type="button" class="form-step-go" data-go="${k}">${words}</button></li>`;
    return `<li class="form-step-item is-${st}"${st === 'now' ? ' aria-current="step"' : ''}>${words}</li>`;
  }).join('');
  const pct = n > 1 ? Math.round((at / (n - 1)) * 100) : 100;
  return `<nav class="form-step-bar" aria-label="${esc(stepsSaid(at, n, steps[at] && steps[at].title))}"><ol class="form-step-list">${items}</ol>`
    + `<span class="form-step-line" aria-hidden="true"><span class="form-step-fill" style="width:${pct}%"></span></span>`
    + `<p class="form-step-phone" aria-hidden="true"><span class="form-step-phone-title">${esc(name(at))}</span> <span class="form-step-phone-count">Step ${at + 1} of ${n}</span></p></nav>`;
}

// Draws each stepped form's bar and keeps it on the step form-steps.js shows (its data-step); a press on a done
// step goes back to it through the form's own Back, once per step.
export function bindStepBar(doc) {
  const win = doc.defaultView;
  if (win.__formStepBar) return;
  win.__formStepBar = true;
  const titleOf = (s) => {
    const t = s.querySelector(':scope > .form-break:not([hidden]) .form-break-title');
    return t ? t.textContent.trim() : '';
  };
  const draw = (f) => {
    const steps = [...f.querySelectorAll(':scope > .form-step')];
    if (steps.length < 2) return;
    const at = Math.max(0, Math.min(steps.length - 1, +f.dataset.step || 0)), html = stepBar(steps.map((s) => ({ title: titleOf(s) })), at);
    if (f.dataset.feBar === String(at) && f.querySelector(':scope > .form-step-bar')) return;
    f.dataset.feBar = String(at);
    const old = f.querySelector(':scope > .form-step-bar');
    if (old) old.outerHTML = html; else steps[0].insertAdjacentHTML('beforebegin', html);
  };
  const drawAll = () => { for (const f of doc.querySelectorAll('form.fe-form.has-steps')) draw(f); };
  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('.form-step-go'), f = b && b.closest('form.fe-form.has-steps');
    if (!f) return;
    ev.preventDefault();
    const to = +b.dataset.go;
    for (let i = +f.dataset.step || 0; i > to; i--) { const back = f.querySelector('.form-step-back'); if (!back) break; back.click(); }
  });
  drawAll();
  // A move sets the form's data-step; a newer Save draws the page again and a Lightbox clones the form into the body.
  new win.MutationObserver(drawAll).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-step'] });
}

export const STEP_BAR_SCRIPT = `(function(){${stepState};${stepsSaid};${stepBar};(${bindStepBar})(document);})();`;
