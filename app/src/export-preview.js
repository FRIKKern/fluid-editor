// Preview Export (the developer menu, beside Export Site; ours, not read on the oracle): the files Export Site would zip,
// opened in a new tab from in-memory blob: addresses, so the exported site can be clicked through before it is shared.
// The open page's file is shown first; each page's title gets ' (export preview)'. Nothing is downloaded.
// site.css and site.js are made first and every page links their blobs (linkFiles). Pages link each other in rings
// (About to Contact and back), so no page can hold another page's blob address before that blob is made: each page
// instead carries a small script that sets its links to other pages from the name-to-address map kept under MAP_KEY in
// this origin's storage (a blob: page shares the editor's origin), on load and again on each press (a list drawn later,
// as a Search Field's other-pages list, is caught too). A link's #part goes with it; a ?query cannot (a blob address
// with a query names no blob). The blobs and the map are let go on the next Preview Export or when the editor tab closes.
import { siteExport } from './export-site.js';
import { sitePages } from './page-list.js';
import { embedMedia, leftOutNote } from './export-media.js';

export const PREVIEW_TAG = ' (export preview)';
const MAP_KEY = 'fluid-editor:export-preview:v1';

// The file among names a link opens, and its #part: '/about', 'about', './about.html', '/about?find=x#s2' open
// about.html; '/' the first page. Off-site addresses (any scheme, //host), '#s2' and '?x' alone open none: null.
// Self-contained: the page script carries its source.
export function fileOf(href, names) {
  if (!href || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(href)) return null;
  const cut = href.search(/[?#]/), path = (cut < 0 ? href : href.slice(0, cut)).replace(/^\.?\//, '').replace(/\/$/, '');
  const hash = (/#.*/.exec(href) || [''])[0];
  const name = path ? [path, `${path}.html`].find((n) => names.includes(n)) : href[0] === '/' ? names[0] : null;
  return name ? { name, hash } : null;
}

// files [{ name, text }] with each href="..." or src="..." that opens one of their names set to urlOf(name) and its
// #part; a name urlOf gives nothing for, and every other address, is left as it is.
export function linkFiles(files, urlOf) {
  const names = files.map((f) => f.name);
  return files.map((f) => (typeof f.text !== 'string' ? f : {
    ...f,
    text: f.text.replace(/(\s(?:href|src)=")([^"]*)"/g, (all, pre, href) => {
      const to = fileOf(href, names), url = to && urlOf(to.name);
      return url ? `${pre}${url}${to.hash}"` : all;
    }),
  }));
}

// The script each preview page carries before </body>: its links to other pages become their blob addresses.
const pageScript = (names) => `<script>(()=>{const fileOf=${fileOf};const names=${JSON.stringify(names)};let map={};`
  + `try{map=JSON.parse(localStorage.getItem(${JSON.stringify(MAP_KEY)})||'{}')}catch(e){}`
  + `const fix=(a)=>{const t=fileOf(a.getAttribute('href'),names);if(t&&map[t.name])a.setAttribute('href',map[t.name]+t.hash)};`
  + `document.querySelectorAll('a[href]').forEach(fix);`
  + `document.addEventListener('click',(e)=>{const a=e.target.closest&&e.target.closest('a[href]');if(a)fix(a)},true)})()</script>`;

// One page's preview text: ' (export preview)' after its title and the page script before </body>.
export function previewPage(text, names) {
  const t = text.indexOf('</title>'), withTitle = t < 0 ? text : `${text.slice(0, t)}${PREVIEW_TAG}${text.slice(t)}`;
  const b = withTitle.lastIndexOf('</body>');
  return b < 0 ? withTitle + pageScript(names) : `${withTitle.slice(0, b)}${pageScript(names)}${withTitle.slice(b)}`;
}

const TYPES = { css: 'text/css', js: 'text/javascript', html: 'text/html' };
let held = [];
const letGo = () => {
  for (const u of held) URL.revokeObjectURL(u);
  held = [];
  try { localStorage.removeItem(MAP_KEY); } catch {}
};
const blobOf = (f) => {
  const url = URL.createObjectURL(new Blob([f.text], { type: `${TYPES[f.name.split('.').pop()] || 'application/octet-stream'};charset=utf-8` }));
  held.push(url);
  return url;
};

// read(): the open model, any open edit closed first. current: the open page's name (null for the demo).
// told(text): the editor's own note of what happened.
export function bindExportPreview({ read, current, told }) {
  addEventListener('pagehide', letGo);
  document.getElementById('export-preview').addEventListener('click', async () => {
    // The tab is opened now, while the press still counts as one, and pointed at the page once it is made.
    const tab = window.open('', '_blank');
    if (!tab) { told('Preview Export needs a new tab: the browser blocked it'); return; }
    tab.opener = null; // the exported page cannot reach the editor's window through opener

    try {
      // An uploaded video goes in as Export HTML puts it (export-media.js).
      const { model: open, left } = await embedMedia(read(), (src) => fetch(src).then((r) => r.blob()));
      const { files } = await siteExport(open, current);
      letGo();
      const pages = files.filter((f) => f.name.endsWith('.html')), names = files.map((f) => f.name), urls = {};
      for (const f of files.filter((x) => !x.name.endsWith('.html'))) urls[f.name] = blobOf(f);
      const map = {};
      for (const f of linkFiles(files, (n) => urls[n]).filter((x) => x.name.endsWith('.html'))) map[f.name] = blobOf({ ...f, text: previewPage(f.text, names) });
      try { localStorage.setItem(MAP_KEY, JSON.stringify(map)); } catch {}
      const at = sitePages().findIndex(({ name }) => (name ?? null) === (current ?? null));
      const shown = pages[Math.max(0, at)].name;
      tab.location.replace(map[shown]);
      told(`Preview Export opened ${shown} in a new tab, ${pages.length} pages${leftOutNote(left)}`);
    } catch (e) {
      tab.close();
      told(`Preview Export failed: ${e?.message || e}`);
    }
  });
}
