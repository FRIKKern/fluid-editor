// Preview Export (the developer menu, beside Export Site; ours, not read on the oracle): the files Export Site would zip,
// opened in a new tab, so the exported site can be clicked through before it is shared. Nothing is downloaded.
// The open page's file is shown first; each page's title gets ' (export preview)'.
// The tab (about:blank, cut from its opener) holds the pages and shows each in a frame sandboxed without
// allow-same-origin, so the exported pages and the author's scripts in them run with an opaque origin, never the
// editor's (#1878): this origin's storage, cookies, IndexedDB and windows are out of their reach. A page goes in as
// srcdoc, with site.css, site.js and the search index as data: addresses (linkFiles). Pages link each other, so each
// carries a small script: a press on a link to another exported page asks the tab (postMessage), which shows that page
// and scrolls to the link's #part; a ?query cannot go with it. The tab keeps the pages, so it outlives the editor.
import { siteExport } from './export-site.js';
import { exportPages } from './page-list.js';
import { embedMedia, leftOutNote } from './export-media.js';
import { SEAL_FLAGS } from './published-seal.js';

export const PREVIEW_TAG = ' (export preview)';
const MAP_KEY = 'fluid-editor:export-preview:v1'; // where the blob: addresses of an earlier Preview Export were kept

// Resolve links as if the archive were hosted, including relative links from a nested export path.
// Off-site addresses, same-page fragments and query-only links open no other page.
export function fileOf(href, names, from = '') {
  if (!href || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(href)) return null;
  try {
    const origin = 'https://example.invalid';
    const url = new URL(href, origin + '/' + from.split('/').map(encodeURIComponent).join('/'));
    if (url.origin !== origin) return null;
    const path = decodeURIComponent(url.pathname.slice(1)).replace(/\/$/, '');
    const name = path ? [path, `${path}.html`].find((n) => names.includes(n))
      : names.includes('index.html') ? 'index.html' : names[0];
    return name ? { name, hash: url.hash } : null;
  } catch { return null; }
}

// files [{ name, text }] with each href="..." or src="..." that opens one of their names set to urlOf(name) and its
// #part; a name urlOf gives nothing for, and every other address, is left as it is.
export function linkFiles(files, urlOf) {
  const names = files.map((f) => f.name);
  return files.map((f) => (typeof f.text !== 'string' ? f : {
    ...f,
    text: f.text.replace(/(\s(?:href|src)=")([^"]*)"/g, (all, pre, href) => {
      const to = fileOf(href, names, f.name), url = to && urlOf(to.name);
      return url ? `${pre}${url}${to.hash}"` : all;
    }),
  }));
}

// The script each preview page carries before </body>: a plain press on a link to another exported page asks the tab
// to show it, after the page's own handlers had the press; the tab's 'hash' message scrolls to the link's #part.
// An off-site link (or //host) with no target, or _self, _top or _parent, opens in a new tab, as a site that refuses frames would not load here.
// window.__feTop: the page's scripts that act only as the top window (a form's redirect, a newsletter's send) run.
const pageScript = (names, from) => `<script>(()=>{Object.defineProperty(window,'__feTop',{value:true});const fileOf=${fileOf};const names=${scriptJson(names)};const from=${scriptJson(from)};`
  + `addEventListener('click',(e)=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;`
  + `const a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;const t=fileOf(a.getAttribute('href'),names,from);`
  + `if(!t){if(/^(https?:)?\\/\\//i.test(a.getAttribute('href')||'')&&/^(_self|_top|_parent)?$/i.test(a.getAttribute('target')||'')){e.preventDefault();window.open(a.href,'_blank','noopener')}return}`
  + `e.preventDefault();parent.postMessage({fePreview:'open',name:t.name,hash:t.hash},'*')});`
  + `addEventListener('message',(e)=>{if(e.source!==parent||!e.data||e.data.fePreview!=='hash')return;let id='';`
  + `try{id=decodeURIComponent(String(e.data.hash).slice(1))}catch(x){}const el=id&&document.getElementById(id);if(el)el.scrollIntoView()})})()</script>`;

// One page's preview text: ' (export preview)' after its title and the page script before </body>.
export function previewPage(text, names, from = '') {
  const t = text.indexOf('</title>'), withTitle = t < 0 ? text : `${text.slice(0, t)}${PREVIEW_TAG}${text.slice(t)}`;
  const b = withTitle.lastIndexOf('</body>');
  return b < 0 ? withTitle + pageScript(names, from) : `${withTitle.slice(0, b)}${pageScript(names, from)}${withTitle.slice(b)}`;
}

