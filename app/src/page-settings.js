// Page Settings (ours, not read on the oracle): the last row of the Pages menu opens a dialog with the page's Title (the
// same rename as the page name) and its search Description, a 'n / 160' counter under it, and a preview of the page as a
// search result shows it (title, address, description), following each key. The Description's placeholder is the
// description the page uses when none is set (pageDescription). Save keeps both as one undo step; Cancel, Escape or a
// press on the shade keeps nothing. An empty Description goes back to the automatic one. Tab stays inside the dialog,
// and closing gives the focus back to the Pages button.
export const DESCRIPTION_MAX = 160;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const counterText = (text) => `${text.length} / ${DESCRIPTION_MAX}`;

export const pageSettingsHtml = ({ title, description, auto, address }) => `<div class="ps-shade" data-ps="cancel"></div>
<div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="ps-head">
<h2 class="ps-head" id="ps-head">Page Settings</h2>
<label class="ps-label">Title<input type="text" class="ps-title" value="${esc(title)}" spellcheck="false" autocomplete="off"></label>
<label class="ps-label">Description<textarea class="ps-desc" rows="3" maxlength="${DESCRIPTION_MAX}" placeholder="${esc(auto)}">${esc(description)}</textarea></label>
<div class="ps-count" aria-live="polite">${counterText(description)}</div>
<div class="ps-preview" aria-label="Search preview"><div class="ps-p-title"></div><div class="ps-p-url">${esc(address)}</div><div class="ps-p-desc"></div></div>
<div class="ps-row"><button type="button" class="ps-cancel" data-ps="cancel">Cancel</button><button type="button" class="ps-save" data-ps="save">Save</button></div>
</div>`;

// read(): { title, description, auto, address } for the page now; save({ title, description }): keeps them as one step.
export function openPageSettings({ read, save, back }) {
  if (document.querySelector('.page-settings')) return;
  const now = read();
  const host = document.createElement('div');
  host.className = 'page-settings';
  host.innerHTML = pageSettingsHtml({ ...now, description: now.description || '' });
  document.body.append(host);
  const title = host.querySelector('.ps-title'), desc = host.querySelector('.ps-desc');
  const preview = () => {
    host.querySelector('.ps-p-title').textContent = title.value.trim() || now.title;
    host.querySelector('.ps-p-desc').textContent = desc.value.replace(/\s+/g, ' ').trim() || now.auto;
    host.querySelector('.ps-count').textContent = counterText(desc.value);
  };
  const close = (keep) => {
    const next = { title: title.value.trim() || now.title, description: desc.value.replace(/\s+/g, ' ').trim() };
    host.remove();
    back?.focus?.();
    if (keep && (next.title !== now.title || next.description !== (now.description || ''))) save(next);
  };
  host.addEventListener('input', preview);
  host.addEventListener('click', (e) => { const b = e.target.closest('[data-ps]'); if (b) close(b.dataset.ps === 'save'); });
  // The dialog's keys are its own: Cmd+Z undoes typing, Backspace never removes a block, Escape closes only the dialog.
  host.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
    if (e.key === 'Enter' && e.target === title) { e.preventDefault(); close(true); return; }
    if (e.key !== 'Tab') return;
    const all = [...host.querySelectorAll('input, textarea, button')], at = all.indexOf(document.activeElement);
    const to = e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length;
    e.preventDefault(); all[to].focus();
  });
  preview();
  title.focus(); title.select();
}
