// A published form split into steps (form-steps.js) shows above its fields a bar of its steps (ours, as multi-step
// forms show): each named by its Page Break's title, else 'Step 2'; the current one marked aria-current="step", done
// ones ticked and filled, coming ones greyed, and a thin line under them as far as the current step. A done step is a
// button that goes back to it through the form's own Back; a coming one is no button, since Next checks each step first.
// The bar's name says 'Step 2 of 3: Details', so the plain count line under the fields is only for screen readers. On a
// phone (site.css) the bar shows the current step's title and 'Step 2 of 3' only. The functions are written into the page
// as text (FORM_STEP_BAR_SCRIPT), so they use nothing from outside but each other.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Step i of a form at step at: 'done' before it, 'current', or 'next' after it.
export function stepState(i, at) {
  return i < at ? 'done' : i === at ? 'current' : 'next';
}

// The bar's name: 'Step 2 of 3', with ': Details' when the step has a title.
export function stepsSaid(at, n, title) {
  return `Step ${at + 1} of ${n}${title ? `: ${title}` : ''}`;
}

// The bar for steps ({ title }) at step at.
export function stepBar(steps, at) {
  const n = steps.length, title = (i) => String(steps[i]?.title || '').trim();
  const items = steps.map((s, i) => {
    const st = stepState(i, at), mark = `<span class="form-step-bar-mark" aria-hidden="true">${st === 'done' ? '✓' : i + 1}</span>`;
    const inner = `${mark}<span class="form-step-bar-title">${esc(title(i) || `Step ${i + 1}`)}</span>`;
    const body = st === 'done' ? `<button type="button" class="form-step-bar-go" data-step="${i}">${inner}</button>` : `<span class="form-step-bar-step">${inner}</span>`;
    return `<li class="form-step-bar-item is-${st}"${st === 'current' ? ' aria-current="step"' : ''}>${body}</li>`;
  }).join('');
  const now = title(at), far = n ? Math.round(((at + 1) / n) * 100) : 0;
  return `<div class="form-step-bar" role="group" aria-label="${esc(stepsSaid(at, n, now))}"><ol class="form-step-bar-list">${items}</ol>`
    + `<p class="form-step-bar-phone" aria-hidden="true">${now ? `<span class="form-step-bar-title">${esc(now)}</span>` : ''}<span class="form-step-bar-of">Step ${at + 1} of ${n}</span></p>`
    + `<div class="form-step-bar-line" aria-hidden="true"><span style="width:${far}%"></span></div></div>`;
}

// Draws the bar on every form set up in steps, again when its step changes, and on a newer Save or a Lightbox copy.
export function bindStepBar(doc, bar) {
  const win = doc.defaultView;
  if (win.__formStepBar) return;
  win.__formStepBar = true;
  const draw = () => {
    for (const f of doc.querySelectorAll('form.fe-form.has-steps')) {
      const at = +f.dataset.step || 0, old = f.querySelector(':scope > .form-step-bar');
      if (old && f.dataset.stepBar === String(at)) continue;
      const steps = [...f.querySelectorAll(':scope > .form-step')].map((s) => ({ title: s.querySelector(':scope > .form-break:not([hidden]) .form-break-title')?.textContent || '' }));
      const t = doc.createElement('template');
      t.innerHTML = bar(steps, at);
      const el = t.content.firstElementChild;
      if (old) old.replaceWith(el); else f.insertBefore(el, f.querySelector(':scope > .form-step'));
      f.dataset.stepBar = at;
      f.classList.add('has-step-bar');
    }
  };
  // A done step goes back as Back does, one step at a time, so the form's own moves (and its focus) run.
  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('.form-step-bar-go'), f = b?.closest('form.fe-form.has-steps');
    if (!f) return;
    ev.preventDefault();
    for (let i = +f.dataset.step || 0; i > +b.dataset.step; i--) f.querySelector('.form-step-back')?.click();
  });
  draw();
  new win.MutationObserver(draw).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-step'] });
}

export const FORM_STEP_BAR_SCRIPT = `(function(){const esc=${esc},stepState=${stepState},stepsSaid=${stepsSaid},stepBar=${stepBar};(${bindStepBar})(document,stepBar);})();`;
