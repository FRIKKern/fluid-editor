// Export Site's One file (ours, not read on the oracle): the whole site as one .html, sent as one attachment. Each page is
// rendered as Export Site renders it (render.js exportHtml); the file keeps the first page's head, header, footer, pop-ups
// and scripts once, and each page's sections in a <main data-page hidden> of their own, its own <style>s in the head,
// switched on with it. Links to the site's pages (header, text links, Buttons) become #/about; a small script shows the
// page the address names (an unknown one shows Page Not Found, page-missing.js), so Back and Forward move between pages,
// and each switch sets the tab's title (the page's SEO Title, page-seo-title.js, as its own export's <title>) and scrolls to the top, and counts for a Promotional Pop-up's page views. The page scripts find blocks in every page, as they come;
// each other page's block animation rows play beside the first page's.
// A Search Field's 'Also on' list (search-pages.js) counts the file's other pages and links to their #/page.
import { exportHtml, escapeHtml } from './render.js';
import { MOTION_SCRIPT } from './animations.js';
import { changeExportAttributes, exportAttributes, exportHead, exportTags, rewriteFileLinks } from './export-folders.js';
import { canonicalLink } from './export-sitemap.js';
import { styleText } from './custom-css.js';
import { bindSearchPages } from './search-pages.js';
import { hitsIn, searchStem } from './search-stem.js';
import { fileName, saveFile } from './page-file.js';
import { embedFonts, fontsNote } from './export-fonts.js';
import { shrinkNote } from './export-shrink.js';
import { pageNames, siteExportModels } from './export-site.js';
import { sitePages } from './page-list.js';
import { fadeWanted, swapWithFade } from './onefile-fade.js';
import { pageSeoTitle } from './page-seo-title.js';

const MAIN_OPEN = '<main id="page" tabindex="-1">\n', MAIN_CLOSE = '</main>';

// The page's name in the address: '' for the first page, else its file's name ('about' for about.html).
const routeOf = (name, i) => (i ? name.replace(/\.html$/, '') : '');

