// Send another response (form-again.js) can keep the visitor's details: a Keep my details box beside the button,
// ticked by default when the form has a Name, Email or Phone field. Ours, as form services offer (decision 0005).
// SEND_ANOTHER_SCRIPT writes these as text beside resetPlan and sendAnotherHtml, so they name nothing outside themselves.

// The controls a ticked box keeps, in the form's order: a Name field's parts (First and Last both), an Email, and a
// Phone's number with its country.
export function detailFields(f) {
  return f ? [...f.querySelectorAll('.form-name input, input[type="email"], .form-phone input, .form-phone select')] : [];
}

export const keepHtml = () => '<label class="form-again-keep" style="display:inline-flex;align-items:center;gap:.4em;margin-left:1em;cursor:pointer"><input type="checkbox" checked>Keep my details</label>';
