// Export HTML and Export Site first look through what they are about to write (ours, not read on the oracle). They name:
// a link to a site page that does not exist ('/pricing' with no Pricing page), an #anchor with no section or block of
// that id on the page it points at, a #form-<id> with no such form there, a Button or Image Link whose address is set
// to nothing ('' or '#'; a Button never given a link is left alone, as the demo's are), and an Image or section
// background whose picture is a blob: address the tab no longer holds. With any found, a dialog lists them by page,
// section and block, each with Show, and asks Export anyway or Cancel; with none the export goes straight ahead.
// Only plain page addresses are judged ('/about', '/about/#team'); '/s/file.pdf' and outside links are not.
import { siteModels } from './export-site.js';
import { sitePages } from './page-list.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const KIND = { text: 'Text', button: 'Button', image: 'Image', form: 'Form', scrolling: 'Scrolling', video: 'Video' };
const kindOf = (t) => KIND[t] || String(t || 'Block').replace(/^./, (c) => c.toUpperCase());
const plain = (html) => String(html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&[a-z#0-9]+;/gi, '').split(/\s+/).filter(Boolean);
const labelOf = (b) => {
  if (b.type === 'text') { const w = plain(b.html); return w.slice(0, 5).join(' ') + (w.length > 5 ? '…' : ''); }
  return b.label || b.alt || b.name || '';
};
const PAGE_PATH = /^\/([a-z0-9-]*)\/?(?:[?#]|$)/i;
const textLinks = (html) => [...String(html || '').matchAll(/<a\b[^>]*?\shref="([^"]*)"/gi)].map((m) => m[1].replace(/&amp;/g, '&'));

// The ids a page has: its sections' Anchor Links, its blocks (block-<id>), ids written in its text; and its forms.
function idsOf(model) {
  const ids = new Set(['header', 'footer']), forms = new Set();
  const walk = (blocks, up) => {
    for (const b of blocks || []) {
      const id = up ? `${up}-${b.id}` : b.id;
      ids.add(`block-${id}`);
      if (b.type === 'form') { forms.add(String(id)); forms.add(String(b.id)); }
      for (const m of String(b.html || '').matchAll(/\sid="([^"]+)"/gi)) ids.add(m[1]);
      walk(b.children, id);
    }
  };
  for (const s of [...(model?.sections || []), ...(model?.footer || [])]) { if (s.anchor) ids.add(s.anchor); walk(s.blocks); }
  return { ids, forms };
}

// pages: the site as [{ name, title, model }] (name null for the demo). read(src) resolves to a Blob, else the picture is
// lost (the editor passes fetch, a check fakes it). only: the names of the pages to look through (all when left out).
// Resolves to [{ page, sid, bid, where, what }] in page, section and block order; bid is the top-level block (or null).
export async function exportProblems(pages, read, only) {
  const byName = new Map(pages.map((p) => [p.name ?? null, p])), idCache = new Map(), lost = new Map();
  const idsAt = (p) => { if (!idCache.has(p)) idCache.set(p, idsOf(p.model)); return idCache.get(p); };
  const isLost = async (src) => {
    if (!lost.has(src)) lost.set(src, Promise.resolve().then(() => read(src)).then((b) => !b, () => true));
    return lost.get(src);
  };
  const pageAt = (slug) => (slug === '' ? byName.get(null) : byName.get(slug) || (slug === 'home' ? byName.get(null) : undefined));
  const out = [];
  for (const p of pages.filter((x) => !only || only.some((n) => (n ?? null) === (x.name ?? null)))) {
    const linkTrouble = (href) => {
      const h = String(href).trim();
      let target = p, hash = '';
      if (h.startsWith('#')) hash = h.slice(1);
      else {
        const m = PAGE_PATH.exec(h);
        if (!m || h.startsWith('//')) return null;
        target = pageAt(m[1].toLowerCase());
        if (!target) return `${h.split(/[?#]/)[0]} is not a page of this site`;
        hash = h.includes('#') ? h.slice(h.indexOf('#') + 1) : '';
      }
      if (!hash || !/^[a-z][\w:.-]*$/i.test(hash)) return null; // '#', '#t=1:20' and the like are not ids
      const { ids, forms } = idsAt(target), on = target === p ? 'this page' : target.title;
      if (/^form-/.test(hash)) return forms.has(hash.slice(5)) ? null : `${h} opens no form on ${on}`;
      return ids.has(hash) ? null : `${h}: no section or block on ${on} has the id ${hash}`;
    };
    const sections = [...(p.model?.sections || []).map((s, i) => [s, `section ${i + 1}`]), ...(p.model?.footer || []).map((s, i) => [s, `footer section ${i + 1}`])];
    for (const [s, sn] of sections) {
      const at = `${p.title}, ${sn}`;
      for (const src of [s.bgImage, s.bgFallback]) {
        if (String(src || '').startsWith('blob:') && await isLost(src)) out.push({ page: p.name ?? null, sid: s.id, bid: null, where: `${at} background`, what: 'the picture is no longer in this tab: upload it again' });
      }
      const walk = async (blocks, top) => {
        for (const b of blocks || []) {
          const bid = top || b.id, label = labelOf(b), where = `${at}, ${kindOf(b.type)}${label ? ` "${label}"` : ''}`;
          const add = (what) => out.push({ page: p.name ?? null, sid: s.id, bid, where, what });
          if ((b.type === 'button' || b.type === 'image') && 'href' in b && /^#?$/.test(String(b.href ?? '').trim())) add('its link has no address');
          for (const href of [b.href, ...textLinks(b.html)].filter((x) => typeof x === 'string' && x.trim())) { const t = linkTrouble(href); if (t) add(t); }
          if (b.type === 'image' && String(b.src || '').startsWith('blob:') && await isLost(b.src)) add('the picture is no longer in this tab: upload it again');
          await walk(b.children, bid);
        }
      };
      await walk(s.blocks, null);
    }
  }
  return out;
}

// The list, with Show on each row, Export anyway and Cancel. Resolves true for Export anyway; Show calls show(problem)
// once the dialog is gone and resolves false.
export function problemsDialog(problems, { show, back } = {}) {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    host.className = 'page-settings export-check';
    const n = problems.length;
    host.innerHTML = `<div class="ps-shade" data-xc="cancel"></div><div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="xc-head" aria-describedby="xc-why"><h2 class="ps-head" id="xc-head">Before you export</h2>
<p class="ps-count ps-why" id="xc-why">${n} thing${n === 1 ? '' : 's'} will not work on the exported page${n === 1 ? '' : 's'}:</p>
<ul class="xc-list" style="list-style:none;margin:0;padding:0;max-height:50vh;overflow:auto;display:flex;flex-direction:column;gap:6px">${problems.map((p, i) => `<li class="xc-row" style="display:flex;gap:8px;align-items:flex-start;justify-content:space-between"><span>${esc(p.where)}: ${esc(p.what)}</span><button type="button" class="ps-cancel" data-xc="show" data-i="${i}">Show</button></li>`).join('')}</ul>
<div class="ps-row"><button type="button" class="ps-cancel" data-xc="cancel">Cancel</button><button type="button" class="ps-save" data-xc="go">Export anyway</button></div></div>`;
    document.body.append(host);
    const close = (value, after) => { host.remove(); if (after) after(); else back?.focus?.(); resolve(value); };
    host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-xc]');
      if (!b) return;
      if (b.dataset.xc === 'go') close(true);
      else if (b.dataset.xc === 'show') close(false, () => show?.(problems[+b.dataset.i]));
      else close(false);
    });
    host.addEventListener('keydown', (e) => {
      e.stopPropagation(); // the dialog's keys are its own
      if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
      if (e.key !== 'Tab') return;
      const all = [...host.querySelectorAll('button')], at = all.indexOf(document.activeElement);
      e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
    });
    host.querySelector('[data-xc="go"]').focus();
  });
}

// The press's check: open is the open model, current its page name (null for the demo); whole for Export Site.
// Resolves true when the export should go on: nothing found, or Export anyway.
export async function checkBeforeExport({ open, current, whole = false, show, back }) {
  const models = await siteModels(current, open);
  const pages = sitePages().map((p, i) => ({ ...p, model: models[i] }));
  if (!pages.some((p) => (p.name ?? null) === (current ?? null))) pages.push({ name: current, title: open.title || current, model: open }); // a page made here
  const problems = await exportProblems(pages, (src) => fetch(src).then((r) => r.blob()), whole ? sitePages().map((p) => p.name) : [current ?? null]);
  return !problems.length || problemsDialog(problems, { show, back });
}