const TYPES = { css: 'text/css', js: 'text/javascript', html: 'text/html' };
const dataOf = (f) => `data:${TYPES[f.name.split('.').pop()] || 'text/plain'};charset=utf-8,${encodeURIComponent(f.text)}`;
// JSON as script source: no '<' and no line separators, so it reads the same wherever the source is put.
const scriptJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

// The tab's own script, run there from its source: pages { name: text }, the first one's name. A message from the
// frame's page naming another page shows it; a name not among the pages does nothing. The title is read as text.
export function previewShell(pages, first) {
  const frame = document.querySelector('iframe');
  let hash = '';
  const titleOf = (text) => { const m = /<title>([\s\S]*?)<\/title>/i.exec(text), t = document.createElement('textarea'); t.innerHTML = m ? m[1] : ''; return t.value; };
  const show = (name, h) => { hash = h; frame.srcdoc = pages[name]; document.title = titleOf(pages[name]); document.documentElement.dataset.shown = name; };
  frame.addEventListener('load', () => { if (hash) frame.contentWindow.postMessage({ fePreview: 'hash', hash }, '*'); });
  addEventListener('message', (e) => {
    if (e.source !== frame.contentWindow || !e.data || e.data.fePreview !== 'open') return;
    const name = String(e.data.name);
    if (Object.prototype.hasOwnProperty.call(pages, name)) show(name, typeof e.data.hash === 'string' && /^#[^<>"']{0,200}$/.test(e.data.hash) ? e.data.hash : '');
  });
  show(first, '');
}

// The tab's document (still about:blank, so a reload shows nothing rather than the editor): the sealed frame and the
// tab's script, made with this module's source and the pages as data, run in the tab.
export function fillTab(d, pages, first) {
  d.documentElement.dataset.fePreview = 'export';
  const style = d.createElement('style');
  style.textContent = 'html, body { margin: 0; height: 100%; overflow: hidden; } iframe { position: fixed; inset: 0; width: 100%; height: 100%; border: 0; display: block; }';
  d.head.append(style);
  const frame = d.createElement('iframe');
  frame.title = 'Export preview';
  frame.setAttribute('sandbox', SEAL_FLAGS);
  frame.setAttribute('allow', 'fullscreen; clipboard-write; autoplay; picture-in-picture; web-share');
  frame.setAttribute('allowfullscreen', '');
  d.body.append(frame);
  const script = d.createElement('script');
  script.textContent = `(${previewShell})(${scriptJson(pages)}, ${scriptJson(first)});`;
  d.body.append(script);
}

// read(): the open model, any open edit closed first. current: the open page's name (null for the demo).
// told(text): the editor's own note of what happened.
export function bindExportPreview({ read, current, told }) {
  try { localStorage.removeItem(MAP_KEY); } catch { /* storage off */ }
  document.getElementById('export-preview').addEventListener('click', async () => {
    // The tab is opened now, while the press still counts as one, and written once the pages are made.
    const tab = window.open('', '_blank');
    if (!tab) { told('Preview Export needs a new tab: the browser blocked it'); return; }
    tab.opener = null; // the tab cannot reach the editor's window through opener

    try {
      // An uploaded video goes in as Export HTML puts it (export-media.js).
      const { model: open, left } = await embedMedia(read(), (src) => fetch(src).then((r) => r.blob()));
      const { files } = await siteExport(open, current);
      const names = files.map((f) => f.name), urls = {};
      for (const f of files.filter((x) => !x.name.endsWith('.html') && typeof x.text === 'string')) urls[f.name] = dataOf(f);
      const pages = {};
      for (const f of linkFiles(files, (n) => urls[n]).filter((x) => x.name.endsWith('.html'))) pages[f.name] = previewPage(f.text, names, f.name);
      const at = exportPages().findIndex(({ name }) => (name ?? null) === (current ?? null));
      const list = Object.keys(pages), shown = list[Math.max(0, at)] ?? list[0];
      fillTab(tab.document, pages, shown);
      told(`Preview Export opened ${shown} in a new tab, ${list.length} pages${leftOutNote(left)}`);
    } catch (e) {
      tab.close();
      told(`Preview Export failed: ${e?.message || e}`);
    }
  });
}
