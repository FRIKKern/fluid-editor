// A published form split into steps (form-steps.js) ends with a step 'Check your answers' before Send (ours, as form
// services offer; decision 0005): each step's title as a heading, then each field as a row of its label and the
// visitor's answer (choices joined, a file by its name, an empty optional one as 'Not answered'), each with a Change
// link (a button drawn as a link) that shows that step with that field focused; Next from there leads straight back here. The answers are read
// as form-send-to.js reads them for a send, but a send still reads the fields, not this list. form-steps.js makes the
// step and fills it on each arrival through window.__feCheckStep; it runs as text on the page, so each function here
// names nothing outside itself.

// fieldsByStep: [{ title, fields: [{ label, choices: [...], parts: [...] }] }] -> [{ step, at, rows: [[label, value, k]] }].
// A field's value is its checked choices joined, else its other controls' answers; k is its place in its step. A field
// with neither label nor answer has no row, and a step with no row has no group.
export function answerRows(fieldsByStep = []) {
  return fieldsByStep.map(function (s, at) {
    const rows = [];
    (s.fields || []).forEach(function (f, k) {
      const choices = (f.choices || []).filter(Boolean), v = choices.length ? choices.join(', ') : (f.parts || []).filter(Boolean).join(' ');
      if (f.label || v) rows.push([f.label || 'Field', v, k]);
    });
    return { step: s.title || 'Step ' + (at + 1), at: at, rows: rows };
  }).filter(function (g) { return g.rows.length; });
}

// The check step's markup for groups ([{ step, at, rows }]), with esc for the visitor's words.
export function checkStepHtml(groups, esc) {
  return '<h3 class="form-check-title" tabindex="-1">Check your answers</h3>' + groups.map(function (g, gi) {
    const at = g.at == null ? gi : g.at;
    return '<h4 class="form-check-step-title">' + esc(g.step) + '</h4><dl class="form-check-list">' + g.rows.map(function (r, ri) {
      const v = r[1] ? esc(r[1]) : '<span class="form-check-none">Not answered</span>';
      return '<div class="form-check-row"><dt>' + esc(r[0]) + '</dt><dd class="form-check-value">' + v + '</dd><dd class="form-check-act">'
        + '<button type="button" class="form-check-change" data-step="' + at + '" data-item="' + (r[2] == null ? ri : r[2]) + '" aria-label="Change ' + esc(r[0]) + '">Change</button></dd></div>';
    }).join('') + '</dl>';
  }).join('');
}

export function bindCheckStep(doc, answerRows, checkStepHtml) {
  const win = doc.defaultView;
  if (win.__formCheckStep) return;
  win.__formCheckStep = true;
  const ITEMS = '.form-item:not(.form-line)';
  // A step's fields, less the follow-ups of options not picked (hidden, and left out of a send); the list and Change
  // both read this, so a row's place still names its field.
  const items = (s) => [...s.querySelectorAll(ITEMS)].filter((i) => !i.closest('.followup-question-container[hidden], fieldset.followup-fields[disabled]'));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const c = (s) => (s || '').replace(/\s+/g, ' ').trim();
  // One field as form-send-to.js reads it: its title less the (required) mark, its checked choices, its other answers.
  const read = (i) => {
    let label = '';
    const l = i.querySelector(':scope > label.title, :scope > legend, :scope > .title');
    if (l) { const k = l.cloneNode(true); k.querySelectorAll('.req').forEach((r) => r.remove()); label = c(k.textContent); }
    const choices = [...i.querySelectorAll('input:checked')].filter((x) => !x.closest('.form-signup')).map((x) => c(x.closest('label')?.textContent) || x.value);
    const parts = [...i.querySelectorAll('input:not([type=checkbox]):not([type=radio]), select, textarea')].map((x) => (x.type === 'file'
      ? [...(x.files || [])].map((y) => y.name).join(', ')
      : x.tagName === 'SELECT' ? (x.classList.contains('is-empty') && !x.selectedIndex ? '' : c(x.selectedOptions[0]?.textContent)) : x.value.trim()));
    return { label, choices, parts };
  };
  // form-steps.js calls this as the check step (box) of form f is shown, before the focus moves to its title.
  win.__feCheckStep = (f, box) => {
    const steps = [...f.querySelectorAll(':scope > .form-step:not(.form-check-step)')];
    box.innerHTML = checkStepHtml(answerRows(steps.map((s) => ({ title: s.getAttribute('aria-label') || '', fields: items(s).map(read) }))), esc);
  };
  // Change shows the field's step with the field focused; the form's next Next comes back here (form-steps.js).
  doc.addEventListener('click', (ev) => {
    const a = ev.target.closest?.('.form-check-change'), f = a?.closest('form.fe-form.has-steps'), api = win.__feFormSteps;
    if (!f || !api) return;
    ev.preventDefault();
    const s = api.stepsIn(f)[+a.dataset.step];
    if (!s) return;
    f.dataset.feChange = '';
    api.show(f, +a.dataset.step, false);
    const item = items(s)[+a.dataset.item];
    const cs = item ? [...item.querySelectorAll('input, select, textarea')].filter((x) => !x.disabled && x.type !== 'hidden' && x.getClientRects().length) : [];
    (cs.find((x) => x.checked) || cs[0] || s).focus();
  });
}
export const CHECK_STEP_SCRIPT = `(${bindCheckStep})(document, ${answerRows}, ${checkStepHtml});`;
