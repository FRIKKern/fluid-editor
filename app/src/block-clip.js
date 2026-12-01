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
