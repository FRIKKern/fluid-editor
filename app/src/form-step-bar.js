// A stepped form's bar of steps (ours, as multi-step forms show; inferred, decision 0005). Above the fields of a form
// that Page Breaks split (form-steps.js) a row of its steps, each named by its break's title or 'Step 2': done ones
// ticked and filled, the current one marked aria-current="step", coming ones greyed, a thin progress line under them.
// A done step is a button that goes back to it through the form's own Back; a coming one is none, since Next checks
// each step first. The bar's name says 'Step 2 of 3: Details'; on phones it shows only that title and count (site.css).

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Where step i stands while the form is at step at.
export const stepState = (i, at) => (i < at ? 'done' : i === at ? 'now' : 'next');

// 'Step 2 of 3: Details', or 'Step 2 of 3' for a step with no title.
export const stepsSaid = (at, n, title) => `Step ${at + 1} of ${n}${title ? `: ${title}` : ''}`;

// The bar for steps ({ title }) with the form at step at.
export function stepBar(steps, at) {
  const n = steps.length, name = (i) => steps[i]?.title || `Step ${i + 1}`;
  const items = steps.map((s, i) => {
    const st = stepState(i, at), mark = `<span class="form-step-dot" aria-hidden="true">${st === 'done' ? '<span class="form-step-tick">&#10003;</span>' : i + 1}</span><span class="form-step-name">${esc(name(i))}</span>`;
    if (st === 'done') return `<li class="form-step-item form-step-item--done"><button type="button" class="form-step-go" data-go="${i}" aria-label="${esc(`Back to step ${i + 1}: ${name(i)}`)}">${mark}</button></li>`;
    return `<li class="form-step-item form-step-item--${st}"${st === 'now' ? ' aria-current="step"' : ''}>${mark}</li>`;
  }).join('');
  const pct = n > 1 ? Math.round((at / (n - 1)) * 100) : 100;
  return `<div class="form-step-bar" role="group" aria-label="${esc(stepsSaid(at, n, steps[at]?.title))}" data-at="${at}"><ol class="form-step-list">${items}</ol>`
    + `<p class="form-step-short" aria-hidden="true"><span class="form-step-short-name">${esc(name(at))}</span><span class="form-step-short-count">${stepsSaid(at, n, '')}</span></p>`
    + `<div class="form-step-line" aria-hidden="true"><span style="width:${pct}%"></span></div></div>`;
}

// Draws the bar on each stepped form and again whenever its step (data-step, set by form-steps.js) changes; that
// covers a form drawn again on a newer Save and a Lightbox copy, which form-steps.js sets up as they come.
export function bindStepBar(doc) {
  const win = doc.defaultView;
  if (win.__formStepBar) return;
  win.__formStepBar = true;
  const titleIn = (s) => s.querySelector(':scope > .form-break:not([hidden])')?.textContent.trim() || '';
  const draw = () => {
    for (const f of doc.querySelectorAll('form.fe-form.has-steps')) {
      const steps = [...f.querySelectorAll(':scope > .form-step')], at = +f.dataset.step || 0, old = f.querySelector(':scope > .form-step-bar');
      if (!steps.length || (old && +old.dataset.at === at)) continue;
      const box = doc.createElement('div');
      box.innerHTML = stepBar(steps.map((s) => ({ title: titleIn(s) })), at);
      if (old) old.replaceWith(box.firstChild); else f.insertBefore(box.firstChild, steps[0]);
    }
  };
  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('.form-step-go'), f = b?.closest('form.fe-form.has-steps'), back = f?.querySelector('.form-step-back');
    if (!back) return;
    ev.preventDefault();
    for (let i = +f.dataset.step || 0; i > +b.dataset.go; i--) back.click();
  });
  draw();
  new win.MutationObserver(draw).observe(doc.documentElement, { attributes: true, attributeFilter: ['data-step'], subtree: true });
}

// The helpers share one scope with bindStepBar, so the page's copy of stepBar finds esc, stepState and stepsSaid.
export const FORM_STEP_BAR_SCRIPT = `(() => { const esc = ${esc}; const stepState = ${stepState}; const stepsSaid = ${stepsSaid}; const stepBar = ${stepBar}; (${bindStepBar})(document); })();`;
