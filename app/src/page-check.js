// Check Page (ours, not read on the oracle): the developer menu's Check Page, or Cmd+Alt+K (Ctrl+Alt+K off a Mac), opens
// a panel listing what a visitor with a screen reader or weak sight trips on: an Image with no picture (a blank box once
// published), a Video with no clip or an Embed with nothing in it (each a blank gap once published), a Code block still
// saying its starter Hello, World!, a Map with no address (it shows a made-up town), an Image with no alt text, a Button with no
// words or no address, a link in a Text with no words or no address, a heading level skipped (an H1 then an H3), more than
// one H1, a link that leads nowhere (check-links.js: a #name not on the page, a site page that does not exist, a
// malformed mailto: or tel:), a heavy picture, an overlong heading or an empty section (check-weight.js; an empty
// section's row scrolls to it), and text under 4.5:1 against what it sits on (contrastOf, the rule behind Edit Color
// Theme's marks). A row names the block and its section; pressing it selects the block, brings it into view and opens the panel tab that fixes it
// (Image > Content with the alt field focused). Under a Phones heading come the phone rows (page-check-phone.js), whose
// press opens Mobile view first. Before them, under Words, the placeholder and repeated words rows (page-check-words.js). refresh() redraws it after every step, undo and redo too. It changes nothing.
import { needsAlt } from './alt-hint.js';
import { contrastOf } from './theme-rows.js';
import { sectionName } from './section-outline.js';
import { phoneIssues } from './page-check-phone.js';
import { wordIssues } from './page-check-words.js';
import { pickedWidth } from './phone-width.js';
import { anchorsOf, linkIssues, pageNames } from './check-links.js';
import { blockWeight, emptySection, storedSize } from './check-weight.js';
import { applyHeadingFixes, fixAllPlan } from './page-check-fix.js';
import { embedPlayer } from './embed-players.js';
import { CODE_STARTER } from './code-detect.js';
import { hasPlace, placeOf } from './map-place.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const html = (b) => String(b.textHtml ?? (b.type === 'text' ? b.html : '') ?? '');
// A section's blocks top to bottom, then left to right; a stack's blocks after it.
const ordered = (s) => [...(s.blocks || [])].sort((a, b) => {
  const p = a.layout?.desktop?.area || [0, 0], q = b.layout?.desktop?.area || [0, 0];
  return p[0] - q[0] || p[1] - q[1];
}).flatMap((b) => [b, ...(b.children || [])]);

// 'rgb(1, 2, 3)' or 'rgba(1, 2, 3, 0.5)' as { rgb, a }; anything else null.
export const cssColor = (c) => {
  const m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(String(c || '').trim());
  return m ? { rgb: [+m[1], +m[2], +m[3]], a: m[4] == null ? 1 : +m[4] } : null;
};

// The words on a block as drawn: a text node's colour against the first filled box under it, else the section's
// background. A section with a picture, video or art behind it is not judged. Gives the lowest ratio, or null.
function lowestContrast(el, sectionEl, win) {
  const back = sectionEl?.querySelector(':scope > .section-background');
  if (!back || back.querySelector('img, video, svg, canvas')) return null;
  const base = cssColor(win.getComputedStyle(back).backgroundColor);
  if (!base || base.a < 1) return null;
  let low = null;
  const root = el.querySelector('.sqs-html-content') || el; // the words only, not the editor's marks on the block
  const walk = el.ownerDocument.createTreeWalker(root, 4);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.data.trim() || !n.parentElement) continue;
    const ink = cssColor(win.getComputedStyle(n.parentElement).color);
    if (!ink || win.getComputedStyle(n.parentElement).visibility === 'hidden') continue;
    let under = base;
    for (let p = n.parentElement; p && p !== el.parentElement; p = p.parentElement) {
      const bg = cssColor(win.getComputedStyle(p).backgroundColor);
      if (bg && bg.a > 0) { under = bg.a < 1 ? { rgb: bg.rgb.map((x, i) => x * bg.a + base.rgb[i] * (1 - bg.a)), a: 1 } : bg; break; }
    }
    const r = contrastOf(ink, under, {});
    if (low == null || r < low) low = r;
  }
  return low;
}

