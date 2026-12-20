// Gate A: read each captured Fluid Engine section CSS into our model, render it
// back with app/src/render.js, and require the same CSS after collapsing
// whitespace. Writes parity/gate-a.json. An empty corpus fails (QUALITY.md).
// Usage: node scripts/check-render.mjs [--verbose]
import assert from 'node:assert/strict';
import './lib/check-box-score.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { sectionCss, renderBlock, renderSection, renderPage, renderFooter, renderHeader, headerTheme, exportHtml, setLiveView, socialKind, socialHtml, standinHtml } from '../app/src/render.js';
import { listTarget } from '../app/src/newsletter-send-to.js';
import { altRows, altListHtml } from '../app/src/alt-list.js';
import { outlineMenuItems, outlineMenuHtml } from '../app/src/outline-menu.js';
import { sendTargetOf, mailtoBody, trapHtml, looksLikeBot, formPayload, formSendAttrs, formStorageHtml } from '../app/src/form-send-to.js';
import { pageLang } from '../app/src/page-seo.js';
import { demoModel } from '../app/src/demo.js';
import { siteFiles, zipFiles, crc32 } from '../app/src/export-site.js';
import { sitemapXml, robotsTxt, withCanonical, siteAddress } from '../app/src/export-sitemap.js';
import { parseUrlMappings, redirectsFile, redirectPage, withRedirects } from '../app/src/url-mappings.js';
import { exportFiles } from '../app/src/export-pictures.js';
import { missingModel } from '../app/src/page-missing.js';
import { sitePages } from '../app/src/page-list.js';
import { KEY, keyFor } from '../app/src/model-key.js';
import { parseSectionCss } from './lib/parse.mjs';
import { checkPhoneOrder } from './lib/check-phone-order.mjs';
import { checkPublishedHeadings } from './lib/check-published-headings.mjs';
import { chapterTimes, hashTime } from '../app/src/video-chapters.js';
import { lineChanges, changesLabel, putBack } from '../app/src/code-changes.js';
import { themeRowsCss, ROW_GROUPS } from '../app/src/theme-rows.js';
import { siteStylesCss, siteStylesHead } from '../app/src/site-style-packs.js';
import { isPageModel } from '../app/src/page-file.js';
import { readStylesFile } from '../app/src/styles-file.js';
import { styleText } from '../app/src/custom-css.js';
import { copyAsHtml } from '../app/src/block-copy-as.js';
import { richHtml } from '../app/src/render.js';
import { messageHtml } from '../app/src/form-fields.js';
import { MARK_STYLE, markdownHtml } from '../app/src/markdown.js';
import { tierCss } from '../app/src/button-tiers.js';
import { formCss } from '../app/src/form-rows.js';
import { zoneName } from '../app/src/form-timezone.js';
import { assignCss } from '../app/src/assign-styles.js';
import { ASSIGN_GROUPS } from '../app/src/assign-names.js';
import { textHighlightCss, highlightPairs } from '../app/src/text-highlight.js';
import { visibleSections } from '../app/src/section-hide.js';
import { embedMedia } from '../app/src/export-media.js';
import { shrinkPictures } from '../app/src/export-shrink.js';
import { pageScriptGaps } from '../app/src/page-script-parity.js';
import { withPhoneCopies, phoneCopies, copyName } from '../app/src/export-srcset.js';
import { embedFonts } from '../app/src/export-fonts.js';
import { embedPlayer } from '../app/src/embed-players.js';
import { pageSchemaHtml } from '../app/src/page-schema.js';
import { hoursLine, openingHoursSpec } from '../app/src/map-hours.js';
import { mapPinHtml, MAP_PLACE_SCRIPT } from '../app/src/map-place.js';
import { faqSchema } from '../app/src/faq-schema.js';
import { menuSchema } from '../app/src/menu-event-schema.js';
import { keepSiteCode, withSiteCode } from '../app/src/code-injection.js';
import { pageIconHtml } from '../app/src/page-icon.js';
import { shareTagsHtml } from '../app/src/share-tags.js';
import { pageMarkdown } from '../app/src/export-markdown.js';
import { fillTokens } from '../app/src/text-tokens.js';
import { untilWords, countdownWords } from '../app/src/text-until.js';
import { soundcloudPlayer } from '../app/src/soundcloud-block.js';
import { vcard } from '../app/src/contact-card.js';
import { infoBarHtml, openNow } from '../app/src/info-bar.js';
import { waHref, smsHref } from '../app/src/info-bar-chat.js';
import { marksOf } from '../app/src/menu-filter.js';
import { autoLinks } from '../app/src/text-autolink.js';
import { averageColour } from '../app/src/image-tint.js';
import { exportProblems } from '../app/src/export-check.js';
import { guardEmails, restoreEmail } from '../app/src/email-guard.js';
import { promoPopupHtml } from '../app/src/promo-popup.js';
import { promoCodeOf } from '../app/src/promo-code.js';
import { readingStats, statsLine } from '../app/src/page-stats.js';
import { phoneProblem, PHONE_CHECK_SCRIPT } from '../app/src/phone-check.js';
import { FORM_ERRORS_SCRIPT } from '../app/src/form-errors.js';

const verbose = process.argv.includes('--verbose');
const root = new URL('../fixtures/', import.meta.url);
const collapse = (s) => s.replace(/\s+/g, ' ').trim();

function firstDiff(a, b) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return { want: a.slice(Math.max(0, i - 60), i + 80), got: b.slice(Math.max(0, i - 60), i + 80) };
}

function sectionFailure(fx, css, render) {
  if (createHash('sha256').update(css).digest('hex') !== fx.sha256) {
    return { file: fx.file, reason: 'sha256 does not match fixtures/index.json' };
  }
  const model = parseSectionCss(css);
  if (!model) return { file: fx.file, reason: 'parse failed' };
  const want = collapse(css);
  const got = collapse(render(model));
  if (want === got) return null;
  return { file: fx.file, reason: 'css differs', ...firstDiff(want, got) };
}

const index = JSON.parse(readFileSync(new URL('index.json', root), 'utf8'));
// Gate A allows only whitespace differences. Corrupt the index and the render independently.
if (index.length) {
  const fx = index[0], css = readFileSync(new URL(fx.file, root), 'utf8');
  const corrupt = sectionFailure({ ...fx, sha256: '' }, css, sectionCss);
  assert.equal(corrupt?.reason, 'sha256 does not match fixtures/index.json');
  const changed = sectionFailure(fx, css, model => sectionCss(model).replace(/[a-z]/, c => c.toUpperCase()));
  assert.equal(changed?.reason, 'css differs');
}
const failures = [];
const perSite = new Map();
let pass = 0;
for (const fx of index) {
  const css = readFileSync(new URL(fx.file, root), 'utf8');
  const host = new URL(fx.url).host;
  const site = perSite.get(host) || { pass: 0, total: 0 };
  perSite.set(host, site);
  site.total++;
  const failure = sectionFailure(fx, css, sectionCss);
  if (failure) failures.push(failure);
  else {
    pass++;
    site.pass++;
  }
}

const total = index.length;
const lines = [`Gate A, CSS round trip: ${pass} of ${total} sections match`];
if (verbose) for (const [host, s] of perSite) lines.push(`  ${host} ${s.pass} of ${s.total}`);
else lines.push(`  from ${perSite.size} sites; --verbose lists them`);
for (const x of failures.slice(0, verbose ? failures.length : 5)) {
  lines.push(`- ${x.file}: ${x.reason}`);
  if (x.want) lines.push(`  want: ...${x.want}...`, `  got:  ...${x.got}...`);
}
// QUALITY.md: recapture a fixture older than 30 days. Printed, never failed: recapture needs the oracle.
const staleFixtures = index.filter((f) => f.capturedAt && Date.now() - Date.parse(`${f.capturedAt}T00:00:00Z`) > 30 * 864e5).length;
if (staleFixtures) lines.push(`${staleFixtures} of ${total} fixtures captured more than 30 days ago; recapture on the oracle`);
console.log(lines.join('\n'));

const report = { gate: 'A', pass, total, sites: perSite.size, oldestCapture: index.map((f) => f.capturedAt).sort()[0] || null, failures: failures.map(({ file, reason }) => ({ file, reason })) };
const out = new URL('../parity/gate-a.json', import.meta.url);
const prev = (() => { try { return readFileSync(out, 'utf8'); } catch { return ''; } })();
const next = JSON.stringify(report, null, 2) + '\n';
if (prev !== next) writeFileSync(out, next);

// T2 (parity/findings/BLOCKTYPES.json): only a shape, and an image that is not empty, carry the wrapper.
const base = demoModel().sections[0], layout = base.blocks[0].layout;
const wrapped = (block) => /class="[^"]*sqs-block-alignment-wrapper/.test(renderSection({ ...base, blocks: [{ id: 'b', layout, ...block }] }, { sections: [] }));
const WITH = [{ type: 'shape' }, { type: 'image', alt: '' }, { type: 'image', alt: '', src: 'x.png' }];
const WITHOUT = [{ type: 'image', alt: '', empty: true }, { type: 'button', label: 'x' }, { type: 'text', html: '<p>x</p>' }, { type: 'video' }, { type: 'line' }, { type: 'code', html: 'x' }, { type: 'embed' }, { type: 'scrolling', text: 'x', size: 5 }, { type: 'accordion', items: [] }];
const wrapperOk = WITH.every(wrapped) && !WITHOUT.some(wrapped);
console.log(`Alignment wrapper on the right types: ${wrapperOk ? 'yes' : 'NO'}`);
if (!wrapperOk) process.exitCode = 1;

// Product Block Alignment centres and right-aligns its details (CAP-ROWSPRODUCT.json): left draws none, the others theirs.
const productAlign = (pdAlign) => renderSection({ ...base, blocks: [{ id: 'p', layout, type: 'shape', label: 'Product', sp: pdAlign ? { pdAlign } : {} }] }, { sections: [] }).match(/<div class="productDetails"([^>]*)>/)?.[1];
const alignOk = productAlign() === '' && productAlign('left') === '' && productAlign('center') === ' style="text-align:center"' && productAlign('right') === ' style="text-align:right"';
console.log(`Product Block Alignment centres and right-aligns its details: ${alignOk ? 'yes' : 'NO'}`);
if (!alignOk) process.exitCode = 1;

// Published pictures below the first section load lazily; the first section's load at once. The demo has no
// pictures, so this gives the first and third sections an image block and the third a background picture.
const lazyModel = demoModel(), pic = (id) => ({ id, layout, type: 'image', alt: '', src: `${id}.png` });
lazyModel.sections[0].blocks.push(pic('lazy-top'));
lazyModel.sections[2].blocks.push(pic('lazy-low'));
lazyModel.sections[2].bgImage = 'bg.png';
const lazyParts = renderPage(lazyModel).split('<section ').slice(1);
const laterImgs = lazyParts.slice(1).join('').match(/<img [^>]*>/g) || [];
const lazyOk = lazyParts.length === lazyModel.sections.length && /<img [^>]*src="lazy-top\.png"/.test(lazyParts[0]) && !lazyParts[0].includes('loading="lazy"')
  && laterImgs.length >= 2 && laterImgs.every((i) => i.includes('loading="lazy"') && i.includes('decoding="async"'));
console.log(`Pictures below the first section load lazily: ${lazyOk ? 'yes' : 'NO'}`);
if (!lazyOk) process.exitCode = 1;

// The site footer is below the page's sections, so its pictures load lazily too; the editor canvas (liveView) loads them.
const footPic = { ...base, blocks: [{ id: 'foot-pic', layout, type: 'image', alt: '', src: 'https://e/f.jpg' }] };
const footModel = { sections: [{ ...base, blocks: [{ id: 'top-pic', layout, type: 'image', alt: '', src: 'https://e/t.jpg' }] }], footer: [footPic] };
const footHtml = exportHtml(footModel, '');
const footImg = footHtml.match(/<img [^>]*src="https:\/\/e\/f\.jpg"[^>]*>/)?.[0] ?? '', topImg = footHtml.match(/<img [^>]*src="https:\/\/e\/t\.jpg"[^>]*>/)?.[0] ?? '';
setLiveView('desktop');
const footLive = renderFooter(footModel).match(/<img [^>]*src="https:\/\/e\/f\.jpg"[^>]*>/)?.[0] ?? '';
setLiveView(null);
const footOk = footImg.includes('loading="lazy"') && topImg && !topImg.includes('loading=') && footLive && !footLive.includes('loading=');
console.log(`The site footer's pictures load as the visitor scrolls near: ${footOk ? 'yes' : `NO ${footImg} | ${topImg} | ${footLive}`}`);
if (!footOk) process.exitCode = 1;

// A section picture's focal point crops it at every size, and its overlay lays a tint over it (section-bg-look.js);
// without them the picture draws with no style and no overlay.
const bgLook = (extra) => renderSection({ ...base, bgImage: 'bg.png', ...extra }, { sections: [] });
const lookHtml = bgLook({ bgFocal: [0.2, 0.8], bgOverlay: { color: '#000000', opacity: 0.4 } }), plainHtml = bgLook({});
const lookImg = lookHtml.match(/<img class="section-background-image"[^>]*>/)?.[0] || '';
const lookOverlay = lookHtml.slice(lookHtml.indexOf(lookImg) + lookImg.length).match(/^<div class="section-background-overlay" style="([^"]*)"><\/div>/)?.[1] || '';
const plainImg = plainHtml.match(/<img class="section-background-image"[^>]*>/)?.[0] || '';
const bgLookOk = /style="[^"]*object-position: 20% 80%/.test(lookImg) && /opacity: 0\.4\b/.test(lookOverlay) && /background: #000000/.test(lookOverlay)
  && plainImg !== '' && !plainImg.includes('style=') && !plainHtml.includes('section-background-overlay');
console.log(`Section picture keeps its focal point and overlay: ${bgLookOk ? 'yes' : 'NO'}`);
if (!bgLookOk) process.exitCode = 1;

// A phone focal point rides beside the desktop one as --bg-pos-m, read by site.css under 768 pixels; without one none is written.
const phoneImg = bgLook({ bgFocal: [0.2, 0.8], bgFocalMobile: [0.7, 0.3] }).match(/<img class="section-background-image"[^>]*>/)?.[0] || '';
const deskOnlyImg = bgLook({ bgFocal: [0.2, 0.8] }).match(/<img class="section-background-image"[^>]*>/)?.[0] || '';
const phoneCss = readFileSync(new URL('../app/src/site.css', import.meta.url), 'utf8');
const bgPhoneOk = /style="[^"]*object-position: 20% 80%;[^"]*--bg-pos-m: 70% 30%;/.test(phoneImg) && !deskOnlyImg.includes('--bg-pos-m')
  && /@media \(max-width: 767px\) \{[^}]*\.section-background-image[^{]*\{[^}]*object-position: var\(--bg-pos-m\)/.test(phoneCss);
console.log(`Section picture crops around its phone focal point under 768 pixels: ${bgPhoneOk ? 'yes' : 'NO'}`);
if (!bgPhoneOk) process.exitCode = 1;

// Each imported page saves on its own: no name is the demo's key, a page name a key of its own, an odd name none.
const keysOk = keyFor() === KEY && keyFor('home') !== KEY && keyFor('home') !== keyFor('about') && keyFor('../x') === null;
console.log(`Each page saved under its own key: ${keysOk ? 'yes' : 'NO'}`);
if (!keysOk) process.exitCode = 1;

// Social Links knows more networks, email and phone: each its own icon and name; an unknown site is named
// by its host; email and phone open in place.
const sk = (u) => socialKind(u) || {};
const li = sk('https://www.linkedin.com/in/ada'), socList = socialHtml({ id: 'sn' }, { socialLinks: [{ url: 'https://www.linkedin.com/in/ada' }, { url: 'mailto:a@b.co' }] });
const socA = socList.match(/<a class="sqs-svg-icon--wrapper[^>]*>/g) || [];
const netsOk = li.net === 'linkedin' && li.aria === 'LinkedIn' && li.name === '/in/ada' && sk('https://x.com/ada').aria === 'X'
  && sk('https://mastodon.social/@ada').net === 'mastodon' && sk('mailto:a@b.co').aria === 'Email a@b.co'
  && sk('https://example.com/p').net === 'url' && sk('https://example.com/p').aria === 'example.com'
  && socA.length === 2 && /aria-label="LinkedIn"/.test(socA[0]) && /target="_blank"/.test(socA[0])
  && /href="mailto:a@b\.co"/.test(socA[1]) && !/target=/.test(socA[1]);
console.log(`Social Links names LinkedIn, X, Mastodon, email and other sites: ${netsOk ? 'yes' : `NO ${JSON.stringify([li, socA])}`}`);
if (!netsOk) process.exitCode = 1;

// Published Text and Markdown headings share their fragment IDs with section anchors.
const headingModel = { sections: [{ ...base, anchor: 'our-services', blocks: [
  { id: 'heading-one', layout, type: 'text', html: '<h2>Our Services</h2>' },
  { id: 'heading-two', layout, type: 'text', html: '<h5>Our Services</h5>' },
  { id: 'heading-three', layout, type: 'markdown', text: '## Hours & Prices' },
] }] };
const headingProblems = checkPublishedHeadings(exportHtml(headingModel, ''));
console.log(`Published heading IDs and fragments: ${headingProblems.length ? `NO ${headingProblems.join('; ')}` : 'yes'}`);
if (headingProblems.length) process.exitCode = 1;

// A published link that opens a new window carries rel="noopener noreferrer": social links, a New Tab button,
// a new-window text link (stored target first, no rel, as the link editor writes it) and a New Tab image.
const relModel = { sections: [{ ...base, blocks: [
  { id: 'rs', layout, type: 'social' },
  { id: 'rb', layout, type: 'button', label: 'Go', href: 'https://example.com/b', newTab: true },
  { id: 'rt', layout, type: 'text', html: '<p><a target="_blank" href="/about">one</a></p>' },
  { id: 'ri', layout, type: 'image', alt: 'x', src: 'x.png', href: 'https://example.com/i', newTab: true },
] }] };
const relLinks = renderPage(relModel).match(/<a\b[^>]*>/g) || [];
const blankLinks = relLinks.filter((a) => /target="_blank"/.test(a));
const relOk = blankLinks.length >= 6 && blankLinks.every((a) => a.includes('rel="noopener noreferrer"'));
console.log(`New-window links carry rel="noopener noreferrer": ${relOk ? 'yes' : `NO ${JSON.stringify(blankLinks.filter((a) => !a.includes('rel="noopener noreferrer"')))}`}`);
if (!relOk) process.exitCode = 1;

// A published link that opens a new tab says so to screen readers (WCAG G201): a hidden span reads
// '(opens in a new tab)', or its aria-label ends that way; a text link also shows the arrow. A link without
// target has neither, and the editor canvas (liveView on) is left as it is.
const NEW_TAB = '(opens in a new tab)';
const tabModel = { header: { title: 'x' }, sections: [{ ...base, blocks: [...relModel.sections[0].blocks,
  { id: 'rp', layout, type: 'text', html: '<p><a href="/plain">two</a></p>' },
  { id: 'rm', layout, type: 'scrolling', items: ['Hello'], href: 'https://example.com/m', newTab: true },
] }] };
const tabLinks = (html) => html.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) || [];
const says = (a) => /<span class="fe-sr">\s*\(opens in a new tab\)<\/span><\/a>$/.test(a) || /aria-label="[^"]*\(opens in a new tab\)"/.test(a);
const pubLinks = tabLinks(renderPage(tabModel)), pubBlank = pubLinks.filter((a) => /target="_blank"/.test(a));
const insta = pubLinks.find((a) => a.includes('instagram'));
const plain = pubLinks.find((a) => a.includes('href="/plain"'));
setLiveView('desktop');
const canvasHtml = renderPage(tabModel);
setLiveView(null);
const tabOk = pubBlank.length >= 6 && pubBlank.every(says)
  && /aria-label="[^"]*\(opens in a new tab\)"/.test(insta || '')
  && pubLinks.some((a) => a.includes('href="/about"') && a.includes('fe-new-tab-arrow'))
  && !!plain && !plain.includes(NEW_TAB) && !plain.includes('fe-new-tab-arrow')
  && exportHtml(tabModel, '').includes(NEW_TAB)
  && !canvasHtml.includes(NEW_TAB) && !canvasHtml.includes('fe-new-tab-arrow');
