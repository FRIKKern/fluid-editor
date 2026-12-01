// Hide on Mobile and Hide on Desktop (ours, not read on the oracle). Beside Hide on Published Page (section-hide.js): a section
// with `hideMobile: true` is left out of the published page on phone widths, one with `hideDesktop: true` on wider ones. The
// section stays in the model; page.html, Export HTML and Export Site draw it with a class that site.css hides at that width.
// On the canvas the section stays to edit, drawn faded with a 'Hidden on mobile' (or desktop) tag in that view only.

const KEYS = { mobile: 'hideMobile', desktop: 'hideDesktop' };

// The published section's class (render.js sectionHtml, outside the editor's canvas only).
export const viewHideClass = (s) => [s?.hideMobile ? 'section-hide--mobile' : '', s?.hideDesktop ? 'section-hide--desktop' : ''].filter(Boolean).join(' ');

// The two switch rows in Edit Section's Visibility group; each is one undo step (editor.js onSectionChange).
const row = (act, label, on) => `<div class="sp-row "><span class="sp-label">${label}</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-act="${act}" aria-label="${label}" ${on ? 'checked' : ''}><span aria-hidden="true"></span></label></span></div>`;
export const sectionViewHideHtml = (s) => row('hideMobile', 'Hide on Mobile', !!s?.hideMobile) + row('hideDesktop', 'Hide on Desktop', !!s?.hideDesktop);
export const isViewHideAct = (act) => act === 'hideMobile' || act === 'hideDesktop';

// The Sections list's tag: '' when shown in both views.
export const viewHideTag = (s) => (s?.hideMobile && s?.hideDesktop ? 'Hidden on mobile and desktop' : s?.hideMobile ? 'Hidden on mobile' : s?.hideDesktop ? 'Hidden on desktop' : '');

// On the canvas, the drawn section in the view it is hidden in carries data-fe-view-hidden (its tag's words), which
// editor-frame.css fades and tags.
export function markViewHidden(el, s, bp) {
  if (!el) return;
  if (s?.[KEYS[bp]]) el.dataset.feViewHidden = `Hidden on ${bp}`; else delete el.dataset.feViewHidden;
}
