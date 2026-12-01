// Export HTML and Export Site look through what they are about to write first (ours, not read on the oracle). They name
// a link to a site page that does not exist (/pricing with no Pricing page), an #anchor with no section or element of
// that id on its page, a #form-<id> link with no such form there, a Button or Image Link whose address is set but empty,
// and an Image block or section background whose picture is a blob: address the tab no longer holds (export-media.js
// reads them the same way). A block never given a link is not named: the demo's buttons start so. With anything found a
// dialog lists it by page, section and block, with Export anyway and Cancel; each row's Show closes it and shows the
// block with its panel open (the editor does that). Nothing found: the export goes ahead as before.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const words = (h) => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&[a-z#0-9]+;/gi, '').split(/\s+/).filter(Boolean);
const htmlOf = (b) => [b.html, b.textHtml].filter((h) => typeof h === 'string').join(' ');
const blocksOf = (s) => (s.blocks || []).flatMap((b) => [b, ...(b.children || [])]);
// The page sections, then the footer's.
const sectionsOf = (m) => [...(m.sections || []).map((s, i) => ({ s, name: `section ${i + 1}` })), ...(m.footer || []).map((s) => ({ s, name: 'Footer' }))];
// The hrefs of the links in a block's words.
const linksIn = (h) => [...String(h || '').matchAll(/<a\b[^>]*?\shref\s*=\s*(["'])(.*?)\1/gi)].map((m) => m[2].replace(/&amp;/g, '&'));

// 'Button "Book"', 'Image "Harbour"', 'Text "Our team works…"'.
export function blockName(b) {
  const w = b.type === 'button' ? words(b.label) : b.type === 'image' ? words(b.alt || b.filename) : words(htmlOf(b));
  return w.length ? `${kind(b)} "${w.slice(0, 4).join(' ')}${w.length > 4 ? '…' : ''}"` : kind(b);
}

// The ids a #link can reach on a page: section Anchor Links, every block's block-<id>, ids in the words, the page's own.
export function pageIds(m) {
  const ids = new Set(['', 'top', 'page', 'header', 'footer']);
  for (const { s } of sectionsOf(m)) {
    if (s.anchor) ids.add(String(s.anchor));
    for (const b of blocksOf(s)) {
      ids.add(`block-${b.id}`);
      for (const x of htmlOf(b).matchAll(/\sid\s*=\s*(["'])(.*?)\1/gi)) ids.add(x[2]);
    }
  }
  return ids;
}
const hasForm = (m, id) => sectionsOf(m).some(({ s }) => blocksOf(s).some((b) => b.type === 'form' && String(b.id) === id));

// A link to a site page as { path, hash }: '/about/#team' → { path: 'about', hash: 'team' }; '#x' → { path: null, hash: 'x' }.
// Anything else (another site, mailto:, a file) is null.
const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
export function siteLink(href) {
  const h = String(href || '').trim();
  if (h.startsWith('#')) return { path: null, hash: decode(h.slice(1)) };
  if (!h.startsWith('/') || h.startsWith('//')) return null;
  const [rest, hash = null] = h.split('#');
  const path = rest.split('?')[0].replace(/^\/+|\/+$/g, '').replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '').toLowerCase();
  return { path, hash: hash == null ? null : decode(hash) };
}

// What is wrong with one href on the page named `here`; null when nothing.
function linkProblem(href, here, pages) {
  const l = siteLink(href);
  if (!l) return null;
  let target = here;
  if (l.path != null) {
    target = l.path === '' ? pages.find((p) => p.name == null) || pages[0] : pages.find((p) => p.name === l.path);
    if (!target) return `${href} is not a page of this site`;
  }
  if (!l.hash || !target?.model) return null;
  const on = target === here ? 'this page' : target.title || target.name || 'that page';
  const form = /^form-(.+)$/.exec(l.hash);
  if (form ? hasForm(target.model, form[1]) : pageIds(target.model).has(l.hash)) return null;
  const what = form ? 'no such form' : `no #${l.hash}`;
  return `${href}: there is ${what} on ${on}`;
}

// The problems of one page's model: [{ page, sid, bid, where, what }], in page order; bid is null for a section background.
// pages: the site, [{ name, title, model }] (name null for the demo), this page among them by name. read(src) resolves to
// a Blob, as export-media.js reads an upload; a blob: picture it cannot read is gone.
export async function exportProblems(model, { pages = [], name = null, read = () => Promise.reject(new Error('no reader')) } = {}) {
  const here = pages.find((p) => (p.name ?? null) === (name ?? null)) || { name, title: model.title, model };
  const title = here.title || model.title || 'This page';
  const site = pages.includes(here) ? pages.map((p) => (p === here ? { ...p, model } : p)) : [...pages, { ...here, model }];
  const self = site.find((p) => (p.name ?? null) === (name ?? null));
  const gone = async (src) => { try { return !(await read(src)); } catch { return true; } };
  const out = [];
  for (const { s, name: sname } of sectionsOf(model)) {
    const row = (b, what) => out.push({ page: name ?? null, sid: s.id, bid: b ? b.id : null, where: `${title}, ${sname}, ${b ? blockName(b) : 'background'}`, what });
    if (String(s.bgImage || '').startsWith('blob:') && await gone(s.bgImage)) row(null, 'the background picture is gone from this tab: upload it again');
    for (const b of blocksOf(s)) {
      if (b.type === 'image' && String(b.src || '').startsWith('blob:') && await gone(b.src)) row(b, 'the picture is gone from this tab: upload it again');
      if ((b.type === 'button' || b.type === 'image') && typeof b.href === 'string' && /^#?$/.test(b.href.trim())) row(b, 'its link has no address');
      const hrefs = [...(typeof b.href === 'string' && b.href.trim().length > 1 ? [b.href] : []), ...linksIn(htmlOf(b))];
      for (const href of hrefs) { const what = linkProblem(href, self, site); if (what) row(b, what); }
    }
  }
  return out;
}

// The dialog: resolves 'export' (Export anyway), null (Cancel, Escape) or { show: row } (a row's Show).
export function askExportProblems(rows, { back, title = 'Export' } = {}) {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    host.className = 'page-settings export-check';
    const list = rows.map((r, i) => `<li style="display:flex;gap:8px;align-items:baseline;justify-content:space-between;padding:4px 0"><span>${esc(r.where)}: ${esc(r.what)}</span><button type="button" class="ps-cancel" data-xc-show="${i}" aria-label="Show ${esc(r.where)}">Show</button></li>`).join('');
    host.innerHTML = `<div class="ps-shade" data-xc="cancel"></div><div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="xc-head" aria-describedby="xc-why"><h2 class="ps-head" id="xc-head">${esc(title)}</h2>
<p class="ps-count" id="xc-why">${rows.length === 1 ? 'One thing' : `${rows.length} things`} will not work in the exported file:</p>
<ul class="xc-list" style="list-style:none;margin:0;padding:0;max-height:50vh;overflow:auto">${list}</ul>
<div class="ps-row"><button type="button" class="ps-cancel" data-xc="cancel">Cancel</button><button type="button" class="ps-save" data-xc="go">Export anyway</button></div></div>`;
    document.body.append(host);
    const close = (value, refocus = true) => { host.remove(); if (refocus) back?.focus?.(); resolve(value); };
    host.addEventListener('click', (e) => {
      const show = e.target.closest('[data-xc-show]');
      if (show) { close({ show: rows[+show.dataset.xcShow] }, false); return; }
      const b = e.target.closest('[data-xc]');
      if (b) close(b.dataset.xc === 'go' ? 'export' : null);
    });
    host.addEventListener('keydown', (e) => {
      e.stopPropagation(); // the dialog's keys are its own
      if (e.key === 'Escape') { e.preventDefault(); close(null); return; }
      if (e.key !== 'Tab') return;
      const all = [...host.querySelectorAll('button')], at = all.indexOf(document.activeElement);
      e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
    });
    host.querySelector('[data-xc="go"]').focus();
  });
}

// Before an export: true to go ahead. pages: the site as exportProblems takes it; only: the one page name to look
// through (Export HTML), or undefined for every page (Export Site). show(row) is called for a row's Show.
export async function checkExport({ pages, only, read, back, title, show }) {
  const look = only === undefined ? pages : pages.filter((p) => (p.name ?? null) === (only ?? null));
  const rows = [];
  for (const p of look) rows.push(...await exportProblems(p.model, { pages, name: p.name ?? null, read }));
  if (!rows.length) return true;
  const answer = await askExportProblems(rows, { back, title });
  if (answer && answer.show) { show?.(answer.show); return false; }
  return answer === 'export';
}
