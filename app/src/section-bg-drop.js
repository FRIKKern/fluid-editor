// A file dropped on Edit Section's Background tab (ours, not read on the oracle; 0005: uploads are not probed).
// While a file is dragged over the panel, the Image pane's card (or its picture) is outlined, the Video pane's in
// the Video kind. A drop hands a picture to ed.image(file), a video to ed.video(file): the same reader, checks
// and one undo step as Add an Image and Add a Video. A file of the wrong kind is refused with ed.refuse(text).
// Other tabs and the Art kind leave the drop alone; a page file (.json) stays page-file.js's.
import { isPageDrop } from './page-file.js';

const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files') && !isPageDrop(e);

export function bindSectionBgDrop(panel, ed) {
  // The pane a drop fills: Add an Image's card or button (Image), Add a Video's (Video); none elsewhere.
  const pane = () => {
    const a = panel.querySelector('[data-sbg="add"], [data-sbg="addVideo"]');
    return a ? { el: a.closest('.bp-pic') || a, kind: a.dataset.sbg === 'add' ? 'Image' : 'Video' } : null;
  };
  const ring = (on) => {
    for (const el of panel.querySelectorAll('.is-bg-drop')) el.classList.remove('is-bg-drop');
    if (on) pane()?.el.classList.add('is-bg-drop');
  };
  panel.addEventListener('dragover', (e) => {
    if (!hasFiles(e) || !pane()) return;
    e.preventDefault(); // else the browser opens the file in place of the editor
    e.dataTransfer.dropEffect = 'copy';
    ring(true);
  });
  panel.addEventListener('dragleave', (e) => { if (!panel.contains(e.relatedTarget)) ring(false); });
  panel.addEventListener('drop', (e) => {
    const p = hasFiles(e) && pane();
    if (!p) return;
    e.preventDefault();
    ring(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (p.kind === 'Image') { if (file.type.startsWith('image/')) ed.image(file); else ed.refuse('That file is not a picture'); return; }
    if (file.type.startsWith('video/')) ed.video(file); else ed.refuse('That file is not a video');
  });
}