console.log(`New-tab links say so to screen readers: ${tabOk ? 'yes' : `NO ${JSON.stringify(pubBlank.filter((a) => !says(a)))}`}`);
if (!tabOk) process.exitCode = 1;

// The header's nav link to the page on screen carries aria-current="page"; with no page named, none does.
const navAt = (cur) => (renderHeader(demoModel().header, '', cur).match(/<a class="header-nav-item"[^>]*>/g) || []);
const curLinks = navAt('about').filter((a) => a.includes('aria-current="page"'));
const navOk = curLinks.length === 1 && curLinks[0].includes('href="/about"') && navAt().length > 0 && navAt().every((a) => !a.includes('aria-current'));
console.log(`Header nav marks the current page: ${navOk ? 'yes' : `NO ${JSON.stringify(curLinks)}`}`);
if (!navOk) process.exitCode = 1;

// Export's page carries a description for search and link previews: the first paragraph cut at a word under 160
// characters, & escaped; the model's own description wins; an empty page gets none.
const metaOf = (html) => (/<meta name="description" content="([^"]*)">/.exec(html) || [])[1];
const demoCut = 'Each section on this page is a CSS grid with 24 columns on desktop and 8 on phones. Each block stores where it starts and where it ends. Drag a block, pull a';
const ampModel = { header: { title: 'x' }, title: 'A & B', sections: [{ ...base, blocks: [{ id: 't', layout, type: 'text', html: '<h1>Head</h1><p>Tom &amp; <em>Jerry</em></p>' }] }] };
const metaOk = metaOf(exportHtml(demoModel(), '')) === demoCut
  && metaOf(exportHtml(ampModel, '')) === 'Tom &amp; Jerry'
  && exportHtml(ampModel, '').includes('<meta property="og:title" content="A &amp; B — x">') // the SEO Title: Title — site name
  && exportHtml({ ...ampModel, seoTitle: 'Our Story' }, '').includes('<title>Our Story</title>')
  && metaOf(exportHtml({ ...ampModel, description: 'Our own' }, '')) === 'Our own'
  && !/name="description"|og:description/.test(exportHtml({ header: { title: 'x' }, title: 'x', sections: [] }, ''));
console.log(`Exported page carries a meta description: ${metaOk ? 'yes' : `NO ${JSON.stringify(metaOf(exportHtml(demoModel(), '')))}`}`);
if (!metaOk) process.exitCode = 1;

// Page Settings' Hide from Search Engines puts robots noindex in the file, and its Language sets <html lang>, with
// dir="rtl" for Arabic and Hebrew; the plain demo stays lang="en" with no robots tag; an unknown code is English.
const seoPage = exportHtml({ ...demoModel(), hideFromSearch: true, lang: 'ar' }, ''), plainPage = exportHtml(demoModel(), '');
const seoOk = seoPage.startsWith('<!doctype html>\n<html lang="ar" dir="rtl">') && seoPage.includes('name="robots" content="noindex"')
  && plainPage.includes('<html lang="en">') && !plainPage.includes('name="robots"') && pageLang({ lang: 'xx' }) === 'en';
console.log(`Export carries Hide from Search Engines and the page's Language: ${seoOk ? 'yes' : `NO ${seoPage.slice(0, 60)}`}`);
if (!seoOk) process.exitCode = 1;

// Scripts off (noscript.js, ours): the export's <head> holds one <noscript><style> that opens the accordion items; a video
// with its own Play button is written with the browser's controls too, and the export's first script takes them off.
const nsPage = exportHtml({ header: { title: 'x' }, title: 'x', sections: [{ ...base, blocks: [{ id: 'nsv', layout, type: 'video', video: { src: 'https://example.com/v.mp4' } }] }] }, '');
const nsHead = nsPage.slice(0, nsPage.indexOf('</head>'));
const nsOk = nsPage.split('<noscript><style>').length === 2 && nsHead.includes('<noscript><style>') && nsHead.includes('.accordion-item__dropdown { display: block !important')
  && /<video controls data-noscript-controls src="https:\/\/example\.com\/v\.mp4"/.test(nsPage) && nsPage.includes("<script>for (const v of document.querySelectorAll('video[data-noscript-controls]'))");
console.log(`Export reads with scripts off (one <noscript><style>, video controls): ${nsOk ? 'yes' : 'NO'}`);
if (!nsOk) process.exitCode = 1;

// Export puts an uploaded (blob:) video in the file as a data: address of its own type; one that cannot be read is left
// out with no src and listed; an https video and the model itself stay as they were.
const mediaModel = () => ({ sections: [{ ...base, blocks: [{ id: 'up', layout, type: 'video', video: { src: 'blob:x', name: 'clip.mp4' } }, { id: 'web', layout, type: 'video', video: { src: 'https://example.com/v.mp4' } }] }] });
const mediaIn = mediaModel(), mediaWas = JSON.stringify(mediaIn);
const mediaGood = await embedMedia(mediaIn, async () => new Blob(['abc'], { type: 'video/mp4' }));
const mediaBad = await embedMedia(mediaIn, () => Promise.reject(new Error('gone')));
const vidOf = (m, id) => m.sections[0].blocks.find((b) => b.id === id).video;
const mediaOk = vidOf(mediaGood.model, 'up').src === 'data:video/mp4;base64,YWJj' && mediaGood.left.length === 0
  && !('src' in vidOf(mediaBad.model, 'up')) && mediaBad.left.length === 1
  && vidOf(mediaGood.model, 'web').src === 'https://example.com/v.mp4' && vidOf(mediaBad.model, 'web').src === 'https://example.com/v.mp4'
  && JSON.stringify(mediaIn) === mediaWas;
console.log(`Export puts an uploaded video in the file: ${mediaOk ? 'yes' : `NO ${JSON.stringify([mediaGood, mediaBad])}`}`);
if (!mediaOk) process.exitCode = 1;

// Export shrinks a large data: picture: a 3000x2000 one of 2 MB goes in as the redraw's 300 KB; a 500x400 one of 40 KB,
// an https one, and one whose redraw comes back larger stay as they were; the model itself is untouched.
const picOf = (bytes) => `data:image/jpeg;base64,${'A'.repeat(Math.ceil(bytes / 3) * 4 - (3 - (bytes % 3 || 3)))}${'='.repeat(3 - (bytes % 3 || 3))}`;
const bigPic = picOf(2000000), smallPic = picOf(40000), redrawn = picOf(300000), widths = new Map([[bigPic, 3000], [smallPic, 500]]);
const shrinkModel = (src) => ({ sections: [{ ...base, blocks: [{ id: 'p', layout, type: 'image', src }] }] });
const fakeRedraw = (out) => async (src) => ({ width: widths.get(src), shrink: async () => out });
const picIn = shrinkModel(bigPic), picWas = JSON.stringify(picIn), srcOf = (r) => r.model.sections[0].blocks[0].src;
const picBig = await shrinkPictures(picIn, fakeRedraw(redrawn)), picSmall = await shrinkPictures(shrinkModel(smallPic), fakeRedraw(picOf(100)));
const picWeb = await shrinkPictures(shrinkModel('https://example.com/a.jpg'), fakeRedraw(redrawn)), picWorse = await shrinkPictures(shrinkModel(bigPic), fakeRedraw(picOf(2100000)));
const shrinkOk = srcOf(picBig) === redrawn && picBig.count === 1 && picBig.before === 2000000 && picBig.after === 300000
  && srcOf(picSmall) === smallPic && picSmall.count === 0 && srcOf(picWeb) === 'https://example.com/a.jpg' && picWeb.count === 0
  && srcOf(picWorse) === bigPic && picWorse.count === 0 && JSON.stringify(picIn) === picWas;
console.log(`Export shrinks a large data: picture and leaves the rest: ${shrinkOk ? 'yes' : `NO ${JSON.stringify([picBig, picSmall, picWeb, picWorse].map((r) => [srcOf(r).length, r.count, r.before, r.after]))}`}`);
if (!shrinkOk) process.exitCode = 1;

// Export gives a large picture a phone copy: its <img> names the 1200 px copy and itself in srcset, sizes 100vw; an <img>
// with no copy stays as written; a picture 900 px wide gets none; the copy's file is cat-1200.jpg beside cat.jpg.
const phoneHtml = withPhoneCopies('<img src="data:image/jpeg;base64,AAA" alt="">', { 'data:image/jpeg;base64,AAA': { src: 'data:image/jpeg;base64,BB', width: 2400 } });
const phonePlain = '<img src="data:image/jpeg;base64,CCC" alt="">';
const phoneNone = await phoneCopies(shrinkModel(bigPic), async () => ({ width: 900, shrink: async () => smallPic }));
const phoneSome = await phoneCopies(shrinkModel(bigPic), async () => ({ width: 2400, shrink: async () => smallPic }));
const phoneOk = phoneHtml.includes('srcset="data:image/jpeg;base64,BB 1200w, data:image/jpeg;base64,AAA 2400w"') && phoneHtml.includes('sizes="100vw"')
  && withPhoneCopies(phonePlain, { 'data:image/jpeg;base64,AAA': { src: 'data:image/jpeg;base64,BB', width: 2400 } }) === phonePlain
  && Object.keys(phoneNone).length === 0 && phoneSome[bigPic]?.src === smallPic && phoneSome[bigPic]?.width === 2400 && copyName('cat.jpg') === 'cat-1200.jpg';
console.log(`Export gives a large picture a 1200 px phone copy in its srcset: ${phoneOk ? 'yes' : `NO ${JSON.stringify([phoneHtml, Object.keys(phoneNone).length, Object.keys(phoneSome).length])}`}`);
if (!phoneOk) process.exitCode = 1;

checkPhoneOrder();
console.log('Phone order matches all 24 placements in the two corpus rebuilds');

// Export puts the page's fonts in the file: a font-service link becomes its Latin @font-face rules with each font file as
// a data: address; with the service unreachable the link stays and its family is named.
const fontPage = '<head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;1,400&display=swap"><style>p{}</style></head>';
const fontSheet = '/* latin-ext */\n@font-face { font-family: "Poppins"; src: url(https://x/z.woff2) format("woff2"); }\n'
  + '/* latin */\n@font-face { font-family: "Poppins"; font-weight: 400; src: url(https://x/a.woff2) format("woff2"); }\n'
  + '/* latin */\n@font-face { font-family: "Poppins"; font-weight: 500; src: url(https://x/b.woff2) format("woff2"); }\n';
const fakeGet = async (url) => (url.startsWith('https://fonts.googleapis.com/')
  ? { ok: true, text: async () => fontSheet }
  : { ok: true, arrayBuffer: async () => new Uint8Array([0, 1, 2, 3]).buffer });
const fontsGood = await embedFonts(fontPage, fakeGet);
const fontsBad = await embedFonts(fontPage, () => Promise.reject(new Error('offline')));
const faces = fontsGood.html.match(/@font-face\s*\{[^}]*\}/g) || [];
const fontsOk = !/<link[^>]*googleapis/.test(fontsGood.html) && faces.length === 2
  && faces.every((f) => /src: url\(data:font\/woff2;base64,AAECAw==\)/.test(f)) && !fontsGood.html.includes('https://x/')
  && JSON.stringify(fontsGood.left) === '[]' && JSON.stringify(fontsGood.fonts) === '["Poppins"]'
  && fontsBad.html === fontPage && JSON.stringify(fontsBad.left) === '["Poppins"]' && fontsBad.fonts.length === 0;
console.log(`Export puts the page's fonts in the file: ${fontsOk ? 'yes' : `NO ${JSON.stringify([fontsGood, fontsBad])}`}`);
if (!fontsOk) process.exitCode = 1;

// Export's page carries a tab icon from the site title: one data: SVG icon holding Y for Your Site Title. The first Image
// block's address picture becomes og:image with a large-picture card; a page whose only picture is data: gets neither
// (only the small summary card, share-tags.js).
const iconHtml = exportHtml(demoModel(), ''), icons = iconHtml.match(/<link rel="icon" href="([^"]*)">/g) || [];
const iconSvg = decodeURIComponent((/<link rel="icon" href="data:image\/svg\+xml,([^"]*)">/.exec(iconHtml) || [])[1] || '');
const picModel = (src) => ({ header: { title: 'x' }, title: 'x', sections: [{ ...base, blocks: [{ id: 't', layout, type: 'text', html: '<p>Hi</p>' }, { id: 'i', layout, type: 'image', alt: 'a', src }] }] });
const urlPage = exportHtml(picModel('https://example.com/a.jpg'), ''), dataPage = exportHtml(picModel('data:image/png;base64,iVBORw0KGgo='), '');
const iconOk = icons.length === 1 && /^<svg\b[\s\S]*>Y<\/text>[\s\S]*<\/svg>$/.test(iconSvg)
  && urlPage.includes('<meta property="og:image" content="https://example.com/a.jpg">') && urlPage.includes('<meta name="twitter:card" content="summary_large_image">')
  && !/og:image|summary_large_image/.test(dataPage) && /<link rel="icon" href="data:image\/svg\+xml,/.test(dataPage);
console.log(`Exported page carries a tab icon and a link-preview picture: ${iconOk ? 'yes' : `NO ${JSON.stringify(iconSvg)}`}`);
if (!iconOk) process.exitCode = 1;

// The exported page opens with a Skip to content link before the header; it lands on main#page, which takes focus.
const skipHtml = exportHtml(demoModel(), '');
const skipAt = skipHtml.search(/<a class="skip-link" href="#page">Skip to content<\/a>/);
const skipOk = skipAt > skipHtml.indexOf('<body>') && skipAt < skipHtml.search(/<header\b/) && /<main id="page" tabindex="-1">/.test(skipHtml);
console.log(`Exported page has a Skip to content link: ${skipOk ? 'yes' : 'NO'}`);
if (!skipOk) process.exitCode = 1;

