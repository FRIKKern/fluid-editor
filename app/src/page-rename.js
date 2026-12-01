// The page name in the top bar renames the page (ours: the oracle names a page in its Pages panel, not read).
// A press, Enter or Space on it opens a text box in its place. Enter or a press away keeps the new name as the
// page's title (one undo step, through rename); Escape keeps the old name; an empty name is refused and the old one
// stays. The title names the exported file and the published page. Returns show(): the name again after an Undo.
// The browser tab names the page, and '* ' marks changes Save has not kept, so tabs on different page files are told apart.
export const tabTitle = (title, dirty) => `${dirty ? '* ' : ''}${title} - Editor`;
export function bindPageRename(el, { title, rename }) {
  let box = null;
  const show = () => { if (!box) el.textContent = title(); };
  const close = (keep, refocus) => {
    if (!box) return;
    const b = box, name = b.value.trim();
    box = null; b.remove(); el.hidden = false;
    if (keep && name && name !== title()) rename(name);
    show();
    if (refocus) el.focus();
  };
  const open = () => {
    if (box) return;
    box = document.createElement('input');
    box.className = 'page-name-box'; box.value = title(); box.setAttribute('aria-label', 'Page name'); box.spellcheck = false;
    // The box's keys are its own: Cmd+Z undoes typing, not the page, and Escape closes only the box.
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); close(e.key === 'Enter', true); }
    });
    box.addEventListener('blur', () => close(true, false));
    el.hidden = true; el.after(box); box.focus(); box.select();
  };
  el.addEventListener('click', open);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); open(); } });
  return show;
}
