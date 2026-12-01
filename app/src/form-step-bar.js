// A published form's step bar (ours, as multi-step forms show; not read on the oracle, decision 0005). Above the fields of
// a form split by Page Breaks (form-steps.js): each step named by its break's title (else 'Step 2'), the current one
// marked, done ones ticked and pressable back to, coming ones greyed, and a thin progress line under them. Its name says
// 'Step 2 of 3: Details' for a screen reader, in place of the plain count line. A phone shows the current step only.
// The functions are written into the page as they are (FORM_STEP_BAR_SCRIPT), so each stands alone.

// Where step i stands while step at is shown.
export function stepState(i, at) {
  return i < at ? 'done' : i === at ? 'current' : 'next';
}

// The words a screen reader hears for the bar: 'Step 2 of 3', then the step's own title when it has one.
export function stepsSaid(at, n, title) {
  return `Step ${at + 1} of ${n}${title ? `: ${title}` : ''}`;
}

// The bar for steps ({ title }) while step at is shown. A done step is a button; a coming one is not, since each step
// is checked before the next.
export function stepBar(steps, at) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const n = steps.length, name = (s, i) => s.title || `Step ${i + 1}`;
  const items = steps.map((s, i) => {
    const st = stepState(i, at), mark = `<span class="form-step-mark" aria-hidden="true">${st === 'done' ? '&#10003;' : i + 1}</span>`;
    const words = `${mark}<span class="form-step-name">${esc(name(s, i))}</span>`;
    const inner = st === 'done' ? `<button type="button" class="form-step-go" data-step-go="${i}">${words}</button>` : `<span class="form-step-in">${words}</span>`;
    return `<li class="form-step-item is-${st}"${st === 'current' ? ' aria-current="step"' : ''}>${inner}</li>`;
  }).join('');
  const done = n > 1 ? Math.round((at / (n - 1)) * 100) : 100;
  return `<nav class="form-step-bar" data-at="${at}" data-n="${n}" aria-label="${esc(stepsSaid(at, n, steps[at]?.title || ''))}">`
    + `<ol class="form-step-list">${items}</ol>`
    + `<p class="form-step-phone" aria-hidden="true"><span class="form-step-phone-title">${esc(name(steps[at] || {}, at))}</span><span class="form-step-phone-count">Step ${at + 1} of ${n}</span></p>`
    + `<div class="form-step-line" aria-hidden="true"><span style="width:${done}%"></span></div></nav>`;
}

// Draws the bar on every form form-steps.js has split, again whenever its step changes, and a press on a done step goes
// back to it through the form's own Back.
export function bindStepBar(doc) {
  const win = doc.defaultView;
  if (win.__formStepBar) return;
  win.__formStepBar = true;
  const draw = () => {
    for (const f of doc.querySelectorAll('form.fe-form.has-steps')) {
      const steps = [...f.querySelectorAll(':scope > .form-step')], at = +f.dataset.step || 0;
      const bar = f.querySelector(':scope > .form-step-bar');
      if (bar && bar.dataset.at === String(at) && bar.dataset.n === String(steps.length)) continue;
      const list = steps.map((s) => { const h = s.querySelector(':scope > .form-break'); return { title: h && !h.hidden ? h.textContent.trim() : '' }; });
      const html = stepBar(list, at);
      if (bar) bar.outerHTML = html; else f.insertAdjacentHTML('afterbegin', html);
    }
  };
  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('.form-step-go'), f = b?.closest('form.fe-form.has-steps'), back = f?.querySelector('.form-step-back');
    if (!back) return;
    ev.preventDefault();
    const to = +b.dataset.stepGo || 0;
    for (let i = 0; (+f.dataset.step || 0) > to && i < 100; i++) back.click();
  });
  draw();
  new win.MutationObserver(draw).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-step'] });
}

export const FORM_STEP_BAR_SCRIPT = `(() => {
${stepState}
${stepsSaid}
${stepBar}
(${bindStepBar})(document);
})();`;