// Site Styles Animations: Slide at Fast puts a 40px slide over 0.5s in the head, data-site-anim on the body and the
// observer script in the page; None or no pick puts in none of them; a block with its own animation rows is skipped.
const animPage = (anim, rows) => exportHtml({ header: { title: 'x' }, title: 'x', siteStyles: anim ? { anim } : undefined, sections: [{ ...base, blocks: [{ id: 't', layout, type: 'text', html: '<p>Hi</p>' }, { id: 'm', layout, type: 'text', html: '<p>Moves</p>', ...(rows ? { animations: [{ trigger: 'appear' }] } : {}) }] }] }, '');
const slidePage = animPage({ style: 'Slide', speed: 'Fast' }, true), slideHead = slidePage.slice(0, slidePage.indexOf('</head>'));
const animMarks = (html) => [/<body data-site-anim="/.test(html), html.includes('__siteAnimOff'), /translateY\(40px\)/.test(html)];
const siteAnimOk = /\{ transform: translateY\(40px\); \}/.test(slideHead) && /transition: [^;]*0\.5s/.test(slideHead)
  && slidePage.includes('<body data-site-anim="slide">') && slidePage.includes('__siteAnimOff')
  && /data-block-id="m" data-site-anim-skip/.test(slidePage) && !/data-block-id="t" data-site-anim-skip/.test(slidePage)
  && [animPage({ style: 'None', speed: 'Fast' }, true), animPage(null, true)].every((h) => animMarks(h).every((x) => !x) && !h.includes('data-site-anim-skip'));
console.log(`Site Styles Animations reach the exported page: ${siteAnimOk ? 'yes' : `NO ${JSON.stringify(animMarks(slidePage))}`}`);
if (!siteAnimOk) process.exitCode = 1;

// Light Overlay marks its Image block for the lightbox, and Light 1's Lightbox Background, Image Block Overlay Color and
// Menu Overlay Background rows reach its sections' lightbox and image overlay and its collapsed open header.
const lbHtml = renderPage({ sections: [{ ...base, blocks: [{ id: 'lb', layout, type: 'image', alt: '', src: 'lb.png', lightbox: true, lightboxTheme: 'light' }] }] });
const rowAt = (group, name) => { let i = 0; for (const [g, rows] of ROW_GROUPS) { if (g === group) return i + rows.indexOf(name); i += rows.length; } return -1; };
const red = { rgb: [255, 0, 0], a: 1 }, rowCssOf = (group, name) => themeRowsCss({ themeRows: { 'Light 1': { [rowAt(group, name)]: red } } });
const lbCss = rowCssOf('Galleries', 'Lightbox Background'), ovCss = rowCssOf('Image Block', 'Overlay Color'), menuCss = rowCssOf('Menu Overlay', 'Background');
const overlayRowsOk = /<div class="sqs-block image-block[^"]*image-lightbox" [^>]*id="block-lb" data-lightbox-theme="light">/.test(lbHtml)
  && /\.page-section\[data-section-theme="light"\][^{]*\{[^}]*--lightbox-bg: rgba\(255, 0, 0, 1\)/.test(lbCss)
  && /\.page-section\[data-section-theme="light"\][^{]*\{[^}]*--image-overlay: rgba\(255, 0, 0, 1\)/.test(ovCss)
  && /\.site-header\[data-section-theme="light"\]\.is-collapsed\.is-menu-open \{ background: rgba\(255, 0, 0, 1\); \}/.test(menuCss);
console.log(`Light Overlay and the Lightbox, Image Overlay and Menu Overlay rows reach the page: ${overlayRowsOk ? 'yes' : `NO ${JSON.stringify([lbCss, ovCss, menuCss])}`}`);
if (!overlayRowsOk) process.exitCode = 1;

// Light 1's Newsletter Block rows (found inside that group, not a later group's row of the same name) colour its Newsletters' parts;
// the "on Background" twin holds for a Newsletter whose Background is on; an unchanged theme writes no Newsletter rule.
const nlRow = (name, v) => themeRowsCss({ themeRows: { 'Light 1': { [rowAt('Newsletter Block', name)]: v } } });
const nlTitle = nlRow('Title Color', { rgb: [10, 20, 30], a: 1 }), nlButton = nlRow('Button Background Color', red), nlOnBg = nlRow('Button Background Color on Background', red);
const otherTitles = ['Summary Block', 'Content Link Block'].map((g) => themeRowsCss({ themeRows: { 'Light 1': { [rowAt(g, 'Title Color')]: red } } }));
const newsletterRowsOk = otherTitles.every((css) => !/\.newsletter-form-header-title/.test(css))
  && /\.page-section\[data-section-theme="light"\] \.newsletter-form-header-title[^{]*\{ color: rgba\(10, 20, 30, 1\); \}/.test(nlTitle)
  && /\.page-section\[data-section-theme="light"\] \.newsletter-form-button[^{]*\{ background: rgba\(255, 0, 0, 1\); \}/.test(nlButton)
  && /\.page-section\[data-section-theme="light"\] \.newsletter-block\.sqs-background-enabled \.newsletter-form-button[^{]*\{ background: rgba\(255, 0, 0, 1\); \}/.test(nlOnBg)
  && !/\.page-section\[data-section-theme="light"\] \.newsletter-form-button/.test(nlOnBg)
  && !/newsletter/.test(themeRowsCss({ themeRows: { 'Light 1': {} } }) + themeRowsCss({}));
console.log(`Edit Color Theme's Newsletter Block rows colour the Newsletter: ${newsletterRowsOk ? 'yes' : `NO ${JSON.stringify([nlTitle, nlButton, nlOnBg, ...otherTitles])}`}`);
if (!newsletterRowsOk) process.exitCode = 1;

// Site Styles' Forms reach the Newsletter: its fields take the form fields' rule (shape, fill), its focus ring, and Sign Up the form button's
// colour rows; with Forms untouched nothing is written, so the Newsletter keeps its own look.
const nlForms = { forms: { shape: 'Rounded Rectangle', fill: true, colors: { 'Light 1': { 'Button Background': 'accent' } } } };
const nlFormCss = formCss(nlForms), nlSiteCss = siteStylesCss(nlForms);
const nlFieldRule = nlFormCss.split('\n').find((l) => l.split(' { ')[0].split(', ').includes('.newsletter-form .field-element') && l.includes('border-radius: 6.4px;')) || '';
const nlFormsOk = nlFieldRule.includes('background: hsla(var(--ff-bg), calc(1 * var(--ff-bg-a, 1)));')
  && nlFormCss.includes('.newsletter-form .field-element:focus { border-color: var(--form-ring);')
  && /\.fe-form, \.newsletter-form \{ --ff-bg/.test(nlFormCss)
  && formCss({}) === ''
  && /\.page-section\[data-section-theme="light"\] \.fe-form \.form-submit[^{]*\.page-section\[data-section-theme="light"\] \.newsletter-form-button \{ background-color: hsla\(var\(--accent-hsl\), 1\); \}/.test(nlSiteCss);
console.log(`Site Styles' Forms reach the Newsletter's fields, focus and Sign Up: ${nlFormsOk ? 'yes' : `NO ${JSON.stringify([nlFieldRule, nlFormCss.slice(0, 600)])}`}`);
if (!nlFormsOk) process.exitCode = 1;

// Light 1's Text group rows reach a Text block with Background on: Background Color is the theme's --text-bg, each
// "on Background" row colours that kind of text inside it and its links; an unchanged theme writes none of these.
const cream = { rgb: [250, 240, 230], a: 1 }, txRow = (group, name) => themeRowsCss({ themeRows: { 'Light 1': { [rowAt(group, name)]: cream } } });
const txBg = txRow('Text', 'Background Color'), txH2 = txRow('Text', 'Heading 2 on Background'), txLink = txRow('Links', 'Text Links on Background');
const textBgRowsOk = /\.page-section\[data-section-theme="light"\][^{]*\{[^}]*--text-bg: rgba\(250, 240, 230, 1\)/.test(txBg)
  && /\.page-section\[data-section-theme="light"\] \.sqs-block-html\.sqs-background-enabled h2 \{ color: rgba\(250, 240, 230, 1\); \}/.test(txH2)
  && /\.page-section\[data-section-theme="light"\] \.sqs-block-html\.sqs-background-enabled a \{ color: rgba\(250, 240, 230, 1\); \}/.test(txLink)
  && !/--text-bg|--text-stroke|sqs-background-enabled|sqsrte-text-highlight/.test(themeRowsCss({ themeRows: { 'Light 1': {} } }) + themeRowsCss({}));
console.log(`Edit Color Theme's Text background rows reach a Text block with Background on: ${textBgRowsOk ? 'yes' : `NO ${JSON.stringify([txBg, txH2, txLink])}`}`);
if (!textBgRowsOk) process.exitCode = 1;

// Text Highlight draws in every theme: each of the ten has a rule for its sections' highlighted words, coloured by its
// Text Highlight row from the table (Light 1's is safeDarkAccent at 1); a changed row recolours it; the site styles carry it.
const hlRule = (css, key) => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].find(([, sel]) => sel.split(',').map((x) => x.trim()).includes(`.page-section[data-section-theme="${key}"] .sqsrte-text-highlight`))?.[2] || '';
const hlKeys = ['white', 'white-bold', 'light', 'light-bold', 'bright-inverse', 'bright', 'dark', 'dark-bold', 'black', 'black-bold'];
const hlDefault = textHighlightCss({}), hlYellow = textHighlightCss({ themeRows: { 'Light 1': { [rowAt('Text', 'Text Highlight')]: { rgb: [255, 255, 0], a: 1 } } } });
const highlightOk = hlKeys.every((k) => /background-image:[^;]*hsla\(var\(--\w+-hsl\), [\d.]+\)/.test(hlRule(hlDefault, k)) && /box-decoration-break: clone/.test(hlRule(hlDefault, k)))
  && hlRule(hlDefault, 'light').includes('hsla(var(--safeDarkAccent-hsl), 1)')
  && hlRule(hlYellow, 'light').includes('rgba(255, 255, 0, 1)') && !hlRule(hlYellow, 'dark').includes('rgba(255, 255, 0')
  && /\.sqs-block-html\.sqs-background-enabled \.sqsrte-text-highlight/.test(hlDefault) && siteStylesCss({}).includes(hlDefault);
console.log(`Text Highlight draws in each theme's Text Highlight colour: ${highlightOk ? 'yes' : `NO ${JSON.stringify([hlRule(hlDefault, 'light'), hlRule(hlYellow, 'light')])}`}`);
if (!highlightOk) process.exitCode = 1;

// Readable over the band (ours, WCAG 1.4.3 and 1.4.12): words whose row is too close to their theme's band colour lost the
// lower half of each letter (About's hero heading, Bright 2: black on black, 1:1). Such a pair gets a tint of the band that
// reaches 4.5:1 (headings too: their size follows the window); a readable pair keeps its band untouched; words no tint can
// bring there get a line under them instead. A changed band that reads well (yellow under black) needs no fix.
const hlPairs = highlightPairs({}), hlFix = (theme, name, onBg = false) => hlPairs.find(([t, n, o]) => t === theme && n === name && o === onBg)?.[3];
const hlRuleOf = (css, sel) => css.split('\n').find((l) => l.startsWith(sel))?.replace(/^[^{]*\{ | \}$/g, '') || '';
const hlTranslucent = highlightPairs({ themeRows: { 'Light 1': { [rowAt('Text', 'Paragraph 2')]: { rgb: [0, 0, 0], a: 0.2 } } } });
const hlReadOk = hlFix('Bright 2', 'Heading 1')?.ratio >= 4.5 && hlFix('Bright 2', 'Paragraph 2')?.ratio >= 4.5
  && hlRuleOf(hlDefault, '.page-section[data-section-theme="bright"] :where(h1) .sqsrte-text-highlight').includes(`rgba(${hlFix('Bright 2', 'Heading 1').tint.join(', ')}, 1) 55%`)
  && !hlFix('Dark 2', 'Heading 1') && !hlDefault.includes('[data-section-theme="dark-bold"] :where(h1)')
  && !highlightPairs({ themeRows: { 'Light 1': { [rowAt('Text', 'Text Highlight')]: { rgb: [255, 255, 0], a: 1 } } } }).some(([t, , o]) => t === 'Light 1' && !o)
  && !!hlTranslucent.find(([t, n, o]) => t === 'Light 1' && n === 'Paragraph 2' && !o)?.[3].under
  && hlPairs.every(([, , , f]) => f.under || f.ratio >= 4.5);
console.log(`Text Highlight words stay readable over their band (a tint where too close, the band kept where readable): ${hlReadOk ? 'yes' : `NO ${JSON.stringify([hlFix('Bright 2', 'Heading 1'), hlFix('Dark 2', 'Heading 1'), hlTranslucent.length])}`}`);
if (!hlReadOk) process.exitCode = 1;

// Dark 1's Line, Menu, Quote, Scrolling and Shape rows (each found inside its group) colour those blocks' parts in its sections.
const dkRed = { rgb: [200, 0, 0], a: 1 }, dkRow = (group, name) => themeRowsCss({ themeRows: { 'Dark 1': { [rowAt(group, name)]: dkRed } } });
const dk = '\\.page-section\\[data-section-theme="dark"\\] ', dkC = 'rgba\\(200, 0, 0, 1\\)';
const dkLine = dkRow('Line Block', 'Line Color'), dkPrice = dkRow('Menu Block', 'Menu Item Price'), dkSource = dkRow('Quote Block', 'Source');
const dkScroll = dkRow('Scrolling', 'Heading Color'), dkShape = dkRow('Shape Block', 'Background Color');
const blockRowsOk = new RegExp(`${dk}\\.sqs-block-horizontalrule hr \\{ background: ${dkC}; \\}`).test(dkLine)
  && new RegExp(`${dk}\\.menu-item-price-bottom \\{ color: ${dkC}; \\}`).test(dkPrice)
  && new RegExp(`${dk}\\.sqs-quote-block-contents \\.source \\{ color: ${dkC}; \\}`).test(dkSource)
  && new RegExp(`${dk}\\.marquee:not\\(\\.is-paragraph\\) \\.marquee-svg-text \\{ fill: ${dkC}; \\}`).test(dkScroll)
  && new RegExp(`--shape-theme-fill: ${dkC}`).test(dkShape)
  && !/horizontalrule|menu-item|quote-block|marquee|--shape-theme|--social/.test(themeRowsCss({ themeRows: { 'Dark 1': {} } }));
console.log(`Edit Color Theme's Line, Menu, Quote, Scrolling and Shape rows colour those blocks: ${blockRowsOk ? 'yes' : `NO ${JSON.stringify([dkLine, dkPrice, dkSource, dkScroll, dkShape])}`}`);
if (!blockRowsOk) process.exitCode = 1;

// A block with Background or Stroke on and no colour of its own takes its type's Background Color and Stroke Color rows
// (each found inside its group) for the section's theme; an unchanged theme sets neither, so it stays white and black.
const accCss = renderSection({ ...base, blocks: [{ id: 'acc', layout, type: 'accordion', items: [], design: { background: true } }] }, { sections: [] });
const surf = { rgb: [1, 2, 3], a: 1 }, surfRow = (group, name) => themeRowsCss({ themeRows: { 'Dark 1': { [rowAt(group, name)]: surf } } });
const accBg = surfRow('Accordion Block', 'Background Color'), stackStroke = surfRow('Stack', 'Stroke Color');
const surfaceRowsOk = accCss.includes('background-color: var(--block-bg, rgb(255, 255, 255))')
  && /\.page-section\[data-section-theme="dark"\] \.sqs-block-accordion \{ --block-bg: rgba\(1, 2, 3, 1\); \}/.test(accBg)
  && /\.page-section\[data-section-theme="dark"\] \.stack-block \{ --block-stroke: rgba\(1, 2, 3, 1\); \}/.test(stackStroke)
  && !/--block-bg|--block-stroke/.test(themeRowsCss({ themeRows: { 'Dark 1': {} } }) + themeRowsCss({}) + surfRow('Text', 'Background Color'));
console.log(`Edit Color Theme's block Background and Stroke rows colour blocks with Background or Stroke on: ${surfaceRowsOk ? 'yes' : `NO ${JSON.stringify([accCss.match(/background-color:[^;]*/)?.[0], accBg, stackStroke])}`}`);
if (!surfaceRowsOk) process.exitCode = 1;

// A form's First Input Highlight rests under reduced motion: wave, double and glow draw a still ring, their animations off.
const siteCss = readFileSync(new URL('../app/src/site.css', import.meta.url), 'utf8');
const reduced = [...siteCss.matchAll(/@media \(prefers-reduced-motion: reduce\) \{/g)].map((m) => {
  let depth = 1, i = m.index + m[0].length;
  for (; i < siteCss.length && depth; i++) depth += siteCss[i] === '{' ? 1 : siteCss[i] === '}' ? -1 : 0;
  return siteCss.slice(m.index, i);
}).join('\n');
const stillRing = /\.form-fx--wave::before[^{]*\.form-fx--double::after\s*\{[^}]*animation:\s*none/.test(reduced) && /\.form-fx--glow::before\s*\{[^}]*animation:\s*none/.test(reduced) && /\.form-fx--wave, [^{]*\.form-fx--double\s*\{[^}]*background:\s*currentColor/.test(reduced);
console.log(`First Input Highlight is a still ring under reduced motion: ${stillRing ? 'yes' : 'NO'}`);
if (!stillRing) process.exitCode = 1;

// A form's Time field names the site's time zone (form-timezone.js): its long generic name from Intl, and a site with no
// zone keeps the trial site's 'in Central European Time'.
const zoneNames = [['Europe/Berlin', 'Central European Time'], ['America/Los_Angeles', 'Pacific Time'], ['Asia/Tokyo', 'Japan Standard Time']].map(([z, want]) => [z, want, zoneName(z, 'en')]);
const tzModel = (siteStyles) => ({ siteStyles, sections: [{ ...base, blocks: [{ id: 'tz', layout, type: 'form', button: 'Send', fields: [{ kind: 'time', label: 'Time' }] }] }] });
const tzTokyo = renderPage(tzModel({ timeZone: 'Asia/Tokyo' })), tzNone = renderPage(tzModel({}));
const tzOk = zoneNames.every(([, want, got]) => got === want) && tzTokyo.includes('in Japan Standard Time') && !tzTokyo.includes('in Central European Time') && tzNone.includes('in Central European Time');
console.log(`A form's Time field names the site's time zone, else Central European Time: ${tzOk ? 'yes' : `NO ${JSON.stringify([zoneNames, tzTokyo.match(/<p class="caption-text">[^<]*/g), tzNone.match(/<p class="caption-text">[^<]*/g)])}`}`);
if (!tzOk) process.exitCode = 1;

// Export Site: one .html per page, named by its title, in a stored zip with each file's CRC-32.
const { PAGE: aboutPage } = await import('../app/src/pages/about.js');
const siteOut = siteFiles([demoModel(), { header: demoModel().header, ...aboutPage }], siteCss);
const zip = zipFiles([{ name: 'a.txt', text: 'hi' }, { name: 'b.txt', text: '' }]), zv = new DataView(zip.buffer);
const zipEnd = zip.length - 22;
const siteZipOk = JSON.stringify(siteOut.map((f) => f.name)) === JSON.stringify(['index.html', 'about.html', 'site.css', 'site.js'])
  && siteOut.filter((f) => f.name.endsWith('.html')).every((f) => f.text.startsWith('<!doctype html>'))
  && [0x50, 0x4b, 0x03, 0x04].every((b, i) => zip[i] === b)
  && zv.getUint32(zipEnd, true) === 0x06054b50 && zv.getUint16(zipEnd + 8, true) === 2 && zv.getUint16(zipEnd + 10, true) === 2
  && zv.getUint32(14, true) === 0xd8932aac && crc32(new TextEncoder().encode('hi')) === 0xd8932aac;
console.log(`Export Site zips every page as .html: ${siteZipOk ? 'yes' : `NO ${JSON.stringify(siteOut.map((f) => f.name))}`}`);
if (!siteZipOk) process.exitCode = 1;

// Each exported page marks its own header link aria-current (page.html does it by slug); the header theme follows the
// first section shown, not a hidden one, as on page.html.
const { PAGE: contactPage } = await import('../app/src/pages/contact.js');
const ownOut = siteFiles([{ header: demoModel().header, ...aboutPage }, { header: demoModel().header, ...contactPage }], siteCss, ['about', 'contact']);
const currentHrefs = ownOut.filter((f) => f.name.endsWith('.html')).map((f) => [...f.text.matchAll(/<a class="header-nav-item" href="([^"]*)" aria-current="page"/g)].map((m) => m[1]).join(' '));
const hiddenFirst = { sections: [{ theme: 'theme-dark', hidden: true, blocks: [] }, { theme: 'theme-light', blocks: [] }] };
const ownLinkOk = JSON.stringify(currentHrefs) === JSON.stringify(['index.html', 'contact.html']) && headerTheme(visibleSections(hiddenFirst)) === 'light';
console.log(`Export Site marks each page's own header link and the header follows the first shown section: ${ownLinkOk ? 'yes' : `NO ${JSON.stringify(currentHrefs)} ${headerTheme(visibleSections(hiddenFirst))}`}`);
if (!ownLinkOk) process.exitCode = 1;

// Preview Export (export-preview.js): with each file named 'blob:x/<name>', the About page's header link to Contact and its
// site.css link become those addresses; an off-site link and a #part stay as they are.
const { linkFiles } = await import('../app/src/export-preview.js');
const navMore = { ...demoModel().header, nav: [...demoModel().header.nav, { label: 'Away', href: 'https://example.com' }, { label: 'Two', href: '#s2' }] };
const linkedOut = linkFiles(siteFiles([{ ...aboutPage, header: navMore }, { header: demoModel().header, ...contactPage }], siteCss, ['about', 'contact']), (n) => `blob:x/${n}`);
const linkedAbout = linkedOut.find((f) => f.name === 'index.html')?.text || '';
const linkedOk = /<a class="header-nav-item" href="blob:x\/contact\.html"/.test(linkedAbout) && !linkedAbout.includes('href="/contact"')
  && linkedAbout.includes('href="blob:x/site.css"') && linkedAbout.includes('href="https://example.com"') && linkedAbout.includes('href="#s2"');
console.log(`Preview Export points each page's links to the other files at their blob addresses: ${linkedOk ? 'yes' : `NO ${JSON.stringify([...linkedAbout.matchAll(/href="([^"]*)"/g)].map((m) => m[1]))}`}`);
if (!linkedOk) process.exitCode = 1;

// Export HTML opens other downloaded pages, with queries and anchors intact.
const linkExportModel = demoModel();
const linkExportNav = [
  ['About', '/about', 'about.html'],
  ['Contact', './contact/?find=hours&view=all#details', 'contact.html?find=hours&amp;view=all#details'],
  ['Home', '/', 'how-fluid-engine-works.html'],
  ['Imported Home', '/home', 'home.html'],
  ['External', 'https://example.com/about', 'https://example.com/about'],
  ['External host', '//example.com/services', '//example.com/services'],
  ['Local anchor', '#top', '#top'],
  ['Local query', '?view=all#top', '?view=all#top'],
  ['File', './downloads/guide.html', './downloads/guide.html'],
];
linkExportModel.header = { ...linkExportModel.header, nav: linkExportNav.map(([label, href]) => ({ label: `Export link ${label}`, href })) };
linkExportModel.sections[0].blocks.push({ id: 'export-team', layout, type: 'button', href: '/services#team', label: 'Export link Team' });
const linkExportHtml = exportHtml(linkExportModel, '');
const linkExportActual = new Map([...linkExportHtml.matchAll(/<a\b[^>]*\shref="([^"]*)"[^>]*>Export link ([^<]+)<\/a>/g)].map(([, href, label]) => [label, href]));
const linkExportWant = [...linkExportNav.map(([label, , href]) => [label, href]), ['Team', 'services.html#team']];
const linkExportMiss = linkExportWant.filter(([label, href]) => linkExportActual.get(label) !== href)
  .map(([label, want]) => ({ label, want, got: linkExportActual.get(label) }));
console.log(`Export HTML links to downloaded page files: ${linkExportMiss.length ? `NO ${JSON.stringify(linkExportMiss)}` : 'yes'}`);
if (linkExportMiss.length) process.exitCode = 1;

// Export HTML with pictures (.zip): an Image's data: picture becomes images/<Alternate Filename> beside the page, which
// points at it; Export HTML of the About page opened as about marks its own header link.
const picFiles = exportFiles({ sections: [{ ...base, blocks: [{ id: 'xp1', layout, type: 'image', src: 'data:image/webp;base64,AAAA', filename: 'team photo' }] }] }, '');
const aboutOwn = exportHtml({ header: demoModel().header, ...aboutPage }, '', 'about');
const picZipOk = JSON.stringify(picFiles.map((f) => f.name)) === JSON.stringify(['page.html', 'images/team-photo.webp'])
  && /<img src="images\/team-photo\.webp"/.test(picFiles[0].text) && !picFiles[0].text.includes('data:image/webp')
  && picFiles[1].text instanceof Uint8Array && picFiles[1].text.length === 3 && picFiles[1].text.every((b) => b === 0)
  && /<a class="header-nav-item" href="about\.html" aria-current="page"/.test(aboutOwn);
console.log(`Export HTML with pictures puts each picture in images/ by its Alternate Filename and marks the page's own link: ${picZipOk ? 'yes' : `NO ${JSON.stringify(picFiles.map((f) => f.name))}`}`);
if (!picZipOk) process.exitCode = 1;

// Page Not Found: an address naming no page draws one section whose Text holds the heading and a link to each site page,
// titled Page Not Found with robots noindex; Export Site adds it as 404.html.
const missing = missingModel('pricing'), missingText = missing.sections?.[0]?.blocks?.[0]?.html || '';
const missingLinks = [...missingText.matchAll(/<a href="[^"]+">([^<]*)<\/a>/g)].map((m) => m[1]);
const missingOut = exportHtml(missingModel('pricing'), '');
const allPages = await Promise.all(sitePages().map(async ({ name }) => (name ? { header: demoModel().header, ...(await import(`../app/src/pages/${name}.js`)).PAGE } : demoModel())));
const missingFiles = siteFiles([...allPages, missingModel('', { files: true })], siteCss).map((f) => f.name).filter((n) => n.endsWith('.html'));
const missingOk = missing.sections.length === 1 && missing.sections[0].blocks[0].type === 'text' && missingText.includes('Page Not Found')
  && sitePages().length === 5 && JSON.stringify(missingLinks) === JSON.stringify(sitePages().map((p) => p.title))
  && missingOut.includes(`<title>Page Not Found — ${demoModel().header.title}</title>`) && missingOut.includes('content="noindex"')
  && !exportHtml(demoModel(), '').includes('noindex')
  && missingFiles.length === 6 && missingFiles.includes('404.html');
console.log(`A page address naming no page shows Page Not Found with the site's pages, and Export Site adds 404.html: ${missingOk ? 'yes' : `NO ${JSON.stringify({ missingLinks, missingFiles })}`}`);
if (!missingOk) process.exitCode = 1;

// Export Site with Folders (export-folders.js): the home page is index.html, every other page <page>/index.html; in
// about/index.html the header link to Contact names ../contact/index.html (a ?find link keeps its query and #part) and
// site.css is ../site.css; in index.html the link is contact/index.html; off-site links and #parts stay as they are.
const { folderFiles } = await import('../app/src/export-folders.js');
const findNav = { ...navMore, nav: [...navMore.nav, { label: 'Find', href: '/contact?find=hours#s2' }] };
const folderOut = folderFiles(siteFiles(allPages.map((m, i) => (i === 1 ? { ...m, header: findNav } : m)), siteCss));
const folderText = (n) => folderOut.find((f) => f.name === n)?.text || '';
const folderAbout = folderText('about/index.html'), folderHome = folderText('index.html');
const folderNames = folderOut.map((f) => f.name).filter((n) => n.endsWith('.html'));
const foldersOk = JSON.stringify(folderNames) === JSON.stringify(['index.html', 'about/index.html', 'contact/index.html', 'home/index.html', 'services/index.html'])
  && /<a class="header-nav-item" href="\.\.\/contact\/index\.html"/.test(folderAbout) && !folderAbout.includes('href="/contact"')
  && folderAbout.includes('href="../site.css"') && folderAbout.includes('src="../site.js"')
  && folderAbout.includes('href="../contact/index.html?find=hours#s2"')
  && folderAbout.includes('href="https://example.com"') && folderAbout.includes('href="#s2"')
  && /<a class="header-nav-item" href="contact\/index\.html"/.test(folderHome) && folderHome.includes('href="site.css"');
console.log(`Export Site with Folders puts each page in its folder with relative links: ${foldersOk ? 'yes' : `NO ${JSON.stringify([folderNames, [...folderAbout.matchAll(/href="([^"]*)"/g)].map((m) => m[1])])}`}`);
if (!foldersOk) process.exitCode = 1;

// Export Site writes the site CSS and the page scripts once, as site.css and site.js, which every page links; each page
// keeps only its own parts, so the pages are under a third of their size. Export HTML of one page still holds it all.
const sharedOut = siteFiles(allPages, siteCss), sharedHtml = sharedOut.filter((f) => f.name.endsWith('.html'));
const sharedJs = sharedOut.find((f) => f.name === 'site.js')?.text || '';
const htmlBefore = allPages.reduce((n, m) => n + exportHtml(m, siteCss).length, 0), htmlAfter = sharedHtml.reduce((n, f) => n + f.text.length, 0);
const sharedOk = sharedOut.some((f) => f.name === 'site.css' && f.text === siteCss) && sharedJs.length > 1000 && sharedHtml.length === 5
  && sharedHtml.every((f) => !f.text.includes(siteCss) && !f.text.includes(sharedJs) && f.text.includes('<link rel="stylesheet" href="site.css">') && f.text.includes('<script src="site.js"></script>'))
  && htmlAfter * 3 < htmlBefore && exportHtml(allPages[0], siteCss).includes(siteCss);
console.log(`Export Site links one shared site.css and site.js from every page: ${sharedOk ? 'yes' : `NO ${JSON.stringify({ names: sharedOut.map((f) => f.name), htmlBefore, htmlAfter })}`}`);
if (!sharedOk) process.exitCode = 1;

// Export Site as One file (export-onefile.js): the five pages in one .html, each in a <main data-page>, the first shown,
// the site CSS once, the header and footer once, the header's link to About '#/about'.
const { oneFileHtml } = await import('../app/src/export-onefile.js');
const oneOut = oneFileHtml(allPages, siteCss, 'home');
const oneMains = [...oneOut.matchAll(/<main data-page="([^"]*)"[^>]*>/g)];
const oneOk = oneMains.length === 5 && oneMains.filter((m) => !/\shidden\b/.test(m[0])).length === 1 && !/\shidden\b/.test(oneMains[0][0])
  && oneOut.split(siteCss).length === 2 && /<a class="header-nav-item" href="#\/about"/.test(oneOut) && !oneOut.includes('href="/about"')
  && (oneOut.match(/<header class="site-header"/g) || []).length === 1 && (oneOut.match(/<footer class="sections"/g) || []).length <= 1;
console.log(`Export Site as One file holds every page in its own main, the site CSS once, its links #/page: ${oneOk ? 'yes' : `NO ${JSON.stringify({ mains: oneMains.map((m) => m[0]), css: oneOut.split(siteCss).length - 1 })}`}`);
if (!oneOk) process.exitCode = 1;

// Print Site (print-site.js): the five pages in one document, in the Pages menu's order, each a .fe-print-page that starts
// with an <h1> of its title and breaks onto a new sheet. A hidden section's words stay out; shown, the same section prints.
const { printSiteHtml } = await import('../app/src/print-site.js');
const hiddenPrint = { ...base, id: 'hp', hidden: true, blocks: [{ id: 'hpt', type: 'text', html: '<p>Kept off paper 41</p>', layout }] };
const printOut = printSiteHtml(allPages.map((m, i) => (i === 1 ? { ...m, sections: [...m.sections, hiddenPrint] } : m)), siteCss);
const printTitles = [...printOut.matchAll(/<section class="fe-print-page"[^>]*>\s*<h1 class="fe-print-title">([^<]*)<\/h1>/g)].map((m) => m[1]);
const printOk = printOut.split('class="fe-print-page"').length - 1 === 5 && JSON.stringify(printTitles) === JSON.stringify(sitePages().map((p) => p.title))
  && /\.fe-print-page\s*\{[^}]*break-before:\s*page/.test(printOut) && !printOut.includes('Kept off paper 41')
  && printSiteHtml([{ ...allPages[1], sections: [{ ...hiddenPrint, hidden: false }] }], siteCss).includes('Kept off paper 41');
console.log(`Print Site holds every page in order, each on a new sheet under its title, hidden sections out: ${printOk ? 'yes' : `NO ${JSON.stringify(printTitles)}`}`);
if (!printOk) process.exitCode = 1;

// Site Styles' Miscellaneous reaches a Menu's prices, a Product's price and an Archive's dates; with nothing set it writes none.
const miscOut = siteStylesCss({ type: { misc: { family: 'Lora', weight: 700, tt: 'Uppercase', size: 1.5 } } });
const miscRule = (sel) => [...miscOut.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, s]) => s.split(',').some((x) => x.trim().startsWith(sel))).map(([, , b]) => b).join(' ');
const miscOk = ['.menu-item-price-bottom', '.product-price', '.archive-item-date'].every((sel) => {
  const b = miscRule(sel);
  return /font-family:\s*"Lora"/.test(b) && /font-weight:\s*700/.test(b) && /text-transform:\s*uppercase/.test(b) && /font-size:[^;]*var\(--meta-size-value/.test(b);
}) && !/menu-item-price-bottom|product-price|archive-item-date/.test(siteStylesCss({}));
console.log(`Miscellaneous font reaches prices and dates: ${miscOk ? 'yes' : 'NO'}`);
if (!miscOk) process.exitCode = 1;

// Assign Styles' block rows reach those blocks' parts: a row's Style gives its font, its Size the size; Site Title alone writes no block rule.
const assignRowAt = (g, n) => { let i = 0; for (const [head, rows] of ASSIGN_GROUPS) { if (head === g) return i + rows.findIndex(([r]) => r === n); i += rows.length; } return -1; };
const asRule = (css, sel) => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, s]) => s.trim() === sel).map(([, , b]) => b).join(' ');
const asQuote = asRule(assignCss({ type: { h: { family: 'Lora' } }, fontAssign: { [assignRowAt('Quote Block', 'Text')]: { style: 'Heading', size: 'Heading 3' } } }), '.sqs-quote-block-contents blockquote');
const asPrice = asRule(assignCss({ fontAssign: { [assignRowAt('Menu Block', 'Menu Item Price Font')]: { style: 'Miscellaneous', size: 'Miscellaneous' } } }), '.menu-item-price-bottom');
const asTitle = assignCss({ fontAssign: { 0: { size: 'Custom', rem: 3 } } });
const assignOk = /font-family:\s*"Lora"/.test(asQuote) && /font-size:[^;]*var\(--heading-3-size-value\)/.test(asQuote)
  && /font-size:[^;]*var\(--meta-size-value/.test(asPrice)
  && /header-title/.test(asTitle) && !/menu-|newsletter-|quote|product-/.test(asTitle);
console.log(`Assign Styles block rows reach Menu, Newsletter, Quote and Product parts: ${assignOk ? 'yes' : 'NO'}`);
if (!assignOk) process.exitCode = 1;

// Assign Styles' Site Navigation row styles the header's links and actions; Mobile Site Title sizes the collapsed header's title; with nothing set, neither is written.
const asNav = asRule(assignCss({ type: { h: { family: 'Lora' } }, fontAssign: { 2: { style: 'Heading', size: 'Heading 4' } } }), '.header-nav-item, .header-action');
const asMobile = asRule(assignCss({ fontAssign: { 1: { size: 'Heading 2' } } }), '.site-header.is-collapsed .header-title');
const asNone = assignCss({});
const headerAssignOk = /font-family:\s*"Lora"/.test(asNav) && /font-size:[^;]*var\(--heading-4-size-value\)/.test(asNav)
  && /--site-title-font-size-value:\s*var\(--heading-2-size-value\)/.test(asMobile)
  && !/header-nav-item|is-collapsed/.test(asNone);
console.log(`Assign Styles Site Navigation and Mobile Site Title reach the header: ${headerAssignOk ? 'yes' : 'NO'}`);
if (!headerAssignOk) process.exitCode = 1;

// An edited palette redraws all five Text Color palette names from their role's var; with nothing set it writes none.
const palOut = siteStylesCss({ colors: { white: '0,0%,98%', black: '0,0%,5%', accent: '200,50%,50%', lightAccent: '60,80%,80%', darkAccent: '300,60%,30%' } });
const palNames = ['white', 'lightAccent', 'accent', 'darkAccent', 'black'];
const palOk = palNames.every((k) => new RegExp(`\\.sqsrte-text-color--${k}\\s*\\{\\s*color:\\s*hsla?\\(var\\(--${k}-hsl\\)`).test(palOut))
  && !/sqsrte-text-color--/.test(siteStylesCss({}));
console.log(`Palette text colours follow an edited palette: ${palOk ? 'yes' : 'NO'}`);
if (!palOk) process.exitCode = 1;

// Hide on Published Page: of three sections the second, hidden, is left out of the export and of visibleSections;
// with no flag all three stay.
const hideModel = (flag) => ({ header: { title: 'x' }, title: 'x', sections: ['hide-a', 'hide-b', 'hide-c'].map((id, i) => ({ ...base, id, ...(i === 1 && flag ? { hidden: true } : {}), blocks: [{ id: `${id}-t`, layout, type: 'text', html: '<p>Hi</p>' }] })) });
const hidePage = exportHtml(hideModel(true), ''), shownPage = exportHtml(hideModel(false), '');
const sectionCount = (html) => (html.match(/<section\b/g) || []).length;
const hideOk = sectionCount(hidePage) === 2 && !hidePage.includes('hide-b') && visibleSections(hideModel(true)).sections.length === 2
  && sectionCount(shownPage) === 3 && shownPage.includes('hide-b') && visibleSections(hideModel(false)).sections.length === 3;
console.log(`A hidden section stays out of the export: ${hideOk ? 'yes' : `NO ${sectionCount(hidePage)} ${sectionCount(shownPage)}`}`);
if (!hideOk) process.exitCode = 1;

// A hidden site footer section stays out of the export too; with every footer section hidden there is no footer, and a
// model with nothing hidden comes back as the same object.
const footText = (id, text) => ({ ...base, id, blocks: [{ id: `${id}-t`, layout, type: 'text', html: `<p>${text}</p>` }] });
const hiddenFootModel = (bothHidden) => ({ ...hideModel(false), footer: [{ ...footText('f1', 'Footer gone'), hidden: true }, { ...footText('f2', 'Footer kept'), ...(bothHidden ? { hidden: true } : {}) }] });
const footPage = exportHtml(hiddenFootModel(false), ''), noFootPage = exportHtml(hiddenFootModel(true), ''), plainModel = hideModel(false);
const footHideOk = footPage.includes('Footer kept') && !footPage.includes('Footer gone') && footPage.includes('id="footer-sections"')
  && !noFootPage.includes('id="footer-sections"') && visibleSections(plainModel) === plainModel;
console.log(`A hidden footer section stays out of the export: ${footHideOk ? 'yes' : 'NO'}`);
if (!footHideOk) process.exitCode = 1;

// A Video or Embed block's Description draws as a caption after its player, named by the player's aria-describedby;
// none without one, and markup in it stays text.
const capOf = (block) => renderSection({ ...base, blocks: [{ id: 'cap', layout, ...block }] }, { sections: [] });
const capVideo = capOf({ type: 'video', video: { src: 'clip.mp4' }, description: 'Our studio, 2024' });
const capEmbed = capOf({ type: 'embed', html: '<iframe src="https://example.com/map"></iframe>', description: 'Map of town' });
const capUrl = capOf({ type: 'embed', embedUrl: 'https://youtu.be/dQw4w9WgXcQ', description: 'Map of town' });
const capRight = (html, text) => {
  const cap = html.match(/<p class="fe-block-caption[^"]*" id="([^"]+)">([^<]*)<\/p>/);
  return !!cap && cap[2] === text && html.indexOf(cap[0]) > html.search(/<video\b|<iframe\b/) && html.includes(`aria-describedby="${cap[1]}"`);
};
const capOk = capRight(capVideo, 'Our studio, 2024') && capRight(capEmbed, 'Map of town') && capRight(capUrl, 'Map of town')
  && !/fe-block-caption|aria-describedby/.test(capOf({ type: 'video', video: { src: 'clip.mp4' } }) + capOf({ type: 'embed', html: '<p>x</p>' }) + capOf({ type: 'video', video: { src: 'clip.mp4' }, description: '' }))
  && capOf({ type: 'video', video: { src: 'clip.mp4' }, description: '<b>x</b>' }).includes('>&lt;b&gt;x&lt;/b&gt;</p>');
console.log(`A Video or Embed Description draws as its caption: ${capOk ? 'yes' : 'NO'}`);
if (!capOk) process.exitCode = 1;

// Times in a published Video's Description (video-chapters.js): m:ss at a line's start names a chapter, a time alone in
// brackets has no name, and the caption draws each as a button; an Embed's Description keeps its times as text.
const chText = '0:00 Intro\n1:30 Chorus\nsee (2:05)', ch = chapterTimes(chText);
const chCap = capOf({ type: 'video', video: { src: 'clip.mp4' }, description: chText });
const chOk = JSON.stringify(ch.map((c) => c.t)) === '[0,90,125]' && JSON.stringify(ch.map((c) => c.name)) === '["Intro","Chorus",""]'
  && (chCap.match(/<button type="button" class="fe-chapter"/g) || []).length === 3 && chCap.includes('data-t="90" data-name="Chorus"')
  && !capOf({ type: 'embed', html: '<p>x</p>', description: chText }).includes('fe-chapter')
  && hashTime('90') === 90 && hashTime('1m30s') === 90 && hashTime('x') === null;
console.log(`A Video Description's times draw as buttons that jump there: ${chOk ? 'yes' : 'NO'}`);
if (!chOk) process.exitCode = 1;

// An Embed block's share link from Spotify, Loom or a YouTube playlist becomes that service's own player,
// by its address alone; any other link stays no player.
const spotify = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC';
const spotifyPlayer = embedPlayer(spotify), spotifySrc = 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC';
const spotifyPage = renderPage({ sections: [{ ...base, blocks: [{ id: 'sp', layout, type: 'embed', embedUrl: spotify }] }] });
const playersOk = spotifyPlayer?.src === spotifySrc && spotifyPlayer.height === 152
  && embedPlayer('https://www.loom.com/share/abc123')?.src === 'https://www.loom.com/embed/abc123'
  && embedPlayer('https://www.youtube.com/playlist?list=PL1')?.src === 'https://www.youtube-nocookie.com/embed/videoseries?list=PL1'
  && embedPlayer('https://example.com/x') === null
  && spotifyPage.includes(`<iframe src="${spotifySrc}"`) && !spotifyPage.includes('sqs-blockStatus');
console.log(`An Embed link from Spotify, Loom or a YouTube playlist plays in its own player: ${playersOk ? 'yes' : `NO ${JSON.stringify(spotifyPlayer)}`}`);
if (!playersOk) process.exitCode = 1;

// A link to one post on Instagram, TikTok, X or Pinterest plays in that service's post player; a profile stays no player.
const igPost = embedPlayer('https://www.instagram.com/p/C1a2b3/');
const igPage = renderPage({ sections: [{ ...base, blocks: [{ id: 'ig', layout, type: 'embed', embedUrl: 'https://www.instagram.com/p/C1a2b3/' }] }] });
const postsOk = JSON.stringify({ src: igPost?.src, kind: igPost?.kind, height: igPost?.height }) === JSON.stringify({ src: 'https://www.instagram.com/p/C1a2b3/embed', kind: 'instagram', height: 540 })
  && embedPlayer('https://www.tiktok.com/@cook/video/7301234567890')?.src === 'https://www.tiktok.com/embed/v2/7301234567890'
  && String(embedPlayer('https://x.com/cook/status/1234567890')?.src).includes('id=1234567890')
  && embedPlayer('https://www.pinterest.com/pin/123456/')?.height === 500
  && embedPlayer('https://www.instagram.com/someone/') === null
  && igPage.includes('<iframe src="https://www.instagram.com/p/C1a2b3/embed" title="Instagram post"') && igPage.includes('height:540px');
console.log(`An Embed link to an Instagram, TikTok, X or Pinterest post plays in its own player: ${postsOk ? 'yes' : `NO ${JSON.stringify(igPost)}`}`);
if (!postsOk) process.exitCode = 1;

// A SoundCloud block with a soundcloud.com address draws SoundCloud's own player, 166 high for a track and 450 for a
// playlist; any other address keeps the block's status and no player.
const scOf = (scUrl) => renderPage({ sections: [{ ...base, blocks: [{ id: 'sc', layout, type: 'shape', fill: '#d9d4ca', radius: '0', label: 'SoundCloud', standin: 'soundcloud', scUrl }] }] });
const scTrack = scOf('https://soundcloud.com/artist/track-name'), scOther = scOf('https://example.com/x');
const scOk = /<iframe class="fe-soundcloud" src="https:\/\/w\.soundcloud\.com\/player\/\?url=https%3A%2F%2Fsoundcloud\.com%2Fartist%2Ftrack-name[^"]*"[^>]* height="166"/.test(scTrack) && !scTrack.includes('fe-status')
  && scOther.includes('fe-status') && !scOther.includes('<iframe') && soundcloudPlayer('https://soundcloud.com/artist/sets/list')?.height === 450;
console.log(`A SoundCloud block with a SoundCloud address plays it in SoundCloud's player: ${scOk ? 'yes' : 'NO'}`);
if (!scOk) process.exitCode = 1;

// A Page Link (Content Link) block set to About draws a card linking to /about, as the header's About does, with the
// page's title and its first words; a page the site lacks draws Page not found, and one with no page stays the stand-in.
const linkOf = (block) => renderSection({ ...base, blocks: [{ id: 'pl', layout, type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Page Link', ...block }] }, { sections: [] });
const linkCard = linkOf({ linkPage: 'about' }).match(/<a class="page-link-card[^"]*" href="([^"]*)">([\s\S]*?)<\/a>/);
const linkOk = !!linkCard && linkCard[1] === '/about' && /<span class="page-link-title">About<\/span>/.test(linkCard[2]) && /page-link-desc">[^<]+</.test(linkCard[2])
  && linkOf({ linkPage: 'gone' }).includes('Page not found') && !linkOf({}).includes('page-link-card');
console.log(`A Page Link set to About draws a card linking to it: ${linkOk ? 'yes' : `NO ${linkCard?.[0] ?? 'no card'}`}`);
if (!linkOk) process.exitCode = 1;

// A form's Send and Open Form buttons and the Newsletter's Sign Up take their Button Style's Site Styles rows, as a
// Button block of that type does; with Buttons untouched there is no rule.
const tierRule = (css, sel) => css.split('\n').find((l) => l.includes('border-radius') && l.split(' { ')[0].split(', ').includes(sel)) || '';
const pillCss = tierCss({ buttons: { secondary: { shape: 'Pill' } } }), primCss = tierCss({ buttons: { primary: { shape: 'Square' } } });
const pillRule = tierRule(pillCss, '.page-section .fe-form .form-submit.sqs-button-element--secondary');
const tierOk = pillRule.includes('border-radius: 300px;') && tierRule(pillCss, '.page-section .lightbox-handle.sqs-button-element--secondary') === pillRule
  && tierRule(pillCss, '.page-section .sqs-button-element--secondary.sqs-block-button-element') === pillRule && !pillCss.includes('newsletter-form-button')
  && tierRule(primCss, '.page-section .newsletter-form-button').includes('border-radius: 0px;') && tierCss({}) === '';
console.log(`A form's buttons and the Newsletter's Sign Up take their button type's look: ${tierOk ? 'yes' : `NO ${pillRule || 'no rule'}`}`);
if (!tierOk) process.exitCode = 1;

// The published page tells search engines the site's name and, from a named Map block, the business's name and address
// (page-schema.js): one ld+json script whose text cannot close it; a page with no Map has no LocalBusiness.
const schemaMap = { id: 'sm', layout, type: 'map', mapName: 'Cafe <b>', mapAddress: '1 Main St', mapCity: 'Oslo, 0150', mapCountry: 'Norway' };
const schemaRaw = pageSchemaHtml({ header: { title: 'Studio' }, title: 'Studio', sections: [{ ...base, blocks: [schemaMap] }] });
const schemaGraph = (html) => JSON.parse(/^<script type="application\/ld\+json">([\s\S]*)<\/script>$/.exec(html)?.[1] || '{}')['@graph'] || [];
const schemaBiz = schemaGraph(schemaRaw).find((n) => n['@type'] === 'LocalBusiness');
const schemaOk = schemaGraph(schemaRaw).some((n) => n['@type'] === 'WebSite' && n.name === 'Studio')
  && schemaBiz?.name === 'Cafe <b>' && schemaBiz.address?.addressLocality === 'Oslo' && schemaBiz.address?.postalCode === '0150'
  && schemaBiz.address?.streetAddress === '1 Main St' && schemaBiz.address?.addressCountry === 'Norway'
  && schemaRaw.includes('\\u003cb>') && !schemaRaw.includes('<b>')
  && !schemaGraph(pageSchemaHtml({ header: { title: 'Studio' }, title: 'Studio', sections: [] })).some((n) => n['@type'] === 'LocalBusiness')
  && exportHtml({ header: { title: 'Studio' }, title: 'Studio', sections: [{ ...base, blocks: [schemaMap] }] }, '').includes('"@type":"LocalBusiness"');
console.log(`The published page names the site and a Map's business for search engines: ${schemaOk ? 'yes' : `NO ${schemaRaw}`}`);
if (!schemaOk) process.exitCode = 1;

// A published Map card names the business's hours from the site's Hours (map-hours.js): open with its closing time, or
// closed with the next opening day; schema.org's openingHours per open day; no Hours, no line.
const mhWeek = ['9am-6pm', '9am-6pm', '9am-6pm', '9am-6pm', '9am-6pm', 'Closed', ''];
const mhCard = mapPinHtml(schemaMap, true, '<svg class="fe-map-pin"></svg>', { infoBar: { hours: mhWeek } });
const mhRows = [
  [hoursLine(mhWeek, new Date(2026, 0, 5, 10)), 'Open now · until 6 pm'],
  [hoursLine(mhWeek, new Date(2026, 0, 9, 19)), 'Closed · opens Monday 9 am'],
  [hoursLine(mhWeek, new Date(2026, 0, 5, 7)), 'Closed · opens 9 am'],
  [hoursLine(mhWeek, new Date(2026, 0, 5, 18, 30)), 'Closed · opens 9 am tomorrow'],
  [hoursLine(['Closed', '', '', '', '', '', ''], new Date(2026, 0, 5, 10)), ''],
  [openingHoursSpec(mhWeek), ['Mo 09:00-18:00', 'Tu 09:00-18:00', 'We 09:00-18:00', 'Th 09:00-18:00', 'Fr 09:00-18:00']],
];
const mhModel = { header: { title: 'Studio' }, title: 'Studio', infoBar: { hours: mhWeek }, sections: [{ ...base, blocks: [schemaMap] }] };
const mhOk = mhRows.every(([got, want]) => JSON.stringify(got) === JSON.stringify(want))
  && /class="fe-map-hours"/.test(mhCard) && /<button[^>]*class="fe-map-hours-btn"[^>]*>Hours<\/button>/.test(mhCard) && mhCard.includes('<li data-day="5"><span>Sat</span><span>Closed</span></li>')
  && !mapPinHtml(schemaMap, true, '<svg class="fe-map-pin"></svg>', {}).includes('fe-map-hours') && MAP_PLACE_SCRIPT.includes('hoursLine')
  && JSON.stringify(schemaGraph(pageSchemaHtml(mhModel)).find((n) => n['@type'] === 'LocalBusiness')?.openingHours) === JSON.stringify(mhRows[5][1])
  && !('openingHours' in (schemaBiz || {})) && exportHtml(mhModel, '').includes('"openingHours":["Mo 09:00-18:00"');
console.log(`A published Map card reads Open now or Closed with the next opening from the site's Hours: ${mhOk ? 'yes' : `NO ${JSON.stringify(mhRows.map(([g]) => g))}`}`);
if (!mhOk) process.exitCode = 1;

// An Accordion marked as FAQ tells search engines its filled items are questions and answers (faq-schema.js): the
// description as plain words; an item with no title is left out; off gives nothing; a hidden section's items are left out.
const faqAcc = { id: 'fq', layout, type: 'accordion', faq: true, items: [{ title: 'Do you ship?', description: 'Yes, <b>worldwide</b> &amp; fast' }, { title: '', description: 'x' }] };
const faqWant = { '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: 'Do you ship?', acceptedAnswer: { '@type': 'Answer', text: 'Yes, worldwide & fast' } }] };
const faqHtml = pageSchemaHtml({ title: 'Studio', sections: [{ ...base, blocks: [faqAcc] }] });
const faqOk = JSON.stringify(faqSchema([faqAcc])) === JSON.stringify(faqWant) && faqSchema([{ ...faqAcc, faq: false }]) === null
  && faqHtml.includes('"FAQPage"') && !faqHtml.includes('<b>')
  && !pageSchemaHtml({ title: 'Studio', sections: [{ ...base, hidden: true, blocks: [faqAcc] }] }).includes('FAQPage');
console.log(`An FAQ accordion's items reach search engines as questions and answers: ${faqOk ? 'yes' : `NO ${JSON.stringify(faqSchema([faqAcc]))}`}`);
if (!faqOk) process.exitCode = 1;

// A Menu block and an Add to calendar Button reach search engines as a Menu and an Event (menu-event-schema.js): the item's
// name without its mark, its price, its diet; a hidden section's blocks are left out.
const meMenu = { id: 'mm', layout, type: 'shape', label: 'Menu', sp: { mnText: 'Mains\n===\nMargherita (V)\nTomato, basil\n$12' } };
const meBtn = { id: 'mb', layout, type: 'button', label: 'Add', href: 'event:Launch?start=2026-03-12T19%3A00%3A00Z&location=Oslo' };
const meGraph = (hidden) => schemaGraph(pageSchemaHtml({ title: 'Studio', sections: [{ ...base, hidden, blocks: [meMenu, meBtn] }] }));
const meFirst = (n) => (n?.hasMenuItem?.[0] || meFirst(n?.hasMenuSection?.[0]));
const meItem = meFirst(meGraph(false).find((n) => n['@type'] === 'Menu')), meEvent = meGraph(false).find((n) => n['@type'] === 'Event');
const meOk = meItem?.name === 'Margherita' && meItem.offers?.price === '12' && meItem.offers.priceCurrency === 'USD' && meItem.suitableForDiet === 'https://schema.org/VegetarianDiet'
  && meEvent?.name === 'Launch' && meEvent.startDate === '2026-03-12T19:00:00Z' && meEvent.location?.name === 'Oslo'
  && !meGraph(true).some((n) => n['@type'] === 'Menu' || n['@type'] === 'Event') && menuSchema([{ ...meMenu, sp: { mnText: '' } }]).length === 0;
console.log(`A Menu block and an Add to calendar link reach search engines as a Menu and an Event: ${meOk ? 'yes' : `NO ${JSON.stringify(meGraph(false).slice(2))}`}`);
if (!meOk) process.exitCode = 1;

// The published page can go on a phone's Home Screen (page-icon.js): a data: manifest named after the site title, opening
// standalone with the tab icon at 192 and 512, the first section's background as the browser bar's colour, and iOS's title.
const homeHtml = pageIconHtml({ header: { title: 'Nord Studio' }, title: 'Home', sections: [{ ...base, blocks: [] }] });
const homeHref = /<link rel="manifest" href="data:application\/manifest\+json,([^"]*)">/.exec(homeHtml)?.[1];
let homeManifest = {};
try { homeManifest = JSON.parse(decodeURIComponent(homeHref || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"')); } catch { /* not JSON */ }
const homeOk = homeManifest.name === 'Nord Studio' && homeManifest.short_name === 'Nord Studio' && homeManifest.display === 'standalone'
  && JSON.stringify((homeManifest.icons || []).map((i) => [i.sizes, i.type, /^data:image\/svg\+xml,/.test(i.src)])) === JSON.stringify([['192x192', 'image/svg+xml', true], ['512x512', 'image/svg+xml', true]])
  && /<meta name="theme-color" content="hsla?\([^"]+\)">/.test(homeHtml)
  && homeHtml.includes('<meta name="apple-mobile-web-app-title" content="Nord Studio">')
  && pageIconHtml({ title: 'Home', sections: [] }).includes('<meta name="apple-mobile-web-app-title" content="Home">');
console.log(`The published page can be added to a Home Screen with the site's name, icon and colour: ${homeOk ? 'yes' : `NO ${homeHtml}`}`);
if (!homeOk) process.exitCode = 1;

// A shared page names its site, kind and language to link previews (share-tags.js): og:site_name, og:locale, og:type,
// an X link's account as twitter:site, a Mastodon profile as <link rel="me"> (and rel="me" on its icon); a page with no
// picture gets the small summary card, one with a picture its alt as og:image:alt; a refused address writes nothing.
const shareModel = { title: 'About', lang: 'fr', header: { title: 'Agaro' }, socialLinks: [{ url: 'https://x.com/agaro' }, { url: 'https://mastodon.social/@agaro' }] };
const shareHtml = shareTagsHtml(shareModel);
const sharePic = shareTagsHtml({ ...shareModel, socialLinks: [{ url: 'javascript:alert(1)//@x' }], sections: [{ ...base, blocks: [{ id: 'sp', layout, type: 'image', alt: 'A loaf', src: 'https://example.com/l.jpg' }] }] });
const shareDemo = exportHtml(demoModel(), '');
const shareIcons = socialHtml({ id: 'sx', type: 'social' }, shareModel);
const shareOk = ['<meta property="og:site_name" content="Agaro">', '<meta property="og:locale" content="fr_FR">', '<meta property="og:type" content="article">',
  '<meta name="twitter:site" content="@agaro">', '<link rel="me" href="https://mastodon.social/@agaro">', '<meta name="twitter:card" content="summary">'].every((t) => shareHtml.includes(t))
  && shareTagsHtml({ title: 'Home' }).includes('<meta property="og:type" content="website">') && !shareTagsHtml({ title: 'Home' }).includes('og:site_name')
  && sharePic.includes('<meta property="og:image:alt" content="A loaf">') && !sharePic.includes('twitter:card') && !/rel="me"|twitter:site/.test(sharePic)
  && /<meta property="og:site_name" content="Your Site Title">/.test(shareDemo) && /<meta property="og:locale" content="en_US">/.test(shareDemo)
  && /href="https:\/\/mastodon\.social\/@agaro" target="_blank" rel="me noopener noreferrer"/.test(shareIcons) && !/x\.com\/agaro"[^>]*rel="me/.test(shareIcons);
console.log(`A shared page names its site, kind and language, and its profiles verify the site: ${shareOk ? 'yes' : `NO ${shareHtml}`}`);
if (!shareOk) process.exitCode = 1;

// A pasted iframe with width and height keeps that shape as site.css narrows it to its block (embed-fit.js): in an Embed
// and a Code block's HTML; one without both numbers, and a Code block's source text, stay as typed.
const fitFrame = '<iframe src="https://example.com/x" width="560" height="315"></iframe>';
const fitPage = renderPage({ sections: [{ ...base, blocks: [{ id: 'fe1', layout, type: 'embed', html: fitFrame }] }] });
const fitOf = (block) => renderSection({ ...base, blocks: [{ id: 'fx', layout, ...block }] }, { sections: [] });
const fitOk = /<iframe src="https:\/\/example\.com\/x" width="560" height="315" style="aspect-ratio: 560 \/ 315;[^"]*">/.test(fitPage)
  && fitOf({ type: 'code', html: fitFrame }).includes('aspect-ratio: 560 / 315')
  && !fitOf({ type: 'embed', html: '<iframe src="x" width="100%" height="315"></iframe>' }).includes('aspect-ratio')
  && !fitOf({ type: 'code', html: fitFrame, showSource: true }).includes('aspect-ratio');
console.log(`A pasted iframe keeps its width and height as its shape: ${fitOk ? 'yes' : `NO ${fitPage.match(/<iframe[^>]*>/)?.[0] ?? 'no iframe'}`}`);
if (!fitOk) process.exitCode = 1;

// Export Markdown (export-markdown.js): a Text's heading, bold, link and list, then an Image a row lower; a hidden section stays out.
const mdLower = { ...layout, desktop: { ...layout.desktop, area: [layout.desktop.area[2] + 1, layout.desktop.area[1], layout.desktop.area[2] + 3, layout.desktop.area[3]] } };
const mdText = pageMarkdown({ title: 'Notes', sections: [
  { ...base, id: 'md1', blocks: [
    { id: 'mi', layout: mdLower, type: 'image', alt: 'Dog', src: 'https://e/d.jpg' },
    { id: 'mt', layout, type: 'text', html: '<h2>Hi</h2><p>A <strong>b</strong> <a href="/x">c</a></p><ul><li>d</li></ul>' }] },
  { ...base, id: 'md2', hidden: true, blocks: [{ id: 'mg', layout, type: 'text', html: '<p>gone</p>' }] }] });
const mdOk = mdText === '---\ntitle: Notes\ndescription: A b c\nlang: en\n---\n\n## Hi\n\nA **b** [c](/x)\n\n- d\n\n![Dog](https://e/d.jpg)\n' && !mdText.includes('gone');
console.log(`Export Markdown writes the page's words, links, lists and pictures and leaves hidden sections out: ${mdOk ? 'yes' : `NO ${JSON.stringify(mdText)}`}`);
if (!mdOk) process.exitCode = 1;

// Cookie Banner (cookie-banner.js): with it on, the file holds the banner with Accept and Decline and a YouTube Embed's frame
// waits with data-src and no src; with it off the frame has its src. The frame is read in the Embed block itself (other
// page parts carry frames of their own); off, a published YouTube Embed draws its still and keeps its frame escaped in data-embed-player.
const cbModel = (on) => ({ title: 'Cookies', cookieBanner: { on }, sections: [{ ...base, blocks: [{ id: 'cb1', layout, type: 'embed', embedUrl: 'https://www.youtube.com/watch?v=abcdefghijk' }] }] });
const cbOn = exportHtml(cbModel(true), ''), cbOff = exportHtml(cbModel(false), '');
const cbFrame = (h) => {
  const m = h.slice(h.indexOf('id="block-cb1"')).match(/<iframe\b[^>]*>|data-embed-player="([^"]*)"/);
  return !m ? '' : m[1] == null ? m[0] : m[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
};
const cbOk = /<div class="fe-cookie-banner[^"]*" role="region"/.test(cbOn) && /data-cookie="accept">Accept</.test(cbOn) && /data-cookie="decline">Decline</.test(cbOn)
  && /data-src="[^"]*youtube/.test(cbFrame(cbOn)) && !/\ssrc=/.test(cbFrame(cbOn))
  && !cbOff.includes('fe-cookie-banner') && /\ssrc="[^"]*youtube/.test(cbFrame(cbOff)) && !cbFrame(cbOff).includes('data-src');
console.log(`A Cookie Banner holds an Embed's YouTube player until Accept: ${cbOk ? 'yes' : `NO ${cbFrame(cbOn)} | ${cbFrame(cbOff)}`}`);
if (!cbOk) process.exitCode = 1;

// A Map card's Save contact (contact-card.js): a vCard 3.0 with CRLF lines, the name escaped, the address in its slots.
const vc = vcard({ name: 'Kafé; Ørken', street: '1 Main St', city: 'Oslo', postcode: '0150', country: 'Norway', phone: '+47 1234', email: 'a@b.co', url: 'https://ex.com/' });
const vcOk = vc.startsWith('BEGIN:VCARD\r\nVERSION:3.0') && vc.includes('FN:Kafé\\; Ørken') && vc.includes('ORG:Kafé\\; Ørken') && vc.includes('ADR:;;1 Main St;Oslo;;0150;Norway')
  && vc.includes('TEL:+47 1234') && vc.includes('EMAIL:a@b.co') && vc.includes('URL:https://ex.com/') && vc.endsWith('END:VCARD\r\n')
  && vcard({ name: 'A, B\nC' }).includes('FN:A\\, B\\nC');
console.log(`Save contact writes a vCard 3.0 with the place's name, address, phone and email: ${vcOk ? 'yes' : `NO ${JSON.stringify(vc)}`}`);
if (!vcOk) process.exitCode = 1;

// Announcement Bar (announcement-bar.js): with it on, one bar before the header, its message the link and a Close
// button; with it off none; a <script> in the message is left out.
const abModel = (on, message = 'Sale ends <b>Friday</b>') => ({ title: 'Sale', header: { title: 'Site', nav: [] }, announcement: { on, message, href: '/shop' }, sections: [{ ...base, blocks: [] }] });
const abOn = exportHtml(abModel(true), ''), abOff = exportHtml(abModel(false), ''), abBad = exportHtml(abModel(true, 'Hi<script>alert(1)</script>'), '');
const abBar = (h) => h.match(/<div class="fe-announcement"[\s\S]*?<\/button><\/div>/)?.[0] || '';
const abOk = (abOn.match(/class="fe-announcement"/g) || []).length === 1 && abOn.indexOf('class="fe-announcement"') < abOn.indexOf('<header')
  && /<a href="\/shop">Sale ends <b>Friday<\/b><\/a>/.test(abBar(abOn)) && /<button[^>]*aria-label="Close announcement"/.test(abBar(abOn))
  && !abOff.includes('class="fe-announcement"') && abBar(abBad) !== '' && !/<script/i.test(abBar(abBad));
console.log(`An Announcement Bar sits above the header with its link and a Close button: ${abOk ? 'yes' : `NO ${abBar(abOn)} | ${abBar(abBad)}`}`);
if (!abOk) process.exitCode = 1;

// Mobile Information Bar (info-bar.js): with it on, Call and Email links and an Hours button; off, nothing. Hours read
// from the clock: Monday 9-17 is open at 10:00 and closed at 18:00.
const ibWeek = ['Mon 9-17', '', '', '', '', '', ''];
const ibOn = infoBarHtml({ on: true, phone: '+47 1234', email: 'a@b.co', hours: ibWeek });
const ibOk = ibOn.includes('href="tel:+471234"') && ibOn.includes('href="mailto:a@b.co"') && /<button[^>]*data-info-hours[^>]*>Hours<\/button>/.test(ibOn)
  && infoBarHtml({ on: false, phone: '+47 1234' }) === '' && openNow(ibWeek, new Date('2026-12-07T10:00')) === true && openNow(ibWeek, new Date('2026-12-07T18:00')) === false
  && exportHtml({ title: 'Info', header: { title: 'Site', nav: [] }, infoBar: { on: true, phone: '1' }, sections: [{ ...base, blocks: [] }] }, '').includes('class="fe-info-bar');
console.log(`A Mobile Information Bar holds Call, Email and Hours, and reads Open now from the clock: ${ibOk ? 'yes' : `NO ${ibOn}`}`);
if (!ibOk) process.exitCode = 1;

// Its WhatsApp and Text buttons (info-bar-chat.js): wa.me takes the digits after the country code and the message as
// ?text=; a number without + gives none; Apple's sms: takes &body=. Past four buttons, the rest go under More.
const ibChat = infoBarHtml({ on: true, phone: '+4712345678', whatsapp: 'same', sms: true });
const ibFull = infoBarHtml({ on: true, phone: '+4712345678', whatsapp: 'same', sms: true, email: 'a@b.co', address: 'Oslo' });
const ibChatOk = waHref('+47 123 45 678', 'Hi there') === 'https://wa.me/4712345678?text=Hi%20there' && waHref('123', '') === null
  && smsHref('+4712345678', 'Hi', true) === 'sms:+4712345678&body=Hi' && smsHref('+4712345678', 'Hi') === 'sms:+4712345678?body=Hi'
  && ibChat.includes('href="https://wa.me/4712345678"') && /<a[^>]*href="sms:\+4712345678"[^>]*>Text<\/a>/.test(ibChat) && !ibChat.includes('data-info-more')
  && /data-info-more[^>]*>More<\/button><div class="fe-info-list" id="fe-info-more-list" hidden><a[^>]*mailto:a@b\.co[^>]*>Email<\/a><a[^>]*>Directions<\/a><\/div>/.test(ibFull)
  && infoBarHtml({ on: true, phone: '1234', whatsapp: 'same' }).includes('wa.me') === false;
console.log(`A Mobile Information Bar offers WhatsApp and Text, the rest under More past four: ${ibChatOk ? 'yes' : `NO ${ibChat} | ${ibFull}`}`);
if (!ibChatOk) process.exitCode = 1;

// Code Injection (code-injection.js): Export HTML writes Site Header then This Page Header just before </head> and Site
// Footer just before </body>; with all three empty the file is the same as without. A page read back takes the site's two
// as last saved, keeping its own header.
const ciPage = { title: 'Code', header: { title: 'Site', nav: [] }, sections: [{ ...base, blocks: [] }] };
const ciCode = { siteHeader: '<meta name="x" content="1">', pageHeader: '<style>.y{}</style>', siteFooter: '<script>window.z=1</script>' };
const ciOn = exportHtml({ ...ciPage, codeInjection: ciCode }, '');
const ciStore = { v: {}, getItem(k) { return this.v[k] ?? null; }, setItem(k, x) { this.v[k] = x; } };
keepSiteCode({ codeInjection: { ...ciCode, siteFooter: '<p>F</p>' } }, ciStore);
const ciRead = withSiteCode({ codeInjection: { siteHeader: 'old', pageHeader: 'own' } }, ciStore).codeInjection;
const ciOk = ciOn.includes('<meta name="x" content="1">\n<style>.y{}</style>\n</head>') && ciOn.includes('<script>window.z=1</script>\n</body>')
  && exportHtml({ ...ciPage, codeInjection: { siteHeader: '', pageHeader: '', siteFooter: '' } }, '') === exportHtml(ciPage, '')
  && ciRead.siteHeader === ciCode.siteHeader && ciRead.siteFooter === '<p>F</p>' && ciRead.pageHeader === 'own';
console.log(`Code Injection writes its head code before </head> and its footer code before </body>: ${ciOk ? 'yes' : `NO ${ciOn.slice(-400)}`}`);
if (!ciOk) process.exitCode = 1;

// Export Site with an address (export-sitemap.js): sitemap.xml names each page's full address (index.html the root) with
// its lastmod, a noindex page left out; robots.txt names the sitemap; each page gets one canonical link; ftp is refused.
const smXml = sitemapXml('https://ex.com', [{ name: 'index.html', time: '2026-12-01' }, { name: 'about.html', time: '2026-11-30' },
  { name: '404.html', text: '<head><meta name="robots" content="noindex"></head>' }, { name: 'site.css', text: '' }]);
const smPage = withCanonical('<html><head><title>A</title></head><body></body></html>', 'https://ex.com/about.html');
const smOk = smXml.includes('<loc>https://ex.com/</loc><lastmod>2026-12-01</lastmod>') && smXml.includes('<loc>https://ex.com/about.html</loc>')
  && !smXml.includes('404.html') && !smXml.includes('site.css') && (smXml.match(/<url>/g) || []).length === 2
  && robotsTxt('https://ex.com').endsWith('Sitemap: https://ex.com/sitemap.xml') && robotsTxt('https://ex.com').includes('Allow: /')
  && (smPage.match(/rel="canonical"/g) || []).length === 1 && smPage.includes('<link rel="canonical" href="https://ex.com/about.html">')
  && smPage.includes('<meta property="og:url" content="https://ex.com/about.html">') && (withCanonical(smPage, 'https://ex.com/x.html').match(/rel="canonical"/g) || []).length === 1
  && siteAddress('https://ex.com/') === 'https://ex.com' && siteAddress('') === '' && siteAddress('ftp://ex.com') === null && siteAddress('ex.com') === null;
console.log(`Export Site with an address adds sitemap.xml, robots.txt and canonical links: ${smOk ? 'yes' : `NO ${smXml} | ${smPage}`}`);
if (!smOk) process.exitCode = 1;

// Export Site's URL Mappings (url-mappings.js): good lines become _redirects and a noindex page per old path, which the
// sitemap leaves out; a line with no /, a code other than 301 or 302, or an exported page's own address is named by line.
const umGot = parseUrlMappings('/old-about -> /about 301\nabout -> /x\n/a -> /b 307', ['about.html']);
const umPage = redirectPage('/about'), umZip = withRedirects([{ name: 'about.html', text: '' }], umGot.mappings);
const umOk = JSON.stringify(umGot.mappings) === JSON.stringify([{ from: '/old-about', to: '/about', code: 301 }])
  && umGot.errors.length === 2 && umGot.errors[0].startsWith('Line 2:') && umGot.errors[1].startsWith('Line 3:')
  && redirectsFile(umGot.mappings) === '/old-about /about 301\n'
  && umPage.includes('<meta http-equiv="refresh" content="0; url=/about">') && umPage.includes('content="noindex"')
  && parseUrlMappings('/about/ -> /x 302', ['about.html']).errors[0]?.startsWith('Line 1:') && parseUrlMappings('/n -> https://ex.com/n 302').mappings[0]?.code === 302
  && JSON.stringify(umZip.map((f) => f.name)) === '["about.html","_redirects","old-about.html"]' && withRedirects(umZip.slice(0, 1), []).length === 1
  && !sitemapXml('https://ex.com', umZip).includes('old-about');
console.log(`Export Site's URL Mappings write _redirects and a noindex page per old path: ${umOk ? 'yes' : `NO ${JSON.stringify(umGot)} | ${umPage}`}`);
if (!umOk) process.exitCode = 1;

// A Menu item's marks (menu-filter.js): bracketed or between slashes, each once, in order; plain words and slashes carry none.
const mfOk = JSON.stringify(marksOf('Falafel wrap (V) (GF)')) === '["V","GF"]' && JSON.stringify(marksOf('Tea / no marks')) === '[]'
  && JSON.stringify(marksOf('Soup /vg/ (add) (V) (V)')) === '["VG","V"]';
console.log(`A Menu item's marks are read from its words: ${mfOk ? 'yes' : `NO ${JSON.stringify([marksOf('Falafel wrap (V) (GF)'), marksOf('Tea / no marks')])}`}`);
if (!mfOk) process.exitCode = 1;

// Plain-text addresses on the published page (text-autolink.js): a phone with + and spaces, an email and a www address
// link, in order; a date, a price and a year do not.
const alHits = autoLinks('Call +47 123 45 678 or mail a@b.co, see www.ex.com. Open 2024-05-01, $1,234,567');
const alOk = JSON.stringify(alHits.map((h) => h.href)) === '["tel:+4712345678","mailto:a@b.co","https://www.ex.com"]'
  && alHits[0].text === '+47 123 45 678' && autoLinks('(555) 123-4567')[0]?.href === 'tel:5551234567'
  && autoLinks('From 1999 to 2024, 2010 - 2020, on 01.05.2024, for €1 234 567 or 12345678').length === 0;
console.log(`Plain-text phones, emails and web addresses become links: ${alOk ? 'yes' : `NO ${JSON.stringify(alHits)}`}`);
if (!alOk) process.exitCode = 1;

// A picture's kept main colour (image-tint.js): the average of its pixels, painted on the Image's box while it loads.
const tintBlock = (tint) => renderBlock({ id: 'tint', type: 'image', src: 'a.jpg', ...(tint ? { tint } : {}), layout: { desktop: { area: [1, 1, 3, 3] } } }, demoModel());
const tintBox = (html) => html.match(/<div class="fluid-image-container[^>]*>/)?.[0] || '';
const tintOk = averageColour([255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255, 0, 0, 255, 255]) === 'rgb(128, 0, 128)'
  && tintBox(tintBlock('rgb(10, 20, 30)')).includes('background-color:rgb(10, 20, 30)') && tintBox(tintBlock()) !== '' && !tintBox(tintBlock()).includes('background-color');
console.log(`A picture's kept main colour fills its box while it loads: ${tintOk ? 'yes' : `NO ${tintBox(tintBlock('rgb(10, 20, 30)'))} | ${tintBox(tintBlock())}`}`);
if (!tintOk) process.exitCode = 1;

// Export HTML and Export Site look the pages over first (export-check.js): a Button to a page the site lacks, a #name
// the page lacks and a picture the tab no longer holds are named; a link to the About page's 'team' anchor is not. The
// site as imported, the demo first, is clean. A relative address leads nowhere: named, with the page it may mean
// (bakery for Our Bakery), or as an email without mailto:; the web, mail and phone are not ours to judge.
const ecSite = [
  { name: null, title: 'Home', model: { sections: [{ id: 'e1', blocks: [
    { id: 'eb', type: 'button', label: 'Book', href: '/pricing' },
    { id: 'et', type: 'text', html: '<p><a href="#nowhere">Jump</a> to <a href="/about#team">the team</a></p>' },
    { id: 'ei', type: 'image', alt: 'Cat', src: 'blob:x' },
    { id: 'er', type: 'button', label: 'Bread', href: 'bakery' },
    { id: 'em', type: 'text', html: '<p><a href="hello@bakery.no">Mail</a> <a href="https://x.no">x</a> <a href="mailto:a@b.no">m</a> <a href="tel:1">t</a> <a href="./zzqx">z</a></p>' }] }] } },
  { name: 'about', title: 'About', model: { sections: [{ id: 'a1', anchor: 'team', blocks: [] }] } },
  { name: 'our-bakery', title: 'Our Bakery', model: { sections: [] } },
];
const ecRows = await exportProblems(ecSite, async (src) => { if (src === 'blob:x') throw new Error('gone'); return { size: 1 }; }, [null]);
const ecClean = await exportProblems(sitePages().map((p, i) => ({ ...p, model: allPages[i] })), async () => ({ size: 1 }));
const ecOk = ecRows.length === 6 && ecRows[0].bid === 'eb' && ecRows[0].text.includes('/pricing is not a page of this site')
  && ecRows[1].bid === 'et' && ecRows[1].text.includes('#nowhere') && ecRows[2].bid === 'ei' && ecRows[2].text.startsWith('Home, section 1, Image "Cat"')
  && ecRows[3].bid === 'er' && ecRows[3].text.endsWith('bakery leads nowhere: it is no page of this site and no web address. Did you mean Our Bakery? Pick it in the link editor, or write the whole address with https://')
  && ecRows[4].bid === 'em' && ecRows[4].text.endsWith('hello@bakery.no leads nowhere: an email address needs mailto: in front. Type it again in the link editor, or pick Email there')
  && ecRows[5].bid === 'em' && ecRows[5].text.endsWith('./zzqx leads nowhere: it is no page of this site and no web address. Pick a page in the link editor, or write the whole address with https://')
  && ecClean.length === 0;
console.log(`Export names broken site links, missing anchors and lost pictures first: ${ecOk ? 'yes' : `NO ${JSON.stringify([ecRows, ecClean])}`}`);
if (!ecOk) process.exitCode = 1;

// A Text block's {year}, {site} and {page} (text-tokens.js): filled, {{year}} a literal, unknown names and code as typed.
const tkCtx = { year: 2026, site: 'Agaro', page: 'About' };
const tkRows = [
  [fillTokens('<p>© {year} {site}</p>', tkCtx), '<p>© <span data-token="year">2026</span> Agaro</p>'],
  [fillTokens('<p>{{year}} {foo}</p>', tkCtx), '<p>{year} {foo}</p>'],
  [fillTokens('<p><code>{year}</code></p>', tkCtx), '<p><code>{year}</code></p>'],
];
const tkOk = tkRows.every(([got, want]) => got === want);
console.log(`Text tokens fill {year} and {site}, keep {{year}} literal and {foo} and code as typed: ${tkOk ? 'yes' : `NO ${JSON.stringify(tkRows.filter(([g, w]) => g !== w))}`}`);
if (!tkOk) process.exitCode = 1;

// {days until DATE} and {countdown DATE} (text-until.js): days as words, the last day as a clock, filled in a span the page
// script keeps current; {{...}} a literal, a bad date as typed.
const tuRows = [
  [untilWords('2027-05-17', new Date(2027, 3, 5)), 'in 42 days'],
  [untilWords('2027-05-17', new Date(2027, 4, 16, 23)), 'tomorrow'],
  [untilWords('2027-05-17', new Date(2027, 4, 17, 9)), 'today'],
  [untilWords('2027-05-17', new Date(2027, 4, 20)), '3 days ago'],
  [countdownWords('2027-05-17T18:00:00Z', Date.parse('2027-05-15T12:00:00Z')), '2 days 6 hours'],
  [countdownWords('2027-05-17T18:00:00Z', Date.parse('2027-05-17T17:59:30Z')), '00:00:30'],
  [countdownWords('2027-05-17T18:00:00Z', Date.parse('2027-05-17T18:00:01Z')), 'Started'],
  [fillTokens('<p>{days until 2027-05-17}</p>', tkCtx).includes('data-token="until"'), true],
  [fillTokens('<p>{countdown 2027-05-17T18:00:00Z}</p>', { ...tkCtx, now: Date.parse('2027-05-17T17:00:00Z') }).includes('aria-label="1 hour 0 minutes left"><span aria-hidden="true">01:00:00</span>'), true],
  [fillTokens('<p>{{days until 2027-05-17}}</p>', tkCtx), '<p>{days until 2027-05-17}</p>'],
  [fillTokens('<p>{days until 2027-02-30}</p>', tkCtx), '<p>{days until 2027-02-30}</p>'],
];
const tuOk = tuRows.every(([got, want]) => got === want);
console.log(`Text tokens write {days until} and {countdown} as days and a clock, keep {{...}} literal and a bad date as typed: ${tuOk ? 'yes' : `NO ${JSON.stringify(tuRows.filter(([g, w]) => g !== w))}`}`);
if (!tuOk) process.exitCode = 1;

// A Newsletter's mailing list form address (newsletter-send-to.js): each service's field names, https:// only, empty is none;
// published, Sign Up posts the fields there in a hidden frame, and without an address nothing is sent.
const mc = 'https://x.us1.list-manage.com/subscribe/post?u=ab&id=cd';
const ltRows = [
  [listTarget(mc), { action: mc, names: { email: 'EMAIL', first: 'FNAME', last: 'LNAME' } }],
  [listTarget('https://buttondown.com/api/emails/embed-subscribe/agaro')?.names.email, 'email'],
  [listTarget('http://x.test'), { error: 'Use an address starting with https://' }],
  [listTarget('not an address'), { error: 'Use an address starting with https://' }],
  [listTarget(''), null],
];
const ltSent = standinHtml({ id: 'nl1', standin: 'newsletter', nlName: true, nlListUrl: mc }), ltNone = standinHtml({ id: 'nl2', standin: 'newsletter' });
const ltOk = ltRows.every(([got, want]) => JSON.stringify(got) === JSON.stringify(want))
  && ltSent.includes(' action="https://x.us1.list-manage.com/subscribe/post?u=ab&amp;id=cd" method="post" target="fe-nl-nl1"')
  && ['EMAIL', 'FNAME', 'LNAME'].every((n) => ltSent.includes(`name="${n}"`)) && ltSent.includes('<iframe name="fe-nl-nl1"') && ltSent.includes('f.submit()')
  && !/ action=| name=|<iframe|f\.submit/.test(ltNone);
console.log(`A Newsletter with a mailing list form address posts its fields there under the service's names: ${ltOk ? 'yes' : `NO ${JSON.stringify([ltRows.filter(([g, w]) => JSON.stringify(g) !== JSON.stringify(w)), ltSent])}`}`);
if (!ltOk) process.exitCode = 1;

// A Form's Send to (form-send-to.js): https:// only, Email as a mailto: of 'Label: value' lines, a hidden trap and a 2-second floor.
const fsPay = formPayload([['Name', 'Ada'], ['Name', 'Bo'], ['', 'x']]);
const fsRows = [
  [sendTargetOf({ sendTo: 'service', sendAddress: 'http://x.test' }), { error: 'Use an address starting with https://' }],
  [sendTargetOf({ sendTo: 'service', sendAddress: 'https://x.test/f/1' }), { action: 'https://x.test/f/1' }],
  [sendTargetOf({}), null],
  [mailtoBody('Contact', [['Name', 'Ada'], ['Email', 'a@x.io']], 'owner@example.com'), 'mailto:owner%40example.com?subject=Contact&body=Name%3A%20Ada%0AEmail%3A%20a%40x.io'],
  [sendTargetOf({ sendTo: 'email', sendEmail: ' owner@example.com ' }), { mailto: 'owner@example.com' }],
  [sendTargetOf({ sendTo: 'email' }), { error: 'Use an email address, like name@example.com' }],
  [sendTargetOf({ sendTo: 'email', sendEmail: 'owner at example' }), { error: 'Use an email address, like name@example.com' }],
  [formSendAttrs({ sendTo: 'email' }), ''],
  [restoreEmail(/data-send-to="([^"]*)"/.exec(formSendAttrs({ sendTo: 'email', sendEmail: 'owner@example.com' }))?.[1]), 'owner@example.com'],
  [formSendAttrs({ sendTo: 'email', sendEmail: 'owner@example.com' }).includes('owner@'), false],
  [[formStorageHtml({ sendTo: 'email' }), formStorageHtml({ sendTo: 'service', sendAddress: 'http://x.test' })].map((h) => h.includes('aria-invalid="true"')), [true, true]],
  [formStorageHtml({ sendTo: 'email', sendEmail: 'owner@example.com' }).includes('aria-invalid'), false],
  [['name="_gotcha"', 'tabindex="-1"', 'autocomplete="off"'].every((a) => trapHtml().includes(a)), true],
  [looksLikeBot({ trap: '', ms: 1200 }), true],
  [looksLikeBot({ trap: '', ms: 5000 }), false],
  [looksLikeBot({ trap: 'x', ms: 5000 }), true],
  [[fsPay.getAll('Name'), fsPay.get('Field')], [['Ada', 'Bo'], 'x']],
  [formSendAttrs({ sendTo: 'service', sendAddress: 'https://x.test/f/1' }), ' data-send="service" data-send-to="https://x.test/f/1"'],
  [formSendAttrs({ sendTo: 'service', sendAddress: 'http://x.test' }), ''],
];
const fsOk = fsRows.every(([got, want]) => JSON.stringify(got) === JSON.stringify(want));
console.log(`A Form's Send to: https:// only, a mailto: of its answers to the address set (none refused), and a trap and fill time that drop bots: ${fsOk ? 'yes' : `NO ${JSON.stringify(fsRows.filter(([g, w]) => JSON.stringify(g) !== JSON.stringify(w)))}`}`);
if (!fsOk) process.exitCode = 1;

// Email addresses on the published page (email-guard.js, ours): a mailto: href and an address in the text are written
// unreadable, the href's data gives the address back, code keeps it as typed, and the exported page holds none of it.
const egLink = guardEmails('<p><a href="mailto:ada@x.io?subject=Hi">ada@x.io</a></p>'), egText = guardEmails('<p>Write to ada@x.io</p>');
const egDemo = demoModel(), egSec = egDemo.sections[0];
egSec.blocks = [...egSec.blocks, { id: 'eg1', type: 'text', layout: egSec.blocks[0].layout, html: '<p>Mail <a href="mailto:ada@x.io">ada@x.io</a></p>' }];
const egPage = exportHtml(egDemo, '');
const egOk = !egLink.includes('ada@x.io') && !egLink.includes('mailto:') && restoreEmail(/data-fe-mail="([^"]*)"/.exec(egLink)?.[1]) === 'mailto:ada@x.io?subject=Hi'
  && !egText.includes('ada@x.io') && egText.includes('<span> [at] </span>') && guardEmails('<pre>ada@x.io</pre>') === '<pre>ada@x.io</pre>'
  && egPage.includes('data-fe-mail="') && !egPage.includes('ada@x.io') && !egPage.includes('mailto:ada');
console.log(`Email addresses are written unreadable on the published page and come back from their data: ${egOk ? 'yes' : `NO ${JSON.stringify([egLink, egText])}`}`);
if (!egOk) process.exitCode = 1;

// The Promotional Pop-up's discount code (promo-code.js): kept in capitals, other letters named; the pop-up shows it with a
// Copy code button, and with Email sign-up and 'Show code after sign-up' only inside the thank-you message.
const pcHtml = promoPopupHtml({ promoPopup: { on: true, title: 'Sale', code: 'SPRING20' } }, true);
const pcAfter = promoPopupHtml({ promoPopup: { on: true, title: 'Sale', code: 'SPRING20', action: 'email', codeAfterSignUp: true } }, true);
const pcThanks = pcAfter.match(/<div class="newsletter-form-submission-text"[\s\S]*?<\/form>/)?.[0] || '';
const pcRows = [
  [JSON.stringify(promoCodeOf({ code: ' spring-20 ' })), JSON.stringify({ code: 'SPRING-20' })],
  [JSON.stringify(promoCodeOf({ code: 'no way!' })), JSON.stringify({ error: 'Use letters, digits, - and _' })],
  [pcHtml.includes('SPRING20') && /<button[^>]*class="fe-promo-copy"[^>]*>Copy code<\/button>/.test(pcHtml), true],
  [pcAfter.split('SPRING20').length - 1 === 1 && pcThanks.includes('SPRING20') && pcThanks.includes('Copy code'), true],
];
const pcOk = pcRows.every(([got, want]) => got === want);
console.log(`A Promotional Pop-up's code shows with Copy code, after sign-up only inside the thank-you: ${pcOk ? 'yes' : `NO ${JSON.stringify(pcRows.filter(([g, w]) => g !== w))}`}`);
if (!pcOk) process.exitCode = 1;

// Reading time (page-stats.js): the page's words, pictures and links from the blocks shown on desktop, at 230 words a
// minute; with model.readingTime the published page has 'n min read' once, after its first heading, and without it none.
const rtDemo = demoModel(), rtLay = rtDemo.sections[0].blocks[0].layout, rtHidden = { ...structuredClone(rtLay), desktop: { ...structuredClone(rtLay.desktop), hidden: true } };
rtDemo.sections = [{ ...rtDemo.sections[0], blocks: [
  { id: 'rt1', type: 'text', layout: rtLay, html: `<h1>Reading time test</h1><p>${Array(457).fill('word').join(' ')}</p>` },
  { id: 'rt2', type: 'button', layout: rtLay, label: 'Go', href: '/a' },
  { id: 'rt3', type: 'image', layout: rtLay, src: 'https://example.com/a.jpg' },
  { id: 'rt4', type: 'image', layout: rtLay },
  { id: 'rt5', type: 'text', layout: rtHidden, html: `<p>${Array(100).fill('more').join(' ')}</p>` },
] }];
const rtOn = renderPage({ ...rtDemo, readingTime: true }), rtOff = renderPage(rtDemo);
const rtRows = [
  [JSON.stringify(readingStats(rtDemo)), JSON.stringify({ words: 461, minutes: 3, pictures: 1, links: 1 })],
  [statsLine({ words: 1240, minutes: 6, pictures: 8, links: 1 }), '1,240 words, 6 min read, 8 pictures, 1 link'],
  [rtOn.split('3 min read').length - 1, 1],
  [rtOn.includes('</h1><p class="sqsrte-small fe-read-time">3 min read</p>'), true],
  [/min read/.test(rtOff), false],
];
const rtOk = rtRows.every(([got, want]) => got === want);
console.log(`Reading time counts the shown words, pictures and links, and puts 'n min read' under the first heading when on: ${rtOk ? 'yes' : `NO ${JSON.stringify(rtRows.filter(([g, w]) => g !== w))}`}`);
if (!rtOk) process.exitCode = 1;

// A published Phone field's number fits its country (phone-check.js): digits only, a trunk 0 allowed where the place
// dials one, 6 to 15 for a place the table does not know; the page runs it with the form's own checks.
const phRows = [
  [phoneProblem('NO', '1234 567'), 'Phone should have 8 digits for Norway (+47).'],
  [phoneProblem('NO', '123 45 678'), ''],
  [phoneProblem('GB', '07700 900123'), ''],
  [phoneProblem('ZZ', '12345'), 'Phone should have 6 to 15 digits.'],
  [phoneProblem('NO', ''), ''],
  [FORM_ERRORS_SCRIPT.includes(PHONE_CHECK_SCRIPT), true],
];
const phOk = phRows.every(([got, want]) => got === want);
console.log(`A Phone number is checked against its country's digit count, and the page's form script runs it: ${phOk ? 'yes' : `NO ${JSON.stringify(phRows.filter(([g, w]) => g !== w))}`}`);
if (!phOk) process.exitCode = 1;

// Alt Text list (alt-list.js): every Image with a picture, the ones without alt text first and marked; a decorative one is not
// missing, one with no picture is left out; one alt box per row holding the alt text.
const altLay = (r) => ({ desktop: { area: [r, 1, r + 2, 6] } });
const altModel = { sections: [
  { id: 's1', name: 'Front', blocks: [{ id: 'door', type: 'image', src: 'door.png', alt: 'Door', layout: altLay(1) }, { id: 'none', type: 'image', alt: '', layout: altLay(4) }] },
  { id: 's2', name: 'Back', blocks: [{ id: 'a', type: 'image', src: 'a.png', layout: altLay(1) }, { id: 'deco', type: 'image', src: 'line.png', decorative: true, layout: altLay(4) }] },
] };
const altGot = altRows(altModel, () => ''), altHtml = altListHtml(altGot);
const altOk = [
  [altGot.map((r) => r.bid).join(), 'a,door,deco'],
  [altGot.map((r) => r.missing).join(), 'true,false,false'],
  [altGot[0].where, 'Back'],
  [(altHtml.match(/<input type="text"[^>]*data-alt-box/g) || []).length, altGot.length],
  [(/data-bid="door"[^]*?data-alt-box value="([^"]*)"/.exec(altHtml) || [])[1], 'Door'],
].every(([got, want]) => got === want);
console.log(`Alt Text list: the picture without alt text first and marked, a decorative one not, none without a picture, one alt box per row: ${altOk ? 'yes' : `NO ${JSON.stringify(altGot.map(({ src, ...r }) => r))}`}`);
if (!altOk) process.exitCode = 1;

// Sections list menu (outline-menu.js, ours): a row's entries in order, Move to Top left out on the first row, Move to
// Bottom on the last, Remove and both moves on the only section; seven menu items for a middle row, Remove last.
const omHtml = outlineMenuHtml(outlineMenuItems(1, 3, false)), omItems = omHtml.match(/<button[^>]*role="menuitem"[^>]*>[^<]*<\/button>/g) || [];
const omRows = [
  [outlineMenuItems(0, 3, false).join(), 'duplicate,rename,hide,copy-link,bottom,remove'],
  [outlineMenuItems(2, 3, true).join(), 'duplicate,rename,show,copy-link,top,remove'],
  [['remove', 'top', 'bottom'].some((id) => outlineMenuItems(0, 1, false).includes(id)), false],
  [omItems.length, 7],
  [/>Remove<\/button>$/.test(omItems.at(-1) || ''), true],
];
const omOk = omRows.every(([got, want]) => got === want);
console.log(`Sections list menu: a row's entries in order, the ones that cannot act left out, seven menu items with Remove last: ${omOk ? 'yes' : `NO ${JSON.stringify(omRows.filter(([g, w]) => g !== w))}`}`);
if (!omOk) process.exitCode = 1;

// page.html runs every page script exportPage writes (page-script-parity.js, ours): a script only the file runs left a
// published Product's + and - doing nothing. A script page.html neither runs nor replaces by name is listed.
const psGaps = pageScriptGaps(readFileSync(new URL('../app/src/render.js', import.meta.url), 'utf8'), readFileSync(new URL('../app/page.html', import.meta.url), 'utf8'));
const psRows = [
  [psGaps.join(), ''],
  [pageScriptGaps('${A_SCRIPT}${B_SCRIPT}', 'new Function(A_SCRIPT)()').join(), 'B_SCRIPT'],
  [pageScriptGaps('${EMAIL_GUARD_SCRIPT}', 'restoreEmails(document);').join(), ''],
  [pageScriptGaps('${NATIVE_CONTROLS_OFF_SCRIPT}', 'nativeControls(html)').join(), 'NATIVE_CONTROLS_OFF_SCRIPT'],
];
const psOk = psRows.every(([got, want]) => got === want);
console.log(`page.html runs every page script exportPage writes: ${psOk ? 'yes' : `NO ${JSON.stringify(psRows.filter(([g, w]) => g !== w))}`}`);
if (!psOk) process.exitCode = 1;

// Code changes (code-changes.js, ours): the Code Editor view's lines added, changed or taken out since it opened, the
// button's count, and Put back writing a changed line's old text in its place.
const ccList = lineChanges('a\nb\nc', 'a\nB\nc\nd'), ccCut = lineChanges('a\nb', 'a');
const ccRows = [
  [JSON.stringify(ccList), JSON.stringify([{ line: 2, kind: 'changed', old: 'b' }, { line: 4, kind: 'added' }])],
  [JSON.stringify(ccCut), JSON.stringify([{ line: 1, kind: 'removed', old: 'b' }])],
  [changesLabel(ccList), 'Changes 2'],
  [changesLabel([]), 'Changes'],
  [putBack('a\nB\nc\nd', ccList[0], 'a\nb\nc'), 'a\nb\nc\nd'],
  [putBack('a', ccCut[0], 'a\nb'), 'a\nb'],
  [JSON.stringify(lineChanges('x\ny', 'x\ny')), '[]'],
];
const ccOk = ccRows.every(([got, want]) => got === want);
console.log(`Code changes: a changed and an added line, lines taken out, the count, and Put back: ${ccOk ? 'yes' : `NO ${JSON.stringify(ccRows.filter(([g, w]) => g !== w))}`}`);
if (!ccOk) process.exitCode = 1;

// Markup in a value (ours): a page or styles file someone else made cannot put a tag into the page. Ids that would end an
// attribute or a style element refuse the file, site styles with '<', '>' or a stray '"' refuse it, and the values a
// page writes into attributes and style elements are escaped there, so a hand-made model in this browser cannot either.
const XSS = 'x"><img src=x onerror=alert(1)>', STYLE_XSS = '1</style><img src=x onerror=alert(1)>';
const withSec = (f) => { const m = demoModel(); f(m); return m; };
const xssSec = { ...demoModel().sections[0], divider: true, dividerColor: XSS, bgKind: 'Art', bgArt: { name: XSS, colors: [] } };
const xssRows = [
  [isPageModel(demoModel()), true],
  [isPageModel(withSec((m) => { m.sections[0].id = XSS; })), false],
  [isPageModel(withSec((m) => { m.sections[0].blocks[0].id = 'a</style><b>'; })), false],
  [isPageModel(withSec((m) => { m.footer = [{ ...m.sections[0], id: XSS }]; })), false],
  [isPageModel(withSec((m) => { m.siteStyles = { base: STYLE_XSS }; })), false],
  [isPageModel(withSec((m) => { m.siteStyles = { css: 'a > b { content: "x"; }', type: { heading: { family: '"Helvetica Neue", Arial, sans-serif' } } }; })), true],
  [!!readStylesFile(JSON.stringify({ kind: 'fluid-site-styles', version: 1, siteStyles: { colors: { accent: STYLE_XSS } } }), 10).note, true],
  [/<img src=x/.test(renderSection(xssSec, demoModel())), false],
  [/<\/style><img/.test(siteStylesHead({ base: STYLE_XSS })), false],
  [styleText('a{}</STYLE><b>'), 'a{}<\\/STYLE><b>'],
  [/<img src=x/.test(renderBlock({ id: 'xs', type: 'social', layout, iconBorder: XSS }, demoModel())), false],
  [/onerror/.test(richHtml('<p><img src=x onerror=alert(1)></p>')), false],
  [/onerror/.test(messageHtml('<p>Thanks<img src=x onerror=alert(1)></p>')), false],
  [richHtml('<p>a <strong>b</strong></p>'), '<p>a <strong>b</strong></p>'],
  // The bar's own Paragraph 1 and 3 classes and highlight style stay, each only as the bar writes it (BOX_OWN).
  [messageHtml(`<p class="sqsrte-large">a <mark style="${MARK_STYLE}">b</mark></p><p class="sqsrte-small">c</p>`), `<p class="sqsrte-large">a <mark style="${MARK_STYLE}">b</mark></p><p class="sqsrte-small">c</p>`],
  [messageHtml(`<p><mark style="${MARK_STYLE}" onmouseover="x()">b</mark></p>`), `<p><mark style="${MARK_STYLE}">b</mark></p>`],
  [messageHtml('<p><mark style="background: red; position: fixed; inset: 0">b</mark></p>'), '<p><mark>b</mark></p>'],
  [messageHtml(`<p><mark style="position: fixed" style="${MARK_STYLE}">b</mark></p>`), '<p><mark>b</mark></p>'],
  [messageHtml(`<p><mark style="${MARK_STYLE}&quot; onclick=&quot;x()">b</mark></p>`), '<p><mark>b</mark></p>'],
  [messageHtml(`<p style="${MARK_STYLE}" class="sqsrte-large-x">a</p><div class="sqsrte-large"><span style="${MARK_STYLE}">b</span></div>`), '<p>a</p><div><span>b</span></div>'],
  [/style=/.test(markdownHtml(`<mark style="${MARK_STYLE}">b</mark>`)) || /sqsrte/.test(markdownHtml('<p class="sqsrte-large">a</p>')), false],
];
// Author HTML on the canvas (raw-held.js): with liveView on, an HTML Code block, Embed code, a Video's embed code, a text
// block and a form's Post-Submit HTML are written escaped into an inert template, so the canvas never parses a handler;
// the published page and the export keep them as written, and so does Copy as HTML (block-copy-as.js).
const RAW = '<p>x</p><img src=x onerror=alert(1)>';
const rawBlocks = [{ type: 'code' }, { type: 'embed' }, { type: 'video' }, { type: 'text' }].map((b, i) => ({ id: `raw${i}`, layout, html: RAW, ...b }))
  .concat([{ id: 'raw4', layout, type: 'form', fields: [], post: { html: RAW } }]);
setLiveView('desktop');
const rawCanvas = rawBlocks.map((b) => renderBlock(b, demoModel())), rawCopied = copyAsHtml(rawBlocks.slice(0, 1), demoModel());
setLiveView(null);
const rawPublished = rawBlocks.map((b) => renderBlock(b, demoModel()));
xssRows.push(
  [rawCanvas.every((h) => !/<img src=x/.test(h) && /data-fe-raw="[^"]*&lt;img src=x onerror=alert\(1\)&gt;"/.test(h)), true],
  [rawPublished.every((h) => h.includes('<img src=x onerror=alert(1)>')), true],
  [rawCopied.includes('<img src=x onerror=alert(1)>'), true],
);
const xssOk = xssRows.every(([got, want]) => got === want);
console.log(`Markup in a value: files with it refused, attributes and style elements escaped: ${xssOk ? 'yes' : `NO ${JSON.stringify(xssRows.map(([g, w], i) => (g === w ? null : i)).filter((i) => i !== null))}`}`);
if (!xssOk) process.exitCode = 1;

if (total === 0) {
  console.error('Gate A: empty corpus fails');
  process.exitCode = 1;
} else if (pass !== total) process.exitCode = 1;