// Runs in the file: shows the main the address names (#/about; no hash the first page), its styles on, the others off.
// A move to another page cross-fades with the header held still (onefile-fade.js); the first show at load swaps at once.
function switchPages(doc, win) {
  const mains = [...doc.querySelectorAll('main[data-page]')];
  let shown = null;
  const routeNow = () => {
    const h = win.location.hash;
    if (!h || h === '#') return '';
    if (!h.startsWith('#/')) return null;
    const path = h.slice(2);
    try { return decodeURIComponent(path); } catch { return path; }
  };
  const show = (route, scroll) => {
    const on = mains.find((m) => m.dataset.page === route) || mains.find((m) => 'missing' in m.dataset) || mains[0];
    const from = shown; shown = on.dataset.page;
    const swap = () => {
      for (const m of mains) { m.hidden = m !== on; if (m === on) m.id = 'page'; else m.removeAttribute('id'); }
      for (const s of doc.querySelectorAll('style[data-page-style]')) s.media = s.dataset.pageStyle === on.dataset.page ? s.dataset.pageMedia ?? 'all' : 'not all';
      for (const a of doc.querySelectorAll('#header-nav a[href^="#/"]')) {
        if (a.getAttribute('href') === `#/${encodeURIComponent(on.dataset.page)}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      }
      doc.title = on.dataset.title;
      if (scroll) win.scrollTo({ top: 0, behavior: 'instant' });
    };
    if (scroll && fadeWanted(win, from, on.dataset.page)) swapWithFade(win, swap); else swap();
    // Another page: a Promotional Pop-up counts it as a page seen (promo-pageviews.js); the one at load it counted already.
    if (from !== shown) doc.dispatchEvent(new win.CustomEvent('fe-page-shown', { detail: { route: shown, missing: 'missing' in on.dataset, first: from === null } }));
  };
  win.addEventListener('hashchange', () => { const r = routeNow(); if (r !== null) show(r, true); }); // #page (Skip to content) stays put
  show(routeNow() ?? '', false);
}

// Runs in the file, after switchPages: a Search Field's 'Also on' list counts the words in each other page's main, their other
// forms too (search-stem.js hitsIn, written into the script).
const SKIP = 'script, style, textarea, select, template, noscript, .search-block';
function countIn(main, needle) {
  const walker = main.ownerDocument.createTreeWalker(main, 4 /* SHOW_TEXT */);
  let n = 0;
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (t.parentElement?.closest(SKIP)) continue;
    n += hitsIn(t.nodeValue, needle, main.ownerDocument.documentElement.lang).length;
  }
  return n;
}
const SEARCH_SCRIPT = `(() => { const SKIP = ${JSON.stringify(SKIP)}; const { hitsIn } = (${searchStem})(); const countOnPage = ${countIn};
const mains = () => [...document.querySelectorAll('main[data-page]:not([data-missing])')];
const pages = { [Symbol.iterator]: () => mains().filter((m) => m.hidden).map((m) => ({ name: m.dataset.page, label: m.dataset.label })).values() };
(${bindSearchPages})(document, { pages, modelOf: (name) => mains().find((m) => m.dataset.page === name), hrefOf: (name) => '#/' + encodeURIComponent(name) });
})();`;

function mainBounds(html) {
  let from, depth = 0;
  for (const tag of exportTags(html)) {
    if (tag.name !== 'main') continue;
    if (from === undefined) {
      if (!html.startsWith(MAIN_OPEN, tag.at)) continue;
      from = tag.at;
    }
    depth += tag.close ? -1 : 1;
    if (!depth) return { from, to: tag.at };
  }
  throw new Error('Exported page has no complete main element');
}

// models: the site's pages in the Pages menu's order (Page Not Found, file 404.html, among them); slug: the first page's
// own name, whose header link starts marked. One .html text.
export function oneFileHtml(models, siteCss, slug = '') {
  const names = pageNames(models), routes = names.map(routeOf), css = styleText(siteCss);
  const pages = models.map((m, i) => {
    const html = exportHtml(m, css, i ? '' : slug, {}, { rewritePageLinks: false });
    const head = exportHead(html), { from, to } = mainBounds(html);
    if (head.end === null) throw new Error('Exported page has no complete head element');
    const pageStyles = head.tags.filter((s) => s.name === 'style' && s.text !== `<style>${css}</style>`);
    const styles = pageStyles.map((s) => {
      const media = exportAttributes(s).get('media');
      const keep = media === undefined ? '' : ` data-page-media="${escapeHtml(media)}"`;
      return changeExportAttributes(s, (key) => key === 'media' ? null : undefined)
        .replace(/^<style\b/i, () => `<style data-page-style="${escapeHtml(routes[i])}"${keep} media="${escapeHtml(i ? 'not all' : media ?? 'all')}"`);
    });
    const label = sitePages()[i]?.title || m.title || 'Page';
    // Its own canonical link, for the code a print of it ends with (print-qr.js); the head keeps only the first page's.
    const canonical = canonicalLink(head.tags)?.get('href');
    const main = `<main data-page="${escapeHtml(routes[i])}" data-title="${escapeHtml(pageSeoTitle(m))}" data-label="${escapeHtml(label)}"`
      + `${canonical ? ` data-canonical="${escapeHtml(canonical)}"` : ''}`
      + `${m.file === '404.html' && names[i] === m.file ? ' data-missing' : ''} tabindex="-1"${i ? ' hidden' : ' id="page"'}>\n${html.slice(from + MAIN_OPEN.length, to)}</main>`;
    // Its block animations (render.js motionScript), which the first page's script does not hold.
    const at = i ? html.indexOf(`\n(() => { ${MOTION_SCRIPT}`, to) : -1, stop = at < 0 ? -1 : html.indexOf('\n})();', html.indexOf('const ROWS = ', at));
    const motion = stop < 0 ? '' : html.slice(at, stop + '\n})();'.length);
    return { html, head, pageStyles, styles, main, from, to, motion };
  });
  const [first] = pages;
  let headAt = 0;
  const head = first.pageStyles.map((s) => {
    const keep = first.html.slice(headAt, s.at);
    headAt = s.at + s.text.length;
    return keep;
  }).join('') + first.html.slice(headAt, first.head.end);
  // A Promotional Pop-up for one page only is here when it is the first page's: it waits only while that page is shown.
  const only = models[0]?.promoPopup?.pages === 'this' ? '<div data-route="" class="fe-promo ' : '<div class="fe-promo ';
  const tail = first.html.slice(first.to + MAIN_CLOSE.length).replace('<div class="fe-promo ', only), end = tail.lastIndexOf('</body>');
  const text = `${head}<style>main[data-page][hidden]{display:none!important}</style>\n`
    + `${pages.flatMap((p) => p.styles).join('\n')}\n${first.html.slice(first.head.end, first.from)}`
    + `${pages.map((p) => p.main).join('\n')}\n${tail.slice(0, end)}<script>(() => { const fadeWanted = ${fadeWanted}; const swapWithFade = ${swapWithFade};\n(${switchPages})(document, window); })();\n${SEARCH_SCRIPT}${pages.map((p) => p.motion).join('')}</script>\n${tail.slice(end)}`;
  // Each link to one of the site's pages opens its #/page; a #part or ?query of it cannot ride along.
  return rewriteFileLinks(text, names, (to, _suffix, key, tag) => key === 'href' && (tag === 'a' || tag === 'area')
    ? `#/${encodeURIComponent(routes[names.indexOf(to)].toWellFormed())}` : undefined);
}

// The One file button after the Export Site button: saves <site title>.html, every page in it, and says so in the note.
export function bindOneFile(button, { read, current, told }) {
  const one = document.createElement('button');
  one.className = 'btn'; one.id = 'export-onefile'; one.type = 'button'; one.textContent = 'One file';
  one.title = 'Export Site as one .html file: its header links switch between the pages';
  button.after(one);
  one.addEventListener('click', async () => {
    const { text } = await writeOneFile(read(), current);
    document.getElementById('page-file-note').textContent = text;
    told(text);
  });
}

// The whole site as one .html, saved: { name, pages, text } (pages: the site's pages, Page Not Found not counted; text: the
// editor's note). The One file button and the Export dialog (export-dialog.js) both save it.
export async function writeOneFile(open, current) {
  const { css, models, shrunk } = await siteExportModels(open, current, { routes: true });
  const { html, ...fonts } = await embedFonts(oneFileHtml(models, css, sitePages()[0]?.name || 'home'), fetch);
  const name = saveFile(html, fileName(open.header?.title || 'site', 'html'), 'text/html');
  const kb = Math.max(1, Math.round(new TextEncoder().encode(html).length / 1024)).toLocaleString('en-US');
  return { name, pages: models.length - 1, text: `Exported ${name}, ${models.length - 1} pages in one file, ${kb} KB${shrinkNote(shrunk)}${fontsNote(fonts)}` };
}
