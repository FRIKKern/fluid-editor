// Export HTML and Export Site look through the pages first (ours, not read on the oracle). They name a link to a site page
// that does not exist (/pricing with no Pricing page), a #name with no section anchor, block or id of that name on the
// page it points at, a #form-<id> with no such form there, a Button or Image Link whose address is blank, and an Image or
// section background whose picture is a blob: address the tab no longer holds (read(src) fails, as embedMedia finds it,
// export-media.js). With any found, a dialog lists them by page, section and block, with Export anyway and Cancel; Show
// on a row closes it and hands the row to show(), which opens that page and the block's panel. Nothing found: no dialog.
// A relative address (bakery, hello@bakery.no) points nowhere in any export: it is named, with the page it may mean.
// A Button with no address at all is a plain button (the demo's Learn more) and Check Page's to name (page-check.js).
import { exportPages, pageRoutes, slug } from './page-list.js';
import { exportHtml } from './render.js';
import { anchorHeadings, headingSlug } from './heading-links.js';
import { decodeExportText } from './export-folders.js';

const PAGE_LINK = /^\/([a-z0-9-]*)\/?(?=[?#]|$)/i; // '/about', '/about#team', '/': one site page, as Preview reads it (preview-links.js)
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
// name@host.tld, as /^[^\s@/:?#]+@[^\s@/:?#]+\.[^\s@/:?#]+$/ takes it: that one tried every '.' after the @ and read on to
// the end from each, so a@b.b.b… with a ':' at its end took seconds. Here the lookahead reads the rest once.
const EMAIL = /^[^\s@/:?#]+@(?=[^\s@/:?#]+$)[^\s@/:?#]+\.[^\s@/:?#]/;
const SPACE = /\s/;
const ID_ATTR = /\sid\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const records = (list) => Array.isArray(list) ? list.filter((item) => item && typeof item === 'object' && !Array.isArray(item)) : [];
const blocksOf = (s) => records(s.blocks).flatMap((b) => [b, ...records(b.children)]);
// 'h', 'r', 'e', 'f' or 'a' in either case at i, as the i flag reads ASCII letters.
const letterAt = (x, i, c) => (x.charCodeAt(i) | 0x20) === c;

// The href values of each <a> in stored text, in order, as
// /<a\b(?:"[^"]*"|'[^']*'|[^"'>])*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi finds them. That one read on from
// each <a to the next > (or the end) and began again at the next <a, so '<a <a <a …>' or a run of '<a' with no > took
// seconds. The walk from an <a goes a quoted value or one other character at a time, and from any one place it goes on
// the same way whichever <a it came from: a place a walk passed without finding an href is not walked again.
function aHrefs(x) {
  const out = [], n = x.length, lastQuote = { '"': x.lastIndexOf('"'), "'": x.lastIndexOf("'") };
  const dead = new Uint8Array(n + 1), walked = [];
  const spaces = (i) => { while (i < n && SPACE.test(x[i])) i++; return i; };
  // The value of an href at i (a space, then href), as [value, its end], or null.
  const hrefAt = (i) => {
    if (!(i + 4 < n && SPACE.test(x[i]) && letterAt(x, i + 1, 104) && letterAt(x, i + 2, 114) && letterAt(x, i + 3, 101) && letterAt(x, i + 4, 102))) return null;
    let q = spaces(i + 5);
    if (x[q] !== '=') return null;
    q = spaces(q + 1);
    const c = x[q];
    if (c === '"' || c === "'") {
      const e = q < lastQuote[c] ? x.indexOf(c, q + 1) : -1;
      return e < 0 ? null : [x.slice(q + 1, e), e + 1];
    }
    let e = q;
    while (e < n && x[e] !== '"' && x[e] !== "'" && x[e] !== '>' && !SPACE.test(x[e])) e++;
    return e > q ? [x.slice(q, e), e] : null;
  };
  for (let s = x.indexOf('<'); s >= 0 && s < n; s = x.indexOf('<', s + 1)) {
    if (!letterAt(x, s + 1, 97) || /\w/.test(x[s + 2] ?? '')) continue;
    walked.length = 0;
    let found = null;
    for (let i = s + 2; !dead[i];) {
      walked.push(i);
      if ((found = hrefAt(i))) break;
      const c = x[i];
      if (i >= n || c === '>') break;
      if (c === '"' || c === "'") {
        const e = i < lastQuote[c] ? x.indexOf(c, i + 1) : -1;
        if (e < 0) break;
        i = e + 1;
      } else i++;
    }
    if (found) { out.push(found[0]); s = found[1] - 1; } else for (const i of walked) dead[i] = 1;
  }
  return out;
}
// The text with each tag, a '<' to the first '>' after it, as a space, as .replace(/<[^>]*>/g, ' ') gives it; a '<' with
// no '>' after it stays. That one read to the end from each such '<', so a long run of them took seconds.
const tagsAsSpaces = (s) => { const end = s.lastIndexOf('>') + 1; return s.slice(0, end).replace(/<[^>]*>/g, ' ') + s.slice(end); };
// '#name' at the end of an address as /#(.*)$/ reads it: the first # with no line break after it, and what follows it.
const hashOf = (t) => {
  const k = t.indexOf('#', Math.max(t.lastIndexOf('\n'), t.lastIndexOf('\r'), t.lastIndexOf('\u2028'), t.lastIndexOf('\u2029')) + 1);
  return k < 0 ? null : t.slice(k + 1);
};
// The address without the / at its end, as .replace(/\/+$/, '') leaves it (that one read each run of / to its end).
const noEndSlashes = (s) => { let e = s.length; while (e && s[e - 1] === '/') e--; return s.slice(0, e); };

// Every address a block holds, but not its stack's children (they are blocks of their own): href fields and <a href> in stored text.
function blockHrefs(b) {
  const out = [];
  const walk = (x, key) => {
    if (typeof x === 'string') {
      if (key === 'href') out.push(x.trim());
      else if (x.includes('<a')) for (const v of aHrefs(x)) out.push(decodeExportText(v).trim());
      return;
    }
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) { for (const v of x) walk(v); return; }
    for (const [k, v] of Object.entries(x)) if (k !== 'children' && k !== 'layout') walk(v, k);
  };
  walk(b);
  return out.filter(Boolean);
}

// The names a '#' can land on in a page: section anchors, block ids (and block-<id>), and any id="" in stored text.
function targetsOf(model) {
  const ids = new Set(), forms = new Set();
  const walk = (x) => {
    if (typeof x === 'string') { if (x.includes('id')) for (const m of x.matchAll(ID_ATTR)) ids.add(decodeExportText(m[1] ?? m[2])); return; }
    if (x && typeof x === 'object') for (const v of Object.values(x)) walk(v);
  };
  for (const s of records(model?.sections)) {
    if (s.anchor) ids.add(s.anchor);
    for (const b of blocksOf(s)) {
      ids.add(String(b.id)); ids.add(`block-${b.id}`);
      if (b.type === 'form') forms.add(String(b.id));
    }
    walk(s.blocks);
  }
  // Read the same markup and assign IDs in the same order as the published page. Template contents stay inert.
  const rendered = new Set();
  if (Array.isArray(model?.sections) && typeof document !== 'undefined') {
    try {
      const page = document.createElement('template');
      page.innerHTML = exportHtml(model, '', '', {}, { rewritePageLinks: false });
      anchorHeadings(page.content, headingSlug);
      for (const node of page.content.querySelectorAll('[id]')) rendered.add(node.id);
    } catch { /* An incomplete model still has its stored targets. */ }
  }
  return { ids, forms, rendered };
}

// 'Button "Book"', 'Image "Cat"', 'Text "Read our story…"': the block's kind and its first words.
export function blockLabel(b) {
  const kind = typeof b.type === 'string' && b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block';
  const raw = String(b.label || b.alt || tagsAsSpaces(String(b.html || '')).replace(/&nbsp;/g, ' ').replace(/&[a-z#0-9]+;/gi, '')).trim();
  const w = raw.split(/\s+/).filter(Boolean);
  return w.length ? `${kind} "${w.slice(0, 4).join(' ')}${w.length > 4 ? '…' : ''}"` : kind;
}

// site: [{ name, title, model }], every page a link may point at (name null is the demo; '/' is home). read(src) gives a
// blob: picture's Blob, or fails when the tab no longer holds it. only: the names of the pages being exported (all when
// left out). A whole-site export leaves out each made page not published or included (p.included, siteEntries): a link
// there is named. Gives { name, sid, bid, text } rows in page, section and block order.
export async function exportProblems(site, read, only, { wholeSite = false } = {}) {
  const byName = new Map(), bySlug = new Map();
  const routeOf = (name) => typeof name === 'string' ? name.toLowerCase() : null;
  const pages = records(site);
  for (const p of pages) {
    const route = routeOf(p.name);
    if (!byName.has(route)) byName.set(route, []);
    byName.get(route).push(p);
    if (p.slug && !bySlug.has(p.slug)) bySlug.set(p.slug, p);
  }
  const targets = new Map(), lost = new Map();
  const targetsOfPage = (p) => { if (!targets.has(p)) targets.set(p, targetsOf(p.model)); return targets.get(p); };
  const isLost = async (src) => {
    if (!lost.has(src)) lost.set(src, Promise.resolve().then(() => read(src)).then((blob) => !blob, () => true));
    return lost.get(src);
  };
  // A relative address (bakery, about/team, ./x) goes to no page of the export: say so, and name the page it may mean.
  // Each address once, and a page by its name from a map made once, not by a look through every page for each address.
  const said = new Map();
  let named = null, titled = null;
  const nowhere = (href) => {
    if (!said.has(href)) said.set(href, nowhereOnce(href));
    return said.get(href);
  };
  const nowhereOnce = (href) => {
    const word = noEndSlashes(decode(href).split(/[?#]/, 1)[0].replace(/^(?:\.\.?\/)+/, ''));
    if (EMAIL.test(word)) return `${href} leads nowhere: an email address needs mailto: in front. Type it again in the link editor, or pick Email there`;
    const want = slug(word);
    if (!named) {
      named = new Map();
      for (const p of pages) if (typeof p.name === 'string' && !named.has(p.slug ?? p.name)) named.set(p.slug ?? p.name, p);
    }
    let page = named.get(want);
    if (!page) {
      titled ??= pages.map((p) => `-${slug(String(p.title || ''))}-`);
      const at = titled.findIndex((t) => t.includes(`-${want}-`));
      page = at < 0 ? undefined : pages[at];
    }
    const fix = 'write the whole address with https://';
    return page ? `${href} leads nowhere: it is no page of this site and no web address. Did you mean ${page.title || page.name || 'Home'}? Pick it in the link editor, or ${fix}`
      : `${href} leads nowhere: it is no page of this site and no web address. Pick a page in the link editor, or ${fix}`;
  };
  // What is wrong with one address on page p, or null.
  const judge = (href, p) => {
    let to = p, hash = null;
    if (href.startsWith('#')) hash = href.slice(1);
    else {
      const m = PAGE_LINK.exec(href);
      if (!m) return href.startsWith('/') || href.startsWith('?') || SCHEME.test(href) ? null : nowhere(href); // the web, mail, phone: not ours to judge
      const name = m[1] ? routeOf(m[1]) : null;
      to = bySlug.get(name) ?? byName.get(name)?.[0] ?? (name === null ? byName.get('home')?.[0] : null);
      if (!to) return `${href} is not a page of this site`;
      if (to.made && wholeSite && !to.included) return `${href} goes to ${to.title}, made in this browser and not published. This export leaves it out.`;
      if (to.made && to !== p && !wholeSite) return null; // Standalone HTML links to the made page's own file; a whole site holds it.
      hash = hashOf(href.slice(m[0].length));
    }
    const id = decode(hash || '');
    if (!id) return null;
    const there = to === p ? 'this page' : to.title || to.name;
    const { ids, forms, rendered } = targetsOfPage(to);
    if (rendered.has(id)) return null;
    const form = /^form-(.+)$/.exec(id);
    if (form) return forms.has(form[1]) ? null : `${href}: no form with that id on ${there}`;
    return ids.has(id) ? null : `${href}: no section, block or heading on ${there} has that name`;
  };
  // Each block's label once, not once per row: a Text with many broken links read its whole text again for each.
  const labels = new Map();
  const labelOf = (b) => {
    const was = labels.get(b);
    if (was && was.type === b.type && was.label === b.label && was.alt === b.alt && was.html === b.html) return was.text;
    const text = blockLabel(b);
    labels.set(b, { type: b.type, label: b.label, alt: b.alt, html: b.html, text });
    return text;
  };
  const rows = [];
  const checked = only === undefined ? pages : [...new Set(only.map(routeOf))].flatMap((route) => byName.get(route) || []);
  for (const p of checked) {
    const title = p.title || p.model?.title || 'This page';
    for (const [i, s] of records(p.model?.sections).entries()) {
      const at = `${title}, section ${i + 1}`;
      const row = (b, what) => rows.push({ name: p.name ?? null, sid: s.id, bid: b ? b.id : null, text: `${at}${b ? `, ${labelOf(b)}` : ''}: ${what}` });
      if (String(s.bgImage || '').startsWith('blob:') && await isLost(s.bgImage)) row(null, 'the background picture is gone from this tab: upload it again');
      for (const b of blocksOf(s)) {
        if ((b.type === 'button' || b.type === 'image') && typeof b.href === 'string' && !b.href.trim()) row(b, b.type === 'button' ? 'the button has no address' : 'the image link has no address');
        if (b.type === 'image' && String(b.src || '').startsWith('blob:') && await isLost(b.src)) row(b, 'the picture is gone from this tab: upload it again');
        for (const href of new Set(blockHrefs(b))) { const what = judge(href, p); if (what) row(b, what); }
      }
    }
  }
  return rows;
}

// The page routes a link may point at, with models for the pages being exported (models in siteModels order, made pages
// published or in include among them: included) and the open page.
export function siteEntries(models, current, open, include = []) {
  const taken = new Map(exportPages(include).map((p, i) => [p.name ?? null, models[i]]));
  const all = pageRoutes().map((p) => {
    const included = taken.has(p.name ?? null);
    return { ...p, included, model: included ? taken.get(p.name ?? null) : (p.name ?? null) === (current ?? null) ? open : undefined };
  });
  if (!all.some((p) => (p.name ?? null) === (current ?? null))) all.push({ name: current ?? null, title: open?.title || current, model: open });
  return all;
}

// The dialog: true for Export anyway; false for Cancel, Escape, the shade or Show (show(row) runs once it is closed).
export function askExport(rows, { back, show } = {}) {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    host.className = 'page-settings export-check';
    host.innerHTML = `<div class="ps-shade" data-ec="cancel"></div><div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="ec-head" aria-describedby="ec-count"><h2 class="ps-head" id="ec-head">Before you export</h2>
<p class="ps-count" id="ec-count">${rows.length} ${rows.length === 1 ? 'thing' : 'things'} will not work in the exported ${rows.length === 1 ? 'page' : 'pages'}:</p>
<ul class="ec-list" style="list-style:none;margin:0 0 12px;padding:0;max-height:50vh;overflow:auto">${rows.map((r, i) => `<li style="display:flex;gap:8px;align-items:baseline;justify-content:space-between;padding:4px 0"><span class="ec-what">${esc(r.text)}</span><button type="button" class="ps-cancel" data-ec-show="${i}">Show</button></li>`).join('')}</ul>
<div class="ps-row"><button type="button" class="ps-cancel" data-ec="cancel">Cancel</button><button type="button" class="ps-save" data-ec="go">Export anyway</button></div></div>`;
    document.body.append(host);
    const close = (value, row) => { host.remove(); if (row) show?.(row); else back?.focus?.(); resolve(value); };
    host.addEventListener('click', (e) => {
      const s = e.target.closest('[data-ec-show]');
      if (s) { close(false, rows[Number(s.dataset.ecShow)]); return; }
      const b = e.target.closest('[data-ec]');
      if (b) close(b.dataset.ec === 'go');
    });
    host.addEventListener('keydown', (e) => {
      e.stopPropagation(); // the dialog's keys are its own
      if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
      if (e.key !== 'Tab') return;
      const all = [...host.querySelectorAll('button')], at = all.indexOf(document.activeElement);
      e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
    });
    host.querySelector('[data-ec="cancel"].ps-cancel').focus();
  });
}

// The whole step: models (or their promise) in sitePages order, the open page's name and model, the names being exported.
// Gives true when the export should go ahead.
// include: made pages a whole-site export takes though not yet published (export-site.js writeSiteZip).
export async function checkBeforeExport({ models, current, open, only, wholeSite, include, read, back, show }) {
  const rows = await exportProblems(siteEntries(await models, current, open, include), read, only, { wholeSite });
  return rows.length ? askExport(rows, { back, show }) : true;
}

// Show on a row of another page: the row is kept for this tab and taken (and forgotten) as that page opens.
const HAND_KEY = 'fluid-editor:export-check:v1';
export function handShow(row, store = globalThis.sessionStorage) {
  try { store.setItem(HAND_KEY, JSON.stringify(row)); } catch {}
}
export function takeShow(current, store = globalThis.sessionStorage) {
  let v = null;
  try { v = JSON.parse(store.getItem(HAND_KEY) || 'null'); store.removeItem(HAND_KEY); } catch {}
  return v && v.sid != null && (v.name ?? null) === (current ?? null) ? v : null;
}