// The rows: { sid, bid, what, where, tab, field }, in page order. doc and blockEl give the drawn page for contrast.
export function pageIssues(model, words, { doc, win, blockEl, pages = pageNames(), sizeOf = storedSize, phoneWidth = pickedWidth() ?? 375 } = {}) {
  const out = [], links = { anchors: anchorsOf(model), pages };
  let level = 0, h1 = 0;
  for (const s of model.sections || []) {
    const where = sectionName(s, words), sEl = doc?.querySelector(`section[data-section-id="${s.id}"]`);
    if (emptySection(s)) out.push({ sid: s.id, bid: null, what: 'Empty section', where, block: 'Section', tab: null, field: null });
    for (const b of ordered(s)) {
      const row = (what, tab = null, field = null) => out.push({ sid: s.id, bid: b.id, what, where, block: kind(b), tab, field });
      const linkRow = (what) => what && row(what, 'Content', '[data-link="open"], [data-link="edit"]');
      // A template's Image with no picture is a blank box on the published page; its row opens Add an Image.
      if (b.type === 'image' && (b.empty || !b.src)) row('Image with no picture', 'Content', '[data-image-act="replace"]');
      if (b.type === 'image' && needsAlt(b)) row('Picture without alt text', 'Content', 'input[data-content="alt"]');
      // A Video with no clip and an Embed with no player and no code publish as a blank box (render.js); a new Code block's
      // starter words and a Map with no place (its made-up town) publish as they are. Each row opens the field that fixes it.
      if (b.type === 'video' && !b.html && !b.video?.src) row('Video with no clip', 'Content', '[data-video-act="add"]');
      if (b.type === 'embed' && !b.html && !(b.embedAs !== 'code' && embedPlayer(b.embedUrl))) row('Embed with nothing in it', 'Content', b.embedAs === 'code' ? '[data-embed="data"]' : 'input[data-content="embedUrl"]');
      if (b.type === 'code' && String(b.html ?? '').trim() === CODE_STARTER) row('Code block still says Hello, World!', 'Content', 'textarea[data-content="code"]');
      if (b.type === 'map' && !hasPlace(placeOf(b))) row('Map with no address', 'Content', 'input[data-content="mapAddress"]');
      if (b.type === 'image' && !b.lightbox) linkRow(linkIssues(b.href, links));
      if (b.type === 'button') {
        if (!String(b.label || '').trim()) row('Button with no words', 'Content', 'input[data-content="label"]');
        else if (!String(b.href || '').trim()) row('Button with no address', 'Content', '[data-link="open"], [data-link="edit"]');
        else linkRow(linkIssues(b.href, links));
      }
      for (const [what, tab, field] of blockWeight(b, sizeOf)) row(what, tab, field);
      const h = html(b);
      if (!h) continue;
      const parsed = new DOMParser().parseFromString(h, 'text/html').body;
      for (const a of parsed.querySelectorAll('a')) {
        if (!a.textContent.trim() && !a.querySelector('img[alt]:not([alt=""])')) row('Empty link');
        else if (!String(a.getAttribute('href') || '').trim()) row('Link with no address');
        else { const w = linkIssues(a.getAttribute('href'), links); if (w) row(w); }
      }
      for (const [i, el] of [...parsed.querySelectorAll('h1, h2, h3, h4, h5, h6')].entries()) {
        const n = Number(el.tagName[1]), own = b.type === 'text' && b.textHtml == null; // a Text's own heading gets a Fix (page-check-fix.js)
        const headRow = (what) => { row(what); if (own) out.at(-1).heading = i; };
        if (n === 1 && ++h1 === 2) headRow('More than one H1');
        if (level && n > level + 1) headRow(`Skipped heading level (H${level} then H${n})`);
        level = n;
      }
      const el = win && blockEl?.(b.id);
      const r = el && lowestContrast(el, sEl, win);
      if (r != null && r < 4.5) row(`Hard-to-read text (${r.toFixed(1)}:1)`);
    }
  }
  return out.concat(wordIssues(model, words), phoneIssues(model, words, phoneWidth)); // the Words rows, then the Phones rows last, each under its own heading
}

export const isCheckKey = (e) => (e.metaKey || e.ctrlKey) && e.altKey && !e.shiftKey && e.code === 'KeyK';

