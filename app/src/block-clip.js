// The block clip for Copy and Paste (U11). It lives in the browser's storage, so it outlasts leaving the page and
// is shared by every editor tab: each read takes it fresh, so the clip copied last in any tab is the one that pastes.
const CLIP_KEY = 'fe-block-clip';
let held = null;

export function readClip() {
  try {
    const raw = localStorage.getItem(CLIP_KEY);
    if (raw != null) return JSON.parse(raw);
  } catch {}
  return held;
}

export function writeClip(clip) {
  held = clip;
  try { localStorage.setItem(CLIP_KEY, JSON.stringify(clip)); } catch {
    // Storage full or blocked: drop the older stored clip so this tab's own copy is the one read back.
    try { localStorage.removeItem(CLIP_KEY); } catch {}
  }
}

// A block Copy or Cut also puts this mark on the system clipboard, through the copy event's own data, so a paste can
// tell ours from text copied later in another app (text-paste.js): the stored clip has no end, the clipboard does.
export const CLIP_MARK = 'application/x-fluid-editor-block';
export function markClipboard(doc) {
  const put = (e) => { if (!e.clipboardData) return; e.clipboardData.setData(CLIP_MARK, '1'); e.clipboardData.setData('text/plain', ''); e.preventDefault(); };
  doc.addEventListener('copy', put, true);
  try { doc.execCommand('copy'); } catch {}
  doc.removeEventListener('copy', put, true);
}

// A paste is the block clip's when one is held and the paste carries the mark, or carries no words at all (no
// clipboard access); other text is the other app's.
export function pastesClip(dt) {
  if (!readClip()) return false;
  if (!dt || dt.types?.includes(CLIP_MARK)) return true;
  return !dt.getData('text/plain') && !dt.getData('text/html');
}
