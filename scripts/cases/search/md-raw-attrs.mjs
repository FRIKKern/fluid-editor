// scripts/cases/search/md-raw-attrs.mjs: raw HTML in Markdown keeps only safe attributes (markdown.js KEPT_ATTR; ours,
// task-82175dc0e4660afa). Whoever writes a Markdown block must not be able to lay a layer over the published page, run
// a handler or a javascript: link, or hook into the page's own classes, ids and data-* attributes.
import { readFileSync, readdirSync } from 'node:fs';
import { markdownHtml } from '../../../app/src/markdown.js';

const app = new URL('../../../app/', import.meta.url), src = new URL('src/', app);
// The attributes of every tag a browser would read in the output, as [tag, name, value].
const attrsOf = (html) => [...html.matchAll(/<([a-z][a-z\d-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi)]
  .flatMap(([, tag, rest]) => [...rest.matchAll(/([^\s=/"'<>`]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g)].map(([, k, v]) => [tag.toLowerCase(), k.toLowerCase(), (v ?? '').replace(/^["']|["']$/g, '')]));

export default ({ query }) => {
  const no = (md, bad, what) => {
    const html = markdownHtml(md), hit = attrsOf(html).filter(bad);
    query(!hit.length, `raw HTML ${JSON.stringify(md)}: ${what}, got ${html}`);
    return html;
  };
  // A fixed overlay over the page: the style goes, whatever the case, spacing or quoting; the words stay.
  for (const md of [
    '<div style="position:fixed;inset:0;z-index:2147483647;background:#fff">Session expired. <a href="https://evil.example/login">Sign in again</a></div>',
    '<span STYLE = \'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh\'>x</span>',
    '<p style=position:fixed>x</p>', '<a href="/x" style="position:absolute;top:0">x</a>', '<div style="background:url(javascript:alert(1))">x</div>',
    'Inline <span style="position:fixed;inset:0">over</span> words.', '<div style="a" style="position:fixed">x</div>',
  ]) {
    const html = no(md, ([, k]) => k === 'style', 'no style attribute');
    query(!/position|inset|z-index/i.test(html), `raw HTML ${JSON.stringify(md)}: no positioning left in ${html}`);
  }
  query(/Sign in again/.test(markdownHtml('<div style="position:fixed">Sign in again</div>')), 'a refused style keeps the words');
  // The page's own CSS keeps raw HTML in the flow too, so a class of ours or Custom CSS cannot position it either.
  const guard = /\[data-preserve-html-node\], \[data-preserve-html-node\]::before, \[data-preserve-html-node\]::after \{ position: static !important; \}/;
  query(guard.test(readFileSync(new URL('site.css', src), 'utf8')), 'site.css keeps [data-preserve-html-node] position: static !important');
  query(guard.test(readFileSync(new URL('editor-shell.css', src), 'utf8')), 'editor-shell.css keeps the Markdown Preview\'s raw HTML position: static !important');
  // Every on* handler goes, however it is written.
  for (const md of [
    '<b onclick="alert(1)">x</b>', '<img src="/a.png" onerror="alert(1)">', '<img src=x onerror=alert(1)>', '<a href="/x" ONMOUSEOVER="alert(1)">x</a>',
    '<details open ontoggle=alert(1)><summary>s</summary></details>', '<div onpointerenter = \'alert(1)\'>x</div>', '<p title="a" onfocus="alert(1)" tabindex="1">x</p>',
    '<span onanimationstart=alert(1) class="x">x</span>', 'Inline <em onclick=alert(1)>x</em>.',
  ]) no(md, ([, k]) => /^on/.test(k) || k === 'tabindex', 'no handler (or tabindex)');
  // A javascript: (or other script or data) URL never reaches an href or a src, written any way a browser would still run.
  for (const md of [
    '<a href="javascript:alert(1)">x</a>', '<a href="JaVaScRiPt:alert(1)">x</a>', '<a href="java&#x09;script:alert(1)">x</a>', '<a href="&#106;&#97;vascript:alert(1)">x</a>',
    '<a href="  javascript:alert(1)">x</a>', '<a href="javascript&colon;alert(1)">x</a>', '<img src="javascript:alert(1)">', '<a href="vbscript:x">x</a>',
    '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">x</a>', '<img src="data:image/svg+xml,<svg onload=alert(1)>">',
    '<a href="javascript:alert(1)" href="/fine">x</a>', '[x](javascript:alert(1))', '![x](javascript:alert(1))',
  ]) no(md, ([, k, v]) => /^(?:href|src)$/.test(k) && /^\s*(?:javascript|vbscript|data)/i.test(v.replace(/[\s\x00-\x1f]/g, '')), 'no script or data URL');
  // Attributes that load or submit or hook in: srcdoc, formaction, srcset, data-*, name, rel=opener and the like.
  for (const md of [
    '<div srcdoc="<script>alert(1)</script>">x</div>', '<b formaction="javascript:alert(1)">x</b>', '<img src="/a.png" srcset="javascript:alert(1) 1x">',
    '<div data-lightbox="https://evil.example" data-href="javascript:alert(1)">x</div>', '<a href="/x" name="body">x</a>', '<img src="/a.png" name="cookie">',
    '<a href="https://evil.example" target="_blank" rel="opener">x</a>', '<a href="/x" ping="https://evil.example">x</a>', '<div xmlns:xlink="x" xlink:href="javascript:alert(1)">x</div>',
    '<span data-preserve-html-node="false" is="x" slot="y" part="z" popover>x</span>',
  ]) no(md, ([, k, v]) => /^(?:srcdoc|formaction|srcset|name|ping|xmlns:xlink|xlink:href|is|slot|part|popover|tabindex|style)$/.test(k) || (k.startsWith('data-') && k !== 'data-preserve-html-node') || (k === 'data-preserve-html-node' && v !== 'true') || (k === 'rel' && v !== 'noopener noreferrer'), 'no loading, submitting or hooking attribute');
  query(/<a data-preserve-html-node="true" href="https:\/\/evil\.example" target="_blank" rel="noopener noreferrer">/.test(markdownHtml('<a href="https://evil.example" target="_blank" rel="opener">x</a>')), 'a new tab always opens noopener noreferrer');
  no('<a href="/x" target="_parent">x</a><a href="/x" target="top">y</a>', ([, k]) => k === 'target', 'only _blank or _self as a target');
  // A value must have its attribute's shape: no CSS or words in a width, colspan or dir.
  no('<img src="/a.png" width="100vw;position:fixed" height="9e9"><table><tr><td colspan="x" align="left;position:fixed" dir="x">t</td></tr></table>',
    ([, k]) => /^(?:width|height|colspan|align|dir)$/.test(k), 'no misshapen width, height, colspan, align or dir');
  // What a writer may still use stays as the oracle keeps it (CAP-T10MD9.json s19), and anchors and tables keep working.
  const kept = [
    ['<div class="x" id=y>t</div>', '<div data-preserve-html-node="true" class="x" id="y">t</div>'],
    ['<h2 id="getting-started">Go</h2>', '<h2 data-preserve-html-node="true" id="getting-started">Go</h2>'],
    ['<a href="/x" title="T">t</a>', '<p><a data-preserve-html-node="true" href="/x" title="T">t</a></p>'],
    ['<ol start="3" reversed><li>a</li></ol>', '<ol data-preserve-html-node="true" start="3" reversed=""><li data-preserve-html-node="true">a</li></ol>'],
    ['<img src="/a.png" alt="A" width="200" height="50%">', '<img data-preserve-html-node="true" src="/a.png" alt="A" width="200" height="50%">'],
    ['<span class="note callout" aria-label="Note" role="note" lang="en-GB" dir="rtl">n</span>', '<p><span data-preserve-html-node="true" class="note callout" aria-label="Note" role="note" lang="en-GB" dir="rtl">n</span></p>'],
  ];
  for (const [md, want] of kept) { const got = markdownHtml(md); query(got === want, `raw HTML ${JSON.stringify(md)} keeps its safe attributes: want ${want}, got ${got}`); }
  // Every class and id the app's CSS, pages and scripts write is refused, so raw HTML can't wear the page's cookie banner,
  // lightbox or overlay, or answer the page's getElementById. A new plain-named class or id of ours fails here until
  // markdown.js PAGE_CLASSES or PAGE_ID lists it.
  const read = (dir, ext) => readdirSync(dir).filter((n) => n.endsWith(ext)).map((n) => readFileSync(new URL(n, dir), 'utf8'));
  const classes = new Set(), ids = new Set(), prefixes = new Set(), globals = new Set();
  for (let css of read(src, '.css')) {
    css = css.replace(/\/\*[\s\S]*?\*\//g, '');
    while (/\{[^{}]*\}/.test(css)) css = css.replace(/\{[^{}]*\}/g, ','); // selectors only: declarations and @media bodies go
    for (const [, c] of css.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) classes.add(c);
    for (const [, i] of css.matchAll(/#([A-Za-z][\w-]*)/g)) ids.add(i);
  }
  for (const text of [...read(src, '.js'), ...read(app, '.html')]) {
    for (const [, v] of text.matchAll(/\bclass(?:Name)?\s*=\s*\\?["']([^"'`]*)/g)) for (const c of v.replace(/\$\{[^}]*\}?/g, ' ').split(/\s+/)) if (/^[A-Za-z][\w-]*$/.test(c)) classes.add(c);
    for (const [, c] of text.matchAll(/classList\.(?:add|remove|toggle|contains|replace)\(\s*["']([A-Za-z][\w-]*)["']/g)) classes.add(c);
    for (const [, i] of text.matchAll(/[\s.]id\s*=\s*\\?["']([A-Za-z][\w-]*)\\?["']/g)) ids.add(i);
    for (const [, i] of text.matchAll(/getElementById\(\s*["']([A-Za-z][\w-]*)["']\)/g)) ids.add(i);
    // Ids built in a template ("chart-data-${id}") and every reference to one (#, url(#, aria-controls, for): the
    // writer can read a block's id off the published page and take the first match.
    const ref = /(?:\bid\s*[=:]\s*|["']id["'],\s*|#|aria-(?:controls|describedby|labelledby|activedescendant|owns)\s*=\s*|\b(?:for|htmlFor)\s*=\s*)\\?["'`]?#?([a-z][\w-]*?)\$\{/g;
    for (const [, head] of text.matchAll(ref)) prefixes.add(head);
    // An element's id is also a window property, so the page's own globals (win.feVisits) are ids it must not take.
    for (const [, g] of text.matchAll(/\b(?:win|w|window|globalThis|self)\.([A-Za-z_$][\w$]*)/g)) globals.add(g);
  }
  query(classes.size > 500 && ids.size > 100, `the app's classes and ids are read: ${classes.size} classes, ${ids.size} ids`);
  const wornClass = [...classes].filter((c) => / class="/.test(markdownHtml(`<span class="${c}">t</span>`)));
  query(!wornClass.length, `raw HTML wears none of the page's classes: kept ${wornClass.join(', ')}`);
  const wornId = [...ids].filter((i) => / id="/.test(markdownHtml(`<span id="${i}">t</span>`)));
  query(!wornId.length, `raw HTML takes none of the page's ids: kept ${wornId.join(', ')}`);
  query(prefixes.size > 15, `the app's template ids are read: ${prefixes.size} prefixes`);
  const wornPrefix = [...prefixes].filter((p) => / id="/.test(markdownHtml(`<span id="${p}x1">t</span>`)));
  query(!wornPrefix.length, `raw HTML takes none of the page's built ids: kept ${wornPrefix.map((p) => `${p}…`).join(', ')}`);
  const wornGlobal = [...globals].filter((g) => / id="/.test(markdownHtml(`<span id="${g}">t</span>`)));
  query(!wornGlobal.length, `raw HTML clobbers none of the page's window globals: kept ${wornGlobal.join(', ')}`);
  for (const md of ['<b id="feOffPromo">t</b>', '<span id="feRotateStop">t</span>', '<b id="feVisits">t</b>', '<div id="chart-data-abc123">Fake</div>', '<span id="marquee-path-1">t</span>'])
    no(md, ([, k]) => k === 'id', 'no id the page uses');
  no('<div role="dialog" aria-modal="true">x</div><div role="alertdialog">y</div>', ([, k, v]) => k === 'aria-modal' || (k === 'role' && /dialog/i.test(v)), 'no modal role');
};
