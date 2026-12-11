// Add a Section's Other Pages (ours, not read on the oracle): each of the site's other pages (the Pages menu's list,
// page-list.js, without the one being edited) as a heading with a tile per section, drawn with Saved's block map and
// named by its first words. A page's sections come from what this browser keeps for it (keyFor), else from its start
// (its module in app/src/pages, or the demo). A page that cannot be read shows a note in place of its tiles.
import { sitePages } from './page-list.js';
import { keyFor } from './model-key.js';
import { savedMapSvg } from './add-section.js';
import { words } from './section-layouts.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// The section's own name (section-name.js), else the first five words of its first block that has any, never run on into
// the next block, as the Sections list names it (section-outline.js sectionName): 'How Fluid Engine works', not
// '... works Each'. A stack counts as one block; 'Blank section' when the section holds no words.
export function firstWords(s) {
  if (s?.name) return s.name;
  const read = (b) => [b, ...(b?.children || [])].map((c) => { try { return words(c); } catch { return ''; } })
    .join(' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ').trim();
  const text = (s?.blocks || []).map(read).find(Boolean);
  return text ? text.split(' ').slice(0, 5).join(' ') : 'Blank section';
}

// pages: [{ name, title, sections }]; sections null for a page that could not be read.
export function otherPagesHtml(pages) {
  if (!pages) return '<div class="as-templates"><p class="as-note" role="status">Reading the other pages</p></div>';
  if (!pages.length) return '<div class="as-templates"><p class="as-note">This site has no other pages.</p></div>';
  const page = (p) => {
    const head = `<h3 class="as-page-title">${esc(p.title)}</h3>`;
    if (!Array.isArray(p.sections)) return `${head}<p class="as-note" role="status">This page could not be read</p>`;
    if (!p.sections.length) return `${head}<p class="as-note">This page has no sections.</p>`;
    return `${head}<div class="as-saved-list">${p.sections.map((s, i) => {
      const name = firstWords(s), n = s?.blocks?.length || 0;
      return `<div class="as-saved-tile"><button type="button" class="as-saved-add as-page-tile" data-as-page="${esc(p.name ?? '')}" data-as-page-section="${i}" aria-label="Add ${esc(name)}">${savedMapSvg(s)}<strong>${esc(name)}</strong><span>${n} block${n === 1 ? '' : 's'}</span></button></div>`;
    }).join('')}</div>`;
  };
  return `<div class="as-templates as-other-pages">${pages.map(page).join('')}</div>`;
}

// The other pages with their sections. start(name) gives a page's model as it opens (null when it cannot); store is
// the browser's storage; list the pages to read (Find's All pages adds the pages made here, find-pages.js). A kept model
// that does not parse, or holds no list of sections, counts as unreadable.
export async function loadOtherPages(current, start, store = globalThis.localStorage, list = sitePages()) {
  const sectionsOf = (m) => (Array.isArray(m?.sections) ? m.sections.filter((s) => Array.isArray(s?.blocks)) : null);
  return Promise.all(list.filter((p) => (p.name ?? null) !== (current ?? null)).map(async ({ name, title }) => {
    let kept = null;
    try { kept = store?.getItem(keyFor(name)) ?? null; } catch {}
    if (kept != null) {
      let m = null;
      try { m = JSON.parse(kept); } catch {}
      return { name, title, sections: sectionsOf(m) };
    }
    try { return { name, title, sections: sectionsOf(await start(name)) }; } catch { return { name, title, sections: null }; }
  }));
}
