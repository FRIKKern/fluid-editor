// Hide on Published Page (ours, not read on the oracle). A section with `hidden: true` stays on the editor's canvas,
// drawn faded with a Hidden tag on its outline (editor-frame.css), but page.html and Export HTML leave it out, and its
// anchor with it. Duplicate Section and Save Section copy the flag with the rest of the section.

// The model the published page draws: every section not hidden, the site footer's too. A page whose sections are all
// hidden publishes empty; a footer whose sections are all hidden draws no <footer>. Nothing hidden: the same model.
const shown = (list) => (list || []).filter((s) => !s.hidden);
export const visibleSections = (model) => [...(model.sections || []), ...(model.footer || [])].some((s) => s.hidden)
  ? { ...model, sections: shown(model.sections), ...(model.footer ? { footer: shown(model.footer) } : {}) }
  : model;

// The last row of Edit Section's Design tab: one switch, one undo step (editor.js onSectionChange, act "hidden").
export const sectionHideHtml = (on, more = '') => '<div class="sp-head">Visibility</div>'
  + `<div class="sp-row "><span class="sp-label">Hide on Published Page</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-act="hidden" aria-label="Hide on Published Page" ${on ? 'checked' : ''}><span aria-hidden="true"></span></label></span></div>`
  + more // Hide on Mobile and Hide on Desktop (section-view-hide.js)
  + '<p class="sp-help">A hidden section stays here to edit, but visitors do not see it.</p>';

// On the canvas the drawn section carries data-fe-hidden, which editor-frame.css fades and tags.
export function markHiddenSection(el, s) {
  if (!el) return;
  if (s?.hidden) el.dataset.feHidden = ''; else delete el.dataset.feHidden;
}
