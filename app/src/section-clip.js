// Cmd+C, Cmd+X and Cmd+V on a section's chrome (ours, not read on the oracle). With the focus on the chrome (Alt+Shift+E)
// and no block selected, Cmd+C copies the whole section, its look and its blocks, and Cmd+X cuts it; Cmd+V there, or on the
// canvas with the pointer over a section and nothing selected, pastes a copy below that section. The clip lives in the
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

// sid(): the section whose chrome holds the focus with no block selected, else null. ok(sid): the section may be copied,
// cut or pasted below (editable, not the footer, not in Preview). cut(sid) and paste(section, belowSid) make the change.
export function bindSectionClip({ chrome, sid, ok, cut, paste }) {
  const run = (k, s) => {
    if (k === 'c') { writeSectionClip(s); return true; }
    if (k === 'x') { writeSectionClip(s); cut(s.id); return true; }
    const clip = readSectionClip();
    if (!clip?.section) return false;
    paste(JSON.parse(JSON.stringify(clip.section)), s.id);
    return true;
  };
  const doc = chrome.ownerDocument;
  chrome.addEventListener('keydown', (e) => {
    const k = sectionClipKey(e), s = k && chrome.contains(doc.activeElement) && sid();
    if (!s || !ok(s.id) || !run(k, s)) return;
    e.preventDefault();
    e.stopPropagation();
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
