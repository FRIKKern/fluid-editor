// With focus on a section's chrome (Alt+Shift+E), Cmd+C copies the whole section, its look and its blocks. Cmd+X cuts it
// when no block is selected. Cmd+V there, or on the canvas with the pointer over a section and nothing selected, pastes
// a copy below that section. The clip lives in the
// browser's storage beside the block clip (block-clip.js), so it pastes in another tab or on another page. On the canvas
// the clip copied last wins: a block Copy made after the section's pastes the block.
import { readClip, clipAt } from './block-clip.js';

const KEY = 'fe-section-clip';
let held = null;

export function readSectionClip() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw != null) return JSON.parse(raw);
  } catch {}
  return held;
}

function writeSectionClip(section) {
  held = { section: JSON.parse(JSON.stringify(section)), at: Date.now() };
  try { localStorage.setItem(KEY, JSON.stringify(held)); } catch {
    try { localStorage.removeItem(KEY); } catch {}
  }
}

// 'c', 'x' or 'v' for Cmd (Ctrl) with that key alone; e.code, as the block keys do.
export function sectionClipKey(e) {
  if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return null;
  return { KeyC: 'c', KeyX: 'x', KeyV: 'v' }[e.code] || null;
}

// sid(key): the section whose controls hold the focus and accept the key. ok(sid): that section can be edited.
export function bindSectionClip({ chrome, sid, ok, noClip, cut, paste }) {
  const run = (k, s) => {
    if (k === 'c') { writeSectionClip(s); return; }
    if (k === 'x') { writeSectionClip(s); cut(s.id); return; }
    const clip = readSectionClip();
    if (clip?.section) paste(JSON.parse(JSON.stringify(clip.section)), s.id);
    else noClip();
  };
  const doc = chrome.ownerDocument;
  chrome.addEventListener('keydown', (e) => {
    const k = sectionClipKey(e), s = k && chrome.contains(doc.activeElement) && sid(k);
    if (!s || !ok(s.id)) return;
    e.preventDefault();
    e.stopPropagation();
    run(k, s);
  }, true);
  return {
    // Cmd+V on the canvas over section s with nothing selected: the section clip pastes when it is newer than the block clip.
    canvasPaste(s) {
      const clip = readSectionClip();
      if (!s || !clip?.section || !ok(s.id) || (readClip() && clipAt() > clip.at)) return false;
      paste(JSON.parse(JSON.stringify(clip.section)), s.id);
      return true;
    },
  };
}
