// The Cookie Banner dialog's Preview (cookie-preview.js), for sections: a YouTube or Vimeo background video waits on the
// published page for the visitor's choice (section-bg-video-link.js, cookie-banner.js), behind its still. During Preview
// each such section on the canvas shows its still (or colour) in place of the player, with a note naming the kind it
// waits for. The undo puts the players back. Nothing is stored and the published page is unchanged.
import { KINDS, kindOf } from './cookie-choices.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Each section whose background is a linked video, with the kind of frame it waits for: [{ id, kind }].
export function gatedBackgrounds(sections) {
  return (sections || []).filter((s) => s?.id && s.bgKind === 'Video' && s.bgVideoLink).map((s) => ({ id: s.id, kind: kindOf(s.bgVideoLink) }));
}

// The note over a held-back section. kindName: the kind's name, as 'Videos'.
export function bgNoteHtml(kindName) {
  return `<p class="fe-cookie-bg-note" data-preview-wait role="note" style="position:absolute;z-index:5;top:12px;left:12px;margin:0;padding:6px 10px;background:#eee;color:#111;font:400 13px/1.4 sans-serif;pointer-events:none">Background video waits for ${esc(kindName)}</p>`;
}

// The canvas's sections that hold a linked background player, read as the model writes them.
export function canvasSections(doc) {
  return [...doc.querySelectorAll('[data-section-id]')].map((sec) => {
    const f = sec.querySelector(':scope > .section-background > .section-background-link');
    return f ? { id: sec.dataset.sectionId, bgKind: 'Video', bgVideoLink: f.getAttribute('src') || f.dataset.bgSrc || f.dataset.src } : null;
  }).filter(Boolean);
}

// Hides each listed section's player and adds its note; returns the undo.
export function holdBackgrounds(doc, held) {
  const done = [];
  for (const { id, kind } of held) {
    const sec = [...doc.querySelectorAll('[data-section-id]')].find((x) => x.dataset.sectionId === id);
    const f = sec?.querySelector(':scope > .section-background > .section-background-link');
    if (!f) continue;
    const was = f.style.display, name = (KINDS.find((k) => k.id === kind) || KINDS[KINDS.length - 1]).name;
    f.style.display = 'none';
    sec.insertAdjacentHTML('beforeend', bgNoteHtml(name));
    done.push([f, was, sec.lastElementChild]);
  }
  return () => { for (const [f, was, note] of done) { f.style.display = was; note.remove(); } };
}