// menu: #dev-pop; frame: the canvas iframe; ed: { model(), words, blockEl(bid), busy(), fix(row), fillAlt(), step(label, edit) }.
// step makes one undo step of edit(model), which gives the ids of the sections it changed (a heading Fix).
export function bindPageCheck(menu, frame, ed) {
  const toggle = document.getElementById('dev-toggle');
  const item = document.createElement('button');
  item.className = 'btn'; item.id = 'page-check-open'; item.textContent = 'Check Page';
  item.setAttribute('aria-keyshortcuts', 'Meta+Alt+K');
  menu?.insertBefore(item, menu.querySelector('#shortcuts-open')?.nextSibling || null);
  const panel = document.createElement('div');
  panel.className = 'page-check'; panel.id = 'page-check'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Check Page');
  panel.innerHTML = '<div class="page-check-head"><h2>Check Page</h2><button type="button" class="page-check-close" aria-label="Close Check Page">×</button></div><p class="page-check-count" role="status" aria-live="polite"></p><ul class="page-check-list"></ul>';
  document.body.append(panel);
  let rows = [], opener = null;
  const list = panel.querySelector('ul');
  function refresh() {
    if (panel.hidden || ed.busy()) return;
    const d = frame?.contentDocument;
    rows = pageIssues(ed.model(), ed.words, { doc: d, win: frame?.contentWindow, blockEl: ed.blockEl });
    panel.querySelector('.page-check-count').textContent = rows.length ? `${rows.length} ${rows.length === 1 ? 'issue' : 'issues'}` : 'No issues found';
    const phone = rows.findIndex((r) => r.view === 'mobile'), wordsAt = rows.findIndex((r) => r.group === 'words');
    const altAt = ed.fillAlt ? rows.findIndex((r) => r.what === 'Picture without alt text') : -1; // Fill all opens the Alt Text list (alt-list.js)
    const fixable = new Set(ed.step ? rows.flatMap((r, i) => (fixAllPlan([r]).length ? [i] : [])) : []), fixAt = Math.min(...fixable); // heading rows with a Fix
    list.innerHTML = rows.map((r, i) => `${i === altAt ? '<li class="page-check-group" role="presentation"><button type="button" class="page-check-fill" data-fill-alt>Fill all</button></li>' : ''}${i === wordsAt ? '<li class="page-check-group" role="presentation"><h3>Words</h3></li>' : ''}${i === phone ? '<li class="page-check-group" role="presentation"><h3>Phones</h3></li>' : ''}${i === fixAt ? '<li class="page-check-group" role="presentation"><button type="button" class="page-check-fill" data-fix-all>Fix all</button></li>' : ''}<li${fixable.has(i) ? ' class="page-check-has-fix"' : ''}><button type="button" class="page-check-row" data-row="${i}"><span class="page-check-what">${esc(r.what)}</span><span class="page-check-where">${r.bid ? `${esc(r.block)} in ` : ''}${esc(r.where)}</span></button>${fixable.has(i) ? `<button type="button" class="page-check-fix" data-fix="${i}" aria-label="Fix: ${esc(r.what)}">Fix</button>` : ''}</li>`).join('');
  }
  function open() {
    if (!menu.hidden) { menu.hidden = true; toggle?.setAttribute('aria-expanded', 'false'); }
    opener = document.activeElement;
    panel.hidden = false;
    refresh();
    (list.querySelector('.page-check-row') || list.querySelector('button') || panel.querySelector('.page-check-close')).focus();
  }
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    (opener?.isConnected && opener !== document.body ? opener : toggle)?.focus({ preventScroll: true });
  }
  item.addEventListener('click', open);
  panel.querySelector('.page-check-close').addEventListener('click', close);
  // Fix, or Fix all, is one undo step; the focus goes to the row now where the pressed one was, as the list is drawn again.
  const fixHeadings = (picked, at) => {
    const plan = fixAllPlan(picked);
    if (!plan.length || ed.busy()) return;
    ed.step('Fixed heading level', (m) => applyHeadingFixes(m, plan));
    refresh();
    const left = list.querySelectorAll('.page-check-row');
    (left[Math.min(at, left.length - 1)] || panel.querySelector('.page-check-close')).focus();
  };
  // Under 768 px wide the Block Editor opens under this panel, so a row that opens one closes the panel, the focus left on
  // the field it opened (Cmd+Alt+K opens the list again).
  list.addEventListener('click', (e) => { if (e.target.closest('[data-fix-all]')) { fixHeadings(rows, 0); return; } const f = e.target.closest('[data-fix]'); if (f) { fixHeadings([rows[Number(f.dataset.fix)]], Number(f.dataset.fix)); return; } if (e.target.closest('[data-fill-alt]')) { close(); ed.fillAlt(); return; } const b = e.target.closest('[data-row]'); const r = b && rows[Number(b.dataset.row)]; if (r?.bid) { ed.fix(r); if (r.tab && innerWidth < 768) panel.hidden = true; } else if (r) frame?.contentDocument?.querySelector(`section[data-section-id="${r.sid}"]`)?.scrollIntoView({ block: 'start' }); });
  panel.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the panel's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const all = [...list.querySelectorAll('button')], at = all.indexOf(document.activeElement);
      if (!all.length) return;
      e.preventDefault();
      all[(at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus();
    }
    if (isCheckKey(e)) { e.preventDefault(); close(); }
  });
  const onKey = (e) => {
    if (!isCheckKey(e) || e.defaultPrevented || ed.busy()) return;
    e.preventDefault();
    if (panel.hidden) open(); else close();
  };
  document.addEventListener('keydown', onKey);
  const bindFrame = () => { const d = frame?.contentDocument; if (d && !d.__pageCheckBound) { d.__pageCheckBound = true; d.addEventListener('keydown', onKey); } };
  frame?.addEventListener('load', bindFrame);
  bindFrame();
  return { open, close, refresh, isOpen: () => !panel.hidden };
}
