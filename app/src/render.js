// Model to HTML and CSS. The CSS text follows the per-section <style> that
// Squarespace publishes for Fluid Engine sections, captured 2026-11-03.
// Runs in the browser and in Node.
import { embedPlayer } from './embed-players.js';
import { withParam } from './video-start.js';
import { cookieBannerHtml, cookieGated, gateFrames, COOKIE_BANNER_SCRIPT } from './cookie-banner.js';
import { promoPopupHtml } from './promo-popup.js';
import { infoBarHtml } from './info-bar.js';
import { backToTopHtml, BACK_TO_TOP_SCRIPT } from './back-to-top.js';
import { announcementHtml, ANNOUNCEMENT_SCRIPT } from './announcement-bar.js';
import { soundcloudHtml } from './soundcloud-block.js';
import { siteStylesHead } from './site-style-packs.js';
import { styleText } from './custom-css.js';
import { NOSCRIPT_HEAD, nativeControls, NATIVE_CONTROLS_OFF_SCRIPT } from './noscript.js';
import { withInjection } from './code-injection.js';
import { shapeById } from './shapes.js';
import { gradientCss, gradientSvg } from './shape-gradient.js';
import { gradientBgHtml } from './section-bg-gradient.js';
import { patternBgHtml } from './section-bg-pattern.js';
import { shadowCss } from './shadow-rows.js';
import { markdownHtml, markdownParts, richSafe, safeUrl, unwrapUnsafeLinks } from './markdown.js';
import { GLYPHS, IN_PLACE, socialKind, socialLinkLabel, socialUrl, trimAddress } from './social-networks.js';
import { socialNameHtml, socialNamesLook } from './social-names.js';
import { formSendAttrs, formSendHtml } from './form-send-to.js';
import { bindPhonePrefix, formFieldHtml, formLightboxHtml, formPostHtml, formRedirectAttr, formSubmitJs, formView, FIELD_PURPOSE, otherFieldIds, purposeAttr, phoneAlign, phoneStyle } from './form-fields.js';
import { imageShapeById } from './image-shapes.js';
import { effectData, IMAGE_EFFECT_SCRIPT } from './image-effects.js';
import { lensAttrs } from './image-magnify.js';
import { hotspotsHtml } from './image-hotspots.js';
import { hotListHtml } from './hotspots-list.js';
import { compareHtml } from './image-compare.js';
import { posterHtml } from './image-layout-poster.js'; // the Poster layout's Title, Subtitle and Button
import { tintOnload, tintStyle, withTint } from './image-tint.js';
import { ASPECTS, galleryOf, chartOf, CHART_PALETTES } from './dialogs.js';
import { fullNumber, tickLabels } from './chart-numbers.js';
import { withUnit, unitHtml, unitAttributes } from './chart-units.js';
import { valueMarks } from './chart-values.js';
import { axisTitleBox, axisTitlesOf, axisTitlesSaid, axisTitlesSvg } from './chart-axis-titles.js';
import { barLabels, barSlot } from './chart-labels.js';
import { axisRange, axisTicks, barAxis, barTiltsWith, hasAxisRange } from './chart-y-range.js';
import { goalOf, axisWithGoal, goalLineSvg, goalDescription, darkestOf } from './chart-goal.js';
import { seriesColor } from './chart-colors.js';
import { tileOf, tileHtml } from './standin-tiles.js';
import { MARQUEE_SCRIPT } from './marquee.js';
import { MAP_PAN_SCRIPT, placeMap } from './map-pan.js';
import { mapNameAttrs, mapPinHtml } from './map-place.js';
import { htmlLangAttrs, pageLang, seoHeadHtml } from './page-seo.js';
import { zoneLine } from './form-timezone.js';
import { pageSeoTitle } from './page-seo-title.js';
import { decodeHtmlEntities } from './html-entities.js';
import { pageSchemaHtml } from './page-schema.js';
import { LIGHTBOX_SCRIPT } from './lightbox.js';
import { LIGHTBOX_GALLERY_SCRIPT } from './lightbox-gallery.js';
import { VIDEO_VIEW_SCRIPT } from './video-view.js';
import { VIDEO_SEEK_SCRIPT } from './video-seek.js';
import { trimAttrs } from './video-trim.js';
import { videoTrimBounds } from './video-trim-bounds.js';
import { speedAttr } from './video-start-speed.js';
import { labelWithIcon } from './button-icon.js';
import { VIDEO_RESUME_SCRIPT } from './video-resume.js';
import { soloVideos } from './video-solo.js';
import { videoKey } from './video-keys.js';
import { CHART_LEGEND_SCRIPT } from './chart-legend.js';
import { linePath, areaPath } from './chart-line-style.js';
import { CHART_KEYS_SCRIPT } from './chart-keys.js';
import { CHART_MOTION_SCRIPT } from './chart-motion.js';
import { appearAttr, QUOTE_APPEAR_SCRIPT } from './quote-appear.js';
import { countUpAttr, COUNT_UP_SCRIPT } from './count-up.js';
import { guardEmails, guardEmailText, EMAIL_GUARD_SCRIPT } from './email-guard.js';
import { quoteStyleAttrs } from './quote-style.js';
import { quoteShareHtml, QUOTE_SHARE_SCRIPT } from './quote-share.js';
import { shareBarHtml, SOCIAL_SHARE_SCRIPT } from './social-share.js';
import { pieSlices } from './pie-slices.js';
import { BG_VIDEO_SCRIPT } from './bg-video.js';
import { linkedBgHtml } from './section-bg-video-link.js';
import { slidesBgHtml, BG_SLIDES_SCRIPT } from './section-bg-slides.js';
import { kenBurnsCss, zoomOn, BG_ZOOM_SCRIPT } from './section-bg-kenburns.js';
import { fixedStyle } from './section-bg-fixed.js';
import { IMAGE_EFFECT_PAUSE_SCRIPT } from './image-effect-pause.js';
import { darkModeScript } from './ss-dark-mode.js';
import { bgFocalStyle, bgOverlayHtml } from './section-bg-look.js';
import { footerSectionsHtml } from './site-footer.js';
import { pagerLinks, pagerHtml } from './page-pager.js';
import { exportPageFiles, rewriteExportPageLinks } from './export-page-links.js';
import { fileName } from './page-file.js';
import { CODE_COPY_SCRIPT } from './code-copy.js';
import { parseCopy } from './link-copy.js';
import { MD_TABLE_SORT_SCRIPT } from './md-table-sort.js';
import { labelCells } from './table-cards.js';
import { TABLE_COPY_SCRIPT } from './table-copy.js';
import { PAGE_A11Y_SCRIPT } from './page-a11y.js';
import { MENU_TABS_SCRIPT } from './menu-tabs.js';
import { HEADER_MENU_SCRIPT } from './header-menu.js';
import { headerFixedAttr, headerFixedCss, HEADER_FIXED_SCRIPT } from './header-fixed.js';
import { HEADER_FIT_SCRIPT } from './header-fit.js';
import { SUMMARY_SCRIPT } from './summary-tile.js';
import { SCALED_TEXT_SCRIPT } from './scaled-text.js';
import { SEARCH_FIND_SCRIPT } from './search-find.js';
import { QUOTE_LINK_SCRIPT } from './quote-link.js';
import { SEARCH_PREVIEW_SCRIPT } from './search-preview.js';
import { ARCHIVE_PICKER_SCRIPT } from './archive-tile.js';
import { PRODUCT_BUY_SCRIPT } from './product-buy.js';
import { AUDIO_SCRIPT } from './audio-block.js';
import { FORM_ERRORS_SCRIPT } from './form-errors.js';
import { FORM_POPUP_LINK_SCRIPT } from './form-popup-link.js';
import { bindFormDraft } from './form-draft.js';
import { bindResumePlace } from './resume-place.js';
import { MOTION_SCRIPT } from './animations.js';
import { SITE_ANIM_SCRIPT, siteAnimStyle, siteAnimAttr } from './site-anim.js';
import { scheduleAttrs, shownAt, SCHEDULE_SCRIPT } from './block-schedule.js';
import { ACCORDION_MOTION_SCRIPT } from './accordion-motion.js';
import { newTabLinks } from './new-tab-links.js';
import { stillOf } from './embed-still.js';
import { fitFrames } from './embed-fit.js';
import { heldHtml } from './raw-held.js';
import { captionAttrs, captionHtml } from './block-caption.js';
import { pageIconHtml } from './page-icon.js';
import { REL_ME } from './share-tags.js'; // a Mastodon, Bluesky or GitHub icon is rel="me"
import { visibleSections } from './section-hide.js';
import { viewHideClass } from './section-view-hide.js';
import { newsletterFormTag, newsletterPostHtml } from './newsletter-post.js';
import { listNames } from './newsletter-send-to.js';
import { columnsCss } from './text-columns.js';
import { dropCapCss } from './drop-cap.js';
import { readMoreHtml, READ_MORE_SCRIPT } from './text-readmore.js';
import { fillTokens, tokenCtx, TOKEN_SCRIPT } from './text-tokens.js';
import { calloutHtml } from './text-callout.js';
import { listMarkerCss } from './list-markers.js';
import { LISTEN_SCRIPT } from './page-listen.js';
import { withReadingLine } from './page-stats.js';
import { lineHtml } from './line-style.js';

export const COLS = { mobile: 8, desktop: 24 };
// Column lines: 1 is the left edge of the left gutter track,
// COLS + 3 is the right edge of the right gutter track.
export const LAST_LINE = { mobile: COLS.mobile + 3, desktop: COLS.desktop + 3 };

const f1 = (n) => Number(n).toFixed(1);
const areaText = (a) => a.join('/');

// A form with Lightbox on in one view only draws both, and each view hides the one it doesn't show.
const formBody = (b, form, title) => {
  const d = formView(b).lightbox, m = formView(b, 'mobile').lightbox;
  if (d === m) return d ? formLightboxHtml(b, form, title) : form;
  return `<div class="form-views form-views--${d ? 'desktop' : 'phone'}-lightbox">${formLightboxHtml(b, otherFieldIds(form), title)}${form}</div>`;
};
export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Sticky blocks, desktop only in all 278 captured sections, but Pin works in Mobile View too
// (parity/findings/PIN.json phones): that pin goes in the base rule. Three forms seen. The offset
// keeps the unit it was typed with.
export function stickyCss(st) {
  if (!st) return '';
  const o = `${st.offset}${st.unit || 'px'}`;
  if (st.anchor === 'top') return `position: sticky; top: calc(${o} + var(--header-fixed-top-offset, 0px));`;
  if (st.anchor === 'center') return `position: sticky; top: calc(50% + ${o} + (var(--header-fixed-top-offset, 0px) / 2) - (var(--block-height, 0px) / 2));`;
  if (st.anchor === 'bottom') return `position: sticky; bottom: ${o};`;
  throw new Error(`unknown sticky anchor ${st.anchor}`);
}

// A phone pin sits in the base rule, so the desktop rule has to undo what would leak.
function stickyReset(m, d) {
  if (!m) return '';
  if (!d) return 'position: relative; top: auto; bottom: auto;';
  if (m.anchor === 'bottom' && d.anchor !== 'bottom') return 'bottom: auto;';
  if (m.anchor !== 'bottom' && d.anchor === 'bottom') return 'top: auto;';
  return '';
}

// Column gap sets the gutter and cell width; row gap can differ.
export function sectionGridCss(s) {
  const id = s.id;
  const g = f1(s.gap);
  const rg = f1(s.rowGap ?? s.gap);
  return `
.fe-${id} {
  --grid-gutter: calc(var(--sqs-mobile-site-gutter, 6vw) - ${g}px);
  --cell-max-width: calc( ( var(--sqs-site-max-width, 1500px) - (${g}px * (8 - 1)) ) / 8 );

  display: grid;
  position: relative;
  grid-area: 1/1/-1/-1;
  grid-template-rows: repeat(${s.rows.mobile},minmax(24px, auto));
  grid-template-columns:
    minmax(var(--grid-gutter), 1fr)
    repeat(8, minmax(0, var(--cell-max-width)))
    minmax(var(--grid-gutter), 1fr);
  row-gap: ${rg}px;
  column-gap: ${g}px;
  overflow-x: hidden;
  overflow-x: clip;
}

@media (min-width: 768px) {
  .background-width--inset .fe-${id} {
    --inset-padding: calc(var(--sqs-site-gutter) * 2);
  }

  .fe-${id} {
    --grid-gutter: calc(var(--sqs-site-gutter, 4vw) - ${g}px);
    --cell-max-width: calc( ( var(--sqs-site-max-width, 1500px) - (${g}px * (24 - 1)) ) / 24 );
    --inset-padding: 0vw;

    --row-height-scaling-factor: 0.0215;
    --container-width: min(var(--sqs-site-max-width, 1500px), calc(100vw - var(--sqs-site-gutter, 4vw) * 2 - var(--inset-padding) ));

    grid-template-rows: repeat(${s.rows.desktop},minmax(calc(var(--container-width) * var(--row-height-scaling-factor)), auto));
    grid-template-columns:
      minmax(var(--grid-gutter), 1fr)
      repeat(24, minmax(0, var(--cell-max-width)))
      minmax(var(--grid-gutter), 1fr);
  }
}
`;
}

// Hide on desktop or mobile (L5, parity/findings/UNBUILT.json): the oracle takes the block out of
// that layout and the editor shows it at opacity 0; ours adds display: none for that layout.
function hiddenCss(b) {
  const id = b.id;
  return (b.layout.mobile.hidden ? `\n  @media (max-width: 767px) { .fe-block-${id} { display: none; } }` : '')
    + (b.layout.desktop.hidden ? `\n  @media (min-width: 768px) { .fe-block-${id} { display: none; } }` : '');
}

export function blockCss(b) {
  return blockLayoutCss(b) + hiddenCss(b);
}
function blockLayoutCss(b) {
  const id = b.id;
  const m = b.layout.mobile;
  const d = b.layout.desktop;
  return `
  .fe-block-${id} {
    grid-area: ${areaText(m.area)};
    z-index: ${m.z};${m.sticky ? `\n    ${stickyCss(m.sticky)}` : ''}

    @media (max-width: 767px) {
    }
  }

  .fe-block-${id} .sqs-block {
    justify-content: ${m.justify};
  }

  .fe-block-${id} .sqs-block-alignment-wrapper {
    align-items: ${m.align};
  }

  @media (min-width: 768px) {
    .fe-block-${id} {
      grid-area: ${areaText(d.area)};
      z-index: ${d.z};
      ${stickyCss(d.sticky)}${m.sticky ? `\n      ${stickyReset(m.sticky, d.sticky)}` : ''}
    }

    .fe-block-${id} .sqs-block {
      justify-content: ${d.justify};
    }

    .fe-block-${id} .sqs-block-alignment-wrapper {
      align-items: ${d.align};
    }
  }
`;
}

export function sectionCss(s) {
  return sectionGridCss(s) + '\n' + s.blocks.map(blockCss).join('') + kenBurnsCss(s) + fixedStyle(s); // Slow Zoom (section-bg-kenburns.js), Fixed (section-bg-fixed.js)
}

// The player address of a YouTube or Vimeo link, or null for any other link: the Embed block's
// Custom thumbnail works for these alone ('Only available for embedded videos.').
export function embedVideo(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^(www\.|m\.)/, ''), path = u.pathname.split('/').filter(Boolean);
  const yt = (id) => (/^[\w-]{6,}$/.test(id || '') ? `https://www.youtube-nocookie.com/embed/${id}` : null);
  if (host === 'youtu.be') return yt(path[0]);
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [route, id] = path;
    if (route === 'embed' && (id === 'videoseries' || id === 'live_stream')) {
      const key = id === 'videoseries' ? 'list' : 'channel';
      const value = u.searchParams.get(key);
      return /^[\w-]+$/.test(value || '') ? `${yt(id)}?${key}=${value}` : null;
    }
    if (route === 'watch' || !route) return yt(u.searchParams.get('v'));
    return ['embed', 'shorts', 'live', 'v'].includes(route) ? yt(id) : null;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    // The video is the number after /video/ (player.vimeo.com/video/1, vimeo.com/album/2/video/1, vimeo.com/showcase/3/video/1),
    // else the first number in the path. A showcase with no video is its own playlist (embed-players.js).
    const v = path.indexOf('video'), num = (x) => /^\d+$/.test(x || '');
    const i = v >= 0 && num(path[v + 1]) ? v + 1 : host === 'vimeo.com' && path[0] === 'showcase' ? -1 : path.findIndex(num);
    if (i < 0) return null;
    // An unlisted video plays only with its key, vimeo.com/1/<key> or ?h=<key>: the player takes it as ?h=.
    const key = [u.searchParams.get('h'), path[i + 1]].find((x) => /^[\da-f]{6,}$/i.test(x || ''));
    return `https://player.vimeo.com/video/${path[i]}${key ? `?h=${key}` : ''}`;
  }
  return null;
}

// A script in a code or embed block doesn't run while editing: a note stands in its place, under a
// status box. Handlers stay, as they do on the oracle (CAP-T10MD2.json). Both show in the editor only:
// with liveView off (page.html, Export) the script stays and runs.
const SCRIPT_NOTE = '<div class="removed-script">Script Disabled</div>';
const SCRIPT_STATUS = `<div class="sqs-blockStatus"><div class="sqs-blockStatus-box"><div class="sqs-blockStatus-box-title">Embedded Scripts</div><div class="sqs-blockStatus-box-message">This block contains embedded scripts. Embedded scripts are disabled while you're logged in and editing your site.</div><div class="sqs-blockStatus-box-button" role="button">Preview in safe mode</div></div></div>`;
// A '<script' with an earlier '<script' and no '>' between them never starts a match: the earlier one, tried first, reads
// on to the same '>' (or to the end) and takes this one in. The lookbehind skips it at once, reading back only to the
// nearest earlier '<script'; before it, each read on to the text's end, so 80,000 unclosed '<script ' took about 18 s.
// Same matches, index and text; no groups, as before.
function withoutScripts(html) {
  if (!liveView) return html;
  let found = false;
  const out = String(html).replace(/<script\b(?<!<script\b[^>]*?<script)[^>]*>[\s\S]*?(?:<\/script\s*>|$)/gi, () => { found = true; return SCRIPT_NOTE; });
  return found ? SCRIPT_STATUS + out : out;
}
// IDs reserved by the page's sections and footer sections.
const sectionAnchors = (model) => new Set([...(model?.sections || []), ...(model?.footer || [])].map((s) => s.anchor).filter(Boolean));
// What a code block shows (parity/findings/CODEEMBED.json): HTML as it is, Markdown read
// (app/src/markdown.js), and with Display Source Code the text in <pre class="source-code">, which
// CSS, JavaScript and Plain Text always use.
function codeOutput(b, model) {
  const mode = b.codeMode || 'html';
  if (b.showSource || (mode !== 'html' && mode !== 'markdown')) return `<pre class="source-code">${escapeHtml(b.html)}</pre>`;
  if (mode !== 'markdown') return held(fitFrames(withoutScripts(b.html)));
  let found = false;
  const parts = markdownParts(b.html, { scriptNote: SCRIPT_NOTE, onScript: () => { found = true; }, takenIds: sectionAnchors(model) });
  return (found ? SCRIPT_STATUS : '') + parts.join('');
}

// Accordion block (T12, parity/findings/ACCORDION.json): the oracle's list. Icon size S 14, M 24,
// L 30; line S 1, M 3, L 6; row padding S 15, M 30, L 50. One item is open while its panel view is.
export const ACCORDION_ICON = { S: 14, M: 24, L: 30 };
export const ACCORDION_LINE = { S: 1, M: 3, L: 6 };
export const ACCORDION_PAD = { S: 15, M: 30, L: 50 };
export const ACCORDION_DESCRIPTION = 'Description text goes here';
// Title and Description styles, widths and dividers (parity/findings/ACCORDIONSTYLES.json). A custom
// value is a number, or four numbers for padding.
export const ACCORDION_STYLES = { h1: 'Heading 1', h2: 'Heading 2', h3: 'Heading 3', h4: 'Heading 4', p1: 'Paragraph 1', p2: 'Paragraph 2', p3: 'Paragraph 3' };
const ACCORDION_TAG = { h1: ['h1', ''], h2: ['h2', ''], h3: ['h3', ''], h4: ['h4', ''], p1: ['p', ' sqsrte-large'], p2: ['p', ''], p3: ['p', ' sqsrte-small'] };
export const ACCORDION_WIDTH = { S: 40, M: 70, L: 100 };
const px4 = (v) => v.map((n) => `${n}px`).join(' ');
function accordionHtml(b, anchors) {
  const flag = (v) => (v ? 'true' : 'false');
  const on = b.dividers !== false;
  const [tag, titleCls] = ACCORDION_TAG[b.titleStyle || 'h4'];
  const descCls = ACCORDION_TAG[b.descStyle || 'p2'][1];
  const icon = b.icon === 'arrow' ? '<div class="arrow-container"><div class="arrow"></div></div>' : '<div class="plus"><div class="plus__horizontal-line"></div><div class="plus__vertical-line"></div></div>';
  const items = (b.items || []).map((it, n) => {
    let id = `${b.id}-${n + 1}`;
    // Adjusted IDs end in a non-number, keeping the other items' numbered IDs available.
    while (anchors.has(`button-${id}`) || anchors.has(`dropdown-${id}`)) id += '-item';
    id = escapeHtml(id);
    const top = n === 0 ? '<div data-sqsp-accordion-block-divider="" class="accordion-divider accordion-divider--top" aria-hidden="true"></div>' : '';
    const open = n === 0 && b.expandFirst;
    return `<li class="accordion-item"${open ? ' data-is-open="true"' : ''}>${top}<${tag} class="accordion-item__title-wrapper${titleCls}" data-sqsp-accordion-block-item-title=""><button id="button-${id}" class="accordion-item__click-target" aria-expanded="${flag(open)}" aria-controls="dropdown-${id}"><span class="accordion-item__title">${escapeHtml(it.title)}</span><div class="accordion-icon-container" aria-hidden="true">${icon}</div></button></${tag}><div class="accordion-item__dropdown" id="dropdown-${id}" role="region" aria-labelledby="button-${id}"><div class="accordion-item__description${descCls}" data-sqsp-accordion-block-item-description="">${escapeHtml(it.description ?? '')}</div></div><div data-sqsp-accordion-block-divider="" class="accordion-divider" aria-hidden="true"></div></li>`;
  }).join('');
  const row = Array.isArray(b.rowPadding) ? b.rowPadding : [ACCORDION_PAD[b.rowPadding || 'M'], 0, ACCORDION_PAD[b.rowPadding || 'M'], 0];
  const dPad = Array.isArray(b.descPad) ? b.descPad : [0, 0, ACCORDION_PAD[b.descPad || 'M'], 0];
  const width = b.descWidth === 'S' ? '300px' : typeof b.descWidth === 'number' ? `max(300px, ${b.descWidth}%)` : `${ACCORDION_WIDTH[b.descWidth || 'M']}%`;
  const style = `--accordion-icon:${ACCORDION_ICON[b.iconSize] ?? (b.iconSize || 14)}px;--accordion-line:${ACCORDION_LINE[b.iconThickness] ?? (b.iconThickness || 1)}px;--accordion-pad:${px4(row)};--accordion-desc-pad:${px4(dPad)};--accordion-desc-width:${width};--accordion-divider:${ACCORDION_LINE[b.dividerSize] ?? (b.dividerSize ?? 1)}px;--accordion-divider-opacity:${b.dividerOpacity ?? 1}`;
  return `<ul class="accordion-items-container" style="${escapeHtml(style)}" data-should-allow-multiple-open-items="${flag(b.multiple)}" data-is-divider-enabled="${flag(on)}" data-is-first-divider-visible="${flag(b.showFirst !== false)}" data-is-last-divider-visible="${flag(b.showLast !== false)}" data-is-expanded-first-item="${flag(b.expandFirst)}" data-accordion-title-alignment="${escapeHtml(b.titleAlign || 'left')}" data-accordion-description-alignment="${escapeHtml(b.descAlign || 'left')}" data-accordion-description-placement="${escapeHtml(b.descPlace || 'left')}" data-accordion-icon-placement="${b.iconLeft ? 'left' : 'right'}">${items}</ul>`;
}

// Social links (T11.json): one list for the whole site, each block chooses how it looks. Glyphs
// are our own drawings, 24 across, placed in a box of 64 so they are 30 across it (0.47).
// The labels are the oracle's for rows nobody touched; Display Social Icon rewrites one to the named form (T11.json).
// A '<net>-unauth' label is the oracle's class name, not words: a link reads its service's name instead (scout 9), so a
// screen reader says 'Instagram (opens in a new tab)'. The class stays.
const socialAria = (l, k) => (!l.aria || /-unauth$/.test(l.aria) ? k.aria : l.aria);
export const DEFAULT_SOCIAL = [{ url: 'http://instagram.com/squarespace', aria: 'instagram-unauth' }, { url: 'http://facebook.com/squarespace', aria: 'facebook-unauth' }, { url: 'http://twitter.com/squarespace', aria: 'twitter-unauth' }];
export const SOCIAL_SIZES = { XS: ['extra-small', 16, 10, 24, 6], S: ['small', 20, 12, 28, 8], M: ['medium', 24, 14, 32, 8], L: ['large', 28, 16, 36, 10], XL: ['extra-large', 32, 18, 48, 12] };
export const SOCIAL_STYLES = { Knockout: 'knockout', Outline: 'border', Solid: 'solid' };
// A stored href the published page may write: a scheme safeUrl refuses, such as javascript:, becomes none.
export const safeHref = (u) => (u && safeUrl(String(u)) ? String(u) : '');
// Several addresses pasted at once into Add Social Link: split on line breaks, commas and spaces, in order.
// A bare domain is kept with https:// (socialUrl). A piece with no address socialUrl knows stays whole, so 'not a
// link' is left as one piece, not three. A refused scheme (javascript:, data:, vbscript:) keeps the rest of its word:
// its commas are its own, so data:text/html,evil.com is one refused piece, never a link to evil.com.
// A refused piece's last commas are cut by a walk back from its end: /,+$/ was retried by V8 at every comma of a run that
// does not end the piece, and read on to the run's end each time, so 'javascript:' then 40,000 commas and an x took
// about 0.6 s, the square of the run.
const noEndCommas = (s) => { let e = s.length; while (e && s.charCodeAt(e - 1) === 44) e--; return s.slice(0, e); };
export function splitSocialLinks(text) {
  const urls = [], left = [];
  const read = (w) => socialUrl(trimAddress(w)); // a word's marks are not part of its address (trimAddress)
  const refused = (p) => !safeUrl(p) && !read(p); // example.com:8080 reads as a scheme to safeUrl, but is a host
  for (const line of String(text).split(/[\r\n]+/)) {
    let words = [];
    const piece = () => {
      if (!words.length) return;
      if (!words.some(read)) left.push(words.join(' '));
      else for (const w of words) { const u = read(w); if (u) urls.push(u); else left.push(w); }
      words = [];
    };
    for (const word of line.trim().split(/\s+/).filter(Boolean)) {
      const parts = word.split(',');
      for (let i = 0; i < parts.length; i++) {
        if (i) piece();
        if (refused(parts[i])) { words.push(noEndCommas(parts.slice(i).join(','))); if (/,$/.test(word)) piece(); break; }
        if (parts[i]) words.push(parts[i]);
      }
    }
    piece();
  }
  return { urls, left };
}
export { GLYPHS, NETWORKS, socialKind, socialLinkLabel, socialUrl, trimAddress } from './social-networks.js';
export const socialGlyph = (net, size = 20) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="${GLYPHS[net]}"/></svg>`;
// On a phone a block follows the desktop until a row is pressed there, then keeps that row's value
// (T11.json, phone). The classes stay the desktop's, so the phone's values go in variables and attributes.
export const socialLook = (b, phone) => (phone && b.socialMobile ? { ...b, ...b.socialMobile } : b);
export function socialHtml(b, model) {
  const style = b.iconBorder ? b.iconStyle || 'knockout' : 'regular';
  const [word, none, gap, boxed, boxedGap] = SOCIAL_SIZES[b.iconSize || 'S'];
  const m = socialLook(b, true), mStyle = m.iconBorder ? m.iconStyle || 'knockout' : 'regular';
  const [, mNone, mGap, mBoxed, mBoxedGap] = SOCIAL_SIZES[m.iconSize || 'S'];
  const phoneVars = b.socialMobile ? `;--si-size-m:${m.iconBorder ? mBoxed : mNone}px;--si-gap-m:${m.iconBorder ? mBoxedGap : mGap}px;--si-thick-m:${m.iconThick ?? 2}px` : '';
  const share = b.socialMode === 'share', names = share ? { on: false, cls: '', vars: '', attrs: '' } : socialNamesLook(b, m); // Share this page (social-share.js)
  const phoneAttrs = b.socialMobile ? ` data-m-style="${escapeHtml(mStyle)}" data-m-shape="${escapeHtml(m.iconBorder || 'none')}" data-m-align="${escapeHtml(m.align || 'left')}"` : '';
  const vars = `--si-size:${b.iconBorder ? boxed : none}px;--si-gap:${b.iconBorder ? boxedGap : gap}px${style === 'border' ? `;--si-thick:${b.iconThick ?? 2}px` : ''}${phoneVars}${names.vars}`;
  const icon = (d, i) => {
    const glyph = `<path fill-rule="evenodd" transform="translate(17 17) scale(1.25)" d="${d}"/>`;
    const art = (st, tag = '') => (st === 'knockout'
      ? `<mask id="si-${b.id}-${i}${tag}"><rect width="64" height="64" fill="#fff"/><g fill="#000">${glyph}</g></mask><rect class="sqs-use--mask" width="64" height="64" mask="url(#si-${b.id}-${i}${tag})"/>`
      : `<g class="sqs-use--icon">${glyph}</g>`);
    // Knockout draws differently, so a phone that differs from the desktop on it carries its own picture.
    const twoArts = (style === 'knockout') !== (mStyle === 'knockout');
    return twoArts ? `<svg class="sqs-svg-icon--social si-desk" viewBox="0 0 64 64">${art(style)}</svg><svg class="sqs-svg-icon--social si-phone" viewBox="0 0 64 64">${art(mStyle, '-m')}</svg>` : `<svg class="sqs-svg-icon--social" viewBox="0 0 64 64">${art(style)}</svg>`;
  };
  const links = share ? shareBarHtml(b, icon, !!liveView) : (model?.socialLinks || DEFAULT_SOCIAL).filter((l) => !l.hidden).map((l, i) => {
    const k = socialLinkLabel(l.url) || { net: 'url', aria: 'URL' }, svgs = icon(GLYPHS[k.net], i);
    // A refused or empty address keeps its icon but links nowhere, rather than to the page itself.
    // Email and phone links open in place; a Mastodon, Bluesky or GitHub profile is rel="me" (share-tags.js).
    const href = safeHref(l.url), to = href ? ` href="${escapeHtml(href)}"${IN_PLACE.has(k.net) ? '' : ` target="_blank" rel="${REL_ME.has(k.net) && /^https?:/i.test(href) ? 'me ' : ''}noopener noreferrer"`}` : '';
    // With Show Names the link holds the icon's box and the name, so a press on the words opens the profile too.
    if (names.on) return `<a class="si-named"${to} aria-label="${escapeHtml(socialAria(l, k))}"><div class="sqs-svg-icon--wrapper ${k.net}-unauth"><div>${svgs}</div></div>${socialNameHtml(l)}</a>`;
    return `<a class="sqs-svg-icon--wrapper ${k.net}-unauth"${to} aria-label="${escapeHtml(socialAria(l, k))}"><div>${svgs}</div></a>`;
  }).join('');
  return `<div class="sqs-block socialaccountlinks-v2-block sqs-block-socialaccountlinks-v2" id="block-${b.id}"><div class="sqs-block-content"><div class="sqs-svg-icon--outer social-icon-alignment-${escapeHtml(b.align || 'left')} social-icons-color-black social-icons-size-${word}${b.iconBorder ? ` social-icons-shape-${escapeHtml(b.iconBorder)}` : ''} social-icons-style-${escapeHtml(style)}${names.cls}"${phoneAttrs}${names.attrs} style="${escapeHtml(vars)}"><nav class="sqs-svg-icon--list" aria-label="${share ? 'Share this page' : 'Social links'}">${links}</nav></div></div></div>`;
}

// Map (T11.json): the block's values are the oracle's; the map itself is our own drawing, as the
// tiles and the address lookup are a hosted service. The Zoom field reads a ladder over map zooms 0 to 22.
export const MAP_STYLES = [['Original', 1], ['Grayscale', 2], ['Satellite', 3], ['Dark', 5], ['Light', 4], ['Blue', 6]];
export const MAP_ZOOMS = [0, 0.01, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.2, 1.4, 1.6, 1.8, 2, 3, 4, 5, 6, 7];
// Our own palettes: land, water, park, hill, road, ink.
export const MAP_PALETTES = { 1: ['#f2efe6', '#a6d3ea', '#c8e3b4', '#d7cdb2', '#fff', '#444'], 2: ['#f8f8f8', '#6e6e6e', '#e4e4e4', '#cfcfcf', '#d0d0d0', '#333'], 3: ['#4d5a3c', '#16302f', '#33482d', '#6a6647', '#a59a7c', '#fff'], 4: ['#fbfbfb', '#ececec', '#f3f3f3', '#e6e6e6', '#f0f0f0', '#8a8a8a'], 5: ['#2a2a2a', '#121212', '#333', '#3d3d3d', '#3f3f3f', '#bbb'], 6: ['#f7f9fb', '#c6dff0', '#e8f0f5', '#dbe6ed', '#fff', '#54687a'] };
export const mapVars = (style) => ['land', 'water', 'park', 'hill', 'road', 'ink'].map((k, i) => `--m-${k}:${MAP_PALETTES[style][i]}`).join(';');
// Chart (CAP-ROWSCHART.json, CAP-T12CHARTLOOK.json): a title above (the page's h2), the picture 15 below it, the legend
// under the picture and the caption 15 under that. The picture is our own drawing of the data, in the palette's colours
// (the oracle draws on a canvas, so its marks aren't read; a flipped chart's bars take the palette in row order, read with
// three series in CAP-T12CHARTSERIES.json flip3).
function chartHtml(b, lang = 'en') {
  // A series added from the + (CAP-T12CHARTCELLS3.json) is drawn beside the first: bars side by side in each label's band, a
  // line each, a legend item each, in the palette's order (the oracle's canvas marks aren't read; inferred from its picture).
  const c = chartOf(b), pal = CHART_PALETTES[c.palette], names = c.data[0].slice(1), ns = Math.max(1, names.length);
  const cellNum = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const all = c.data.slice(1).map((r) => Array.from({ length: ns }, (_, k) => cellNum(r[k + 1]))), rows = c.data.slice(1).map((r, n) => [r[0], all[n][0]]);
  // A Goal (chart-goal.js) is one more value the value axis holds; a Pie has none.
  const pie = c.type === 'Pie Chart', goal = pie ? null : goalOf(b), fit = axisWithGoal(all.flat(), goal);
  // Flipped, the axes swap rows and series while keeping the value axis upright (CAP-T12CHARTSERIES.json flip3,
  // CAP-T12CHARTLEGEND2.json flip2, CAP-T12BARAXIS.json, CAP-T12BARAXIS2.json): a band per series under its name, a bar per row in the row's colour.
  const groups = c.flip ? names.map((nm, k) => [nm, all.map((r) => r[k])]) : rows.map(([l], n) => [l, all[n]]), per = Math.max(1, groups[0]?.[1].length ?? 1);
  // A Line Chart's plot is its own box, wider and taller than a Bar's, its points on the band lines: the first on the axis, the
  // last on the right edge (CAP-T12LINECHART.json line1 and line3 shots, by pixel: 352 by 184 from 48.5, 16.5 in the picture).
  // X Axis Title and Y Axis Title take their room off the plot's bottom and left (chart-axis-titles.js); empty, the box is as here.
  const line = c.type === 'Line Chart';
  const range = pie ? [0, 1, 1] : line || hasAxisRange(c) ? axisRange(fit, c.yStart, c.yEnd) : barAxis(fit, c.flip, goal?.value, ns);
  const ticks = pie ? [] : axisTicks(range), labels = tickLabels(ticks, lang);
  const [base, end] = range, floor = Math.max(base, Math.min(0, end));
  const layout = pie || line || c.flip ? null : barLabels(groups, barTiltsWith(range), labels.map((s) => withUnit(s, c)));
  const tilt = layout?.angle, rise = layout?.rise ?? 0;
  const [L, R, T, B] = axisTitleBox(c, line ? [48.5, 400.5, 16.5, 200.5] : [layout?.x ?? 80, layout?.right ?? 450.5, 16, 184 - rise]);
  // Halve extreme bounds to keep their differences finite. Divide first when converting a large distance to pixels.
  const scale = Math.max(Math.abs(base), Math.abs(end)) > Number.MAX_VALUE / 2 ? 2 : 1;
  const start = base / scale, span = end / scale - start;
  const offset = (v, height) => {
    const distance = v / scale - start, pixels = height * distance;
    return Number.isFinite(pixels) ? pixels / span : height * (distance / span);
  };
  const y = (v) => B - offset(v, B - T), band = (R - L) / Math.max(1, groups.length), px = (n) => (groups.length > 1 ? L + ((R - L) * n) / (groups.length - 1) : (L + R) / 2);
  // A Bar Chart's lines (CAP-T12CHARTCELLS3.json headplus shot, CAP-T12CHARTCELLS.json P1 shot, by pixel): a faint grid at each
  // value and each band's edge, from 3 above the top value down to the baseline; the axis, the baseline and 5px ticks past them
  // twice as dark. The right edge's line is under the dialog in both shots (inferred).
  // Each Bar Chart line takes one pixel (the same shots, by pixel). An SVG line at a fractional place is shaded across two pixels
  // and headless Chrome ignores crispEdges, so a Bar Chart's lines are boxes 1px thick over the picture, which the browser puts on
  // whole pixels; the picture's bars draw over them. The grid rows stand floor((B - T - 1) * t / top) above the baseline, 55, 111
  // and 167 for 100, 200 and 300 (one picture; other data inferred); the axis is the pixel after L, a band's edge the one after its
  // rounded place: 124 and 247 to the axis's right; the axis and the edges' ticks run 4 past the baseline's pixel. The bars keep y.
  // A Line Chart keeps its SVG lines, at its own places (CAP-T12LINECHART.json).
  const isBar = !line, cx = (v) => (isBar ? Math.round(v) + 0.5 : v), ex = (v) => (isBar ? Math.round(v) : v);
  const yl = (t) => (isBar ? B + 0.5 - Math.floor(offset(t, B - T - 1)) : y(t)), past = isBar ? 5 : 4;
  // Auto Bar ticks can end just below the highest bar. Extend the rules to span the marks there too.
  const up = pie ? T : isBar ? yl(fit.reduce((peak, v) => Math.max(peak, v), end)) - 3.5 : T - 3;
  // A place in the picture's units as a length: the picture is 459 wide, and its 229 high units sit 0.25 down its 229.5 (2:1).
  const u = (v, d = 0) => `calc(${+(v + d).toFixed(3)} * 100cqw / 459)`, box = (k, l, t, w, h) => `<i class="fe-chart-rule fe-chart-${k}" style="left:${l};top:${t};width:${w};height:${h}"></i>`;
  const hl = (x0, x1, yc, k) => (isBar ? box(k, u(x0), u(yc - 0.5, 0.25), u(x1 - x0), '1px') : `<path d="M${x0} ${yc}H${x1}" class="fe-chart-rule fe-chart-${k}"/>`);
  const vl = (xc, y0, y1, k) => (isBar ? box(k, u(xc - 0.5), u(y0, 0.25), '1px', u(y1 - y0)) : `<path d="M${xc} ${y0}V${y1}" class="fe-chart-rule fe-chart-${k}"/>`);
  // A Line Chart has the same lines, with an upright one at each point after the first (CAP-T12LINECHART.json, by pixel).
  const edges = line ? groups.slice(1).map((_, n) => px(n + 1)) : groups.map((_, n) => L + band * (n + 1));
  const lines = c.type === 'Pie Chart' ? '' : hl(ex(L - 5), ex(R), yl(base), 'axis') + vl(cx(L), up, B + past, 'axis')
      + ticks.filter((t) => t > base).map((t) => hl(ex(L), ex(R), yl(t), 'grid') + hl(ex(L - 5), ex(L), yl(t), 'axis')).join('')
      + edges.map((x) => vl(cx(x), up, B, 'grid') + vl(cx(x), B, B + past, 'axis')).join('');
  // Rotate around the label's own right edge so a published sort or zoom can
  // move x without having to update a second copy of its position.
  const labelY = B + (line ? 19 : 24);
  const sortableTilt = tilt && groups.length >= 4;
  const bands = sortableTilt ? ` data-bar-layout="${groups.length} ${per} ${R}"` : '';
  const category = ([word], n) => {
    const x = line ? px(n) : L + band * (n + 0.5);
    const style = tilt ? ` style="transform-box:fill-box;transform-origin:right center;rotate:-${tilt}deg"` : '';
    const text = layout?.labels[n] ?? word;
    const full = text === word ? '' : ` data-full-label="${escapeHtml(word)}"`;
    const margin = sortableTilt ? ` data-first-left="${L - layout.x + layout.leftFor(text)}"` : '';
    return `<text x="${x}"${style}${full}${margin} y="${labelY}" text-anchor="${tilt ? 'end' : 'middle'}" class="fe-chart-text fe-chart-category">${escapeHtml(text)}</text>`;
  };
  const axis = pie ? '' : (isBar ? '' : lines)
    + ticks.map((t, i) => `<text x="${L - 10}" y="${y(t) + 5}" text-anchor="end" class="fe-chart-text">${unitHtml(labels[i], c)}</text>`).join('')
    + groups.map(category).join('') + axisTitlesSvg(c, [L, R, T, B], labelY + rise, escapeHtml);
  // A series picked its own colour from its swatch in Chart Data (chart-colors.js); the rest take the palette's in order.
  const colour = (k) => seriesColor(c, k, pal);
  // Each bar, point and slice carries a <title>: its row's label, its series' name when there are more than one, and its value
  // ('New York, 2024: 150'). Flipped, a group is a series and its marks are the rows. The published page moves it to a
  // data-tip that its own label shows under the pointer and the arrow keys (chart-hover.js, chart-keys.js).
  const tip = (g, m) => { const [r, k] = c.flip ? [m, g] : [g, m]; return `<title>${escapeHtml(`${c.data[r + 1]?.[0] || ''}${ns > 1 ? `, ${names[k] || ''}` : ''}: ${withUnit(fullNumber(all[r]?.[k] ?? 0, lang), c)}`)}</title>`; };
  const slices = c.type === 'Pie Chart' ? pieSlices(rows.map(([, v]) => v), c.hole) : [];
  let marks = '';
  // A 0 is drawn as a 1px line on the baseline in its colour (CAP-T12CHARTCELLS3.json headplus shot: 54 wide, the second swatch),
  // along the baseline's middle (B + 0.5, as the baseline's box).
  // Two series' bars stand 2.5 apart in the band (the same shot, by pixel; one read).
  // Bars stand on 0 or the nearest axis bound. Negative values hang down from that baseline, and a value under a positive
  // Axis Start is drawn at floor as a 0 (inferred), never as a negative height.
  const barAt = (n, k) => barSlot(L, band, per, n, k);
  const bar = (n, k, raw) => { const [x, w] = barAt(n, k), neg = raw < floor && base < 0, v = neg ? raw : Math.max(floor, raw), y0 = y(floor), y1 = y(v), topY = neg ? y0 : y1, h = Math.abs(y0 - y1); return `<rect x="${x}" y="${topY}" width="${w}" height="${h}" fill="${colour(k)}" class="fe-chart-bar" data-series="${k}" data-v="${raw}">${tip(n, k)}</rect>${h > 0 ? '' : `<path d="M${x} ${y0 + 0.5}H${x + w}" stroke="${colour(k)}" stroke-width="1" vector-effect="non-scaling-stroke" class="fe-chart-zero" data-series="${k}"/>`}`; };
  if (c.type === 'Bar Chart') marks = groups.map(([, vs], n) => vs.map((v, k) => bar(n, k, v)).join('')).join('');
  // The line is a smooth curve through every point: at a point between two others it runs along the chord from the one before to
  // the one after, its handles a fifth of that chord long; at the ends it leaves straight (curve type inferred: fitted on the
  // CAP-T12LINECHART.json line3 shot, within 0.6 px on average over three series, unscored). The Line row (ours) can make it a
  // monotone curve or steps instead, and Fill shades under it at 20 per cent, each series' over the ones before (chart-line-style.js).
  // Points off keeps each point at r 0, so hover, the keys and the legend still find it; hover grows it to show it.
  else if (line) marks = Array.from({ length: per }, (_, k) => {
    const P = groups.map(([, vs], n) => [px(n), y(vs[k])]), d = linePath(P, c.line);
    const area = c.fill && P.length > 1 ? `<path d="${areaPath(P, c.line, B)}" fill="${colour(k)}" fill-opacity="0.2" stroke="none" class="fe-chart-area" data-series="${k}"/>` : '';
    // Each point has a 1px ring of half white over its colour (the line3 shot, by pixel: 121 to 192, 191 to 223, 229 to 242).
    // It also names its column, its line when there are more than one, and its value, for the column label under the pointer.
    const who = per > 1 ? ` data-name="${escapeHtml((c.flip ? c.data[k + 1]?.[0] : names[k]) || '')}"` : '';
    return `${area}<path d="${d}" fill="none" stroke="${colour(k)}" stroke-width="2" class="fe-chart-line" data-series="${k}"/>${P.map(([cx, cy], n) => `<circle cx="${cx}" cy="${cy}" r="${c.points ? 4 : 0}" fill="${colour(k)}" stroke="rgba(255, 255, 255, 0.5)" stroke-width="1" class="fe-chart-point" data-series="${k}" data-col="${escapeHtml(groups[n][0] || '')}"${who} data-v="${groups[n][1][k]}" data-w="${unitHtml(fullNumber(groups[n][1][k], lang), c)}">${tip(n, k)}</circle>`).join('')}`;
  }).join('');
  else {
    // The slices come from pieSlices (pie-slices.js), which the published legend redraws with. A lone slice is the whole disc,
    // a circle (a donut's, a ring path). A slice keeps its row's colour, as the legend does, and its words name its share ('New York: 150 (27%)');
    // it carries its label and value, so the legend can say the shares again among the slices left.
    marks = rows.map(([l, v], n) => { const s = slices[n]; if (!s) return ''; const t = `<title>${escapeHtml(`${l || ''}: ${withUnit(fullNumber(v, lang), c)} (${s.share}%)`)}</title>`, at = `fill="${colour(n)}" class="fe-chart-slice" data-series="${n}" data-label="${escapeHtml(l || '')}" data-v="${v}" data-w="${unitHtml(fullNumber(v, lang), c)}"`; return slices.filter(Boolean).length === 1 && !c.hole ? `<circle cx="229.5" cy="114.5" r="100" ${at}>${t}</circle>` : `<path d="${s.d}" ${at}>${t}</path>`; }).join('');
  }
  // Show Values writes each mark's value on the chart (chart-values.js); off, the chart is drawn as before.
  marks += valueMarks(c, { T, y, floor, groups, barAt, px, rows: rows.map(([, v]) => v), lang });
  // The Goal line goes over the marks, so a bar past it doesn't hide it.
  if (goal && goal.value >= base && goal.value <= end) marks += goalLineSvg(y(goal.value), L, R, goal, c, darkestOf(pal));
  // Flipped, the legend names the rows in their colours, and a one-series chart has none (CAP-T12CHARTSERIES.json, CAP-T12CHARTLEGEND2.json:
  // two and three series, the switch on; CAP-T12CHARTASK.json, CAP-T12CHARTLOOK.json: one series).
  // A Pie's slices are its rows, so its legend names the rows whatever Flip is set to (inferred: one item per slice in its colour).
  const keys = c.flip || pie ? c.data.slice(1).map((r) => r[0] || '') : Array.from({ length: ns }, (_, k) => c.data[0][k + 1] || '');
  const legend = c.legend && (pie || !c.flip || ns > 1) ? `<div class="chart-block-legend"><figcaption class="legend-content"><ul class="${c.type === 'Line Chart' ? 'line' : 'bar'}-legend">${keys.map((t, k) => `<li><span style="background-color:${colour(k)}"></span>${escapeHtml(t)}</li>`).join('')}</ul></figcaption></div>` : '';
  // The drawing is hidden from screen readers, so the plot box names it: the type, the title, and each row's label and values,
  // a value per series named by its series when there are more than one ('Bar Chart: New York 150, Las Vegas 250').
  // Tab reaches the plot; on the published page its arrow keys step through the marks (chart-keys.js).
  // A Pie names each row's value and its share, as its slices do ('Pie Chart: New York 150 (27%), ...').
  const said = c.data.slice(1).map((r, n) => (pie ? `${r[0] || ''} ${withUnit(fullNumber(rows[n][1], lang), c)}${slices[n] ? ` (${slices[n].share}%)` : ''}` : `${r[0] || ''} ${ns > 1 ? all[n].map((v, k) => `${names[k] || ''} ${withUnit(fullNumber(v, lang), c)}`).join(' ') : withUnit(fullNumber(all[n][0], lang), c)}`).trim()).join(', ');
  const kind = `${c.type}${c.title ? `, ${c.title}` : ''}`, name = `${kind}${axisTitlesSaid(c)}${said ? `: ${said}` : ''}${goalDescription(goal, c)}`;
  // Published (liveView off), the rows as typed wait in a template for the Show data button (chart-table.js): the header is the
  // series' names, each row starts with its label, the title is its caption. The canvas and Preview keep the chart alone.
  // data-rows holds the rows as typed, for the table's Download CSV and Copy table.
  // A value cell that is a plain number is written in full with separators (1,500,000) and the Value prefix and suffix
  // (chart-units.js); any other cell stays as typed.
  const width = c.data[0].length, cells = (r, head) => Array.from({ length: width }, (_, k) => escapeHtml(!head && k && /^\s*-?\d+(\.\d+)?\s*$/.test(r[k] ?? '') ? withUnit(fullNumber(Number(r[k]), lang), c) : r[k] ?? ''));
  // The axis titles head the table: the X title names the labels' column in its corner, the Y title spans the values' columns
  // in a row over the series' names. Without titles the head is as typed.
  const axt = axisTitlesOf(c), head = cells(c.data[0], true), yHead = axt.y && width > 1 ? `<tr><td></td><th scope="colgroup" colspan="${width - 1}">${escapeHtml(axt.y)}</th></tr>` : '';
  if (axt.x) head[0] = escapeHtml(axt.x);
  const data = liveView ? '' : `<template class="fe-chart-data" data-rows="${escapeHtml(JSON.stringify(c.data))}"><table class="fe-chart-table" id="chart-data-${escapeHtml(b.id)}"${c.flip ? ' data-flip="1"' : ''}>${c.title ? `<caption>${escapeHtml(c.title)}</caption>` : ''}<thead>${yHead}<tr>${head.map((t) => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${c.data.slice(1).map((r) => `<tr>${cells(r).map((t, k) => (k ? `<td>${t}</td>` : `<th scope="row">${t}</th>`)).join('')}</tr>`).join('')}</tbody></table></template>`;
  return `${c.title ? `<h2 class="fe-chart-title">${escapeHtml(c.title)}</h2>` : ''}<div class="fe-chart"><div class="fe-chart-plot" role="img" tabindex="0" aria-label="${escapeHtml(name)}"${pie ? ` data-kind="${escapeHtml(kind)}"` : ''}>${isBar ? lines : ''}<svg viewBox="0 0 459 229" aria-hidden="true"${bands}${pie ? ` class="fe-chart-pie"${c.hole ? ` data-hole="${c.hole}"` : ''}` : ''}${line ? ` data-span="${T} ${B}"` : ''}${pie ? '' : ` data-value-axis="${base} ${end} ${T} ${B}"${unitAttributes(c)}`}>${axis}${marks}</svg></div></div>${legend}${c.caption ? `<div class="chart-block-caption"><figcaption>${escapeHtml(c.caption)}</figcaption></div>` : ''}${data}`;
}
export const QUOTE_TEXT = { quote: 'Whatever it is, the way you tell your story online can make all the difference.', source: 'Quote Source' };
export const quoteOf = (b) => ({ quote: b.quote ?? QUOTE_TEXT.quote, source: b.source ?? QUOTE_TEXT.source });
// Newsletter (CAP-T12NEWSLETTER.json): the panel's words as typed. An empty Title takes the heading away, an empty
// Button Text shows Sign Up, and each line of Description or Disclaimer is a paragraph. Show Name Field adds First Name
// and Last Name. The fields take nothing on the canvas. Published (liveView off) they take an email, and the names when
// required; Sign Up runs the browser's own checks, then shows its Post-Submit as a Form's submit does (newsletter-post.js).
// The oracle's own thank-you is not read.
// A panel's rich text (CAP-T12READS-I.json) as the model keeps it: the box's own HTML, or older plain text, a paragraph a
// line; an empty line is one line tall (CAP-T12READS-D.json).
export const richHtml = (t) => (!t ? '' : /^\s*<(p|h[1-4]|pre)[\s>]/i.test(t) ? richSafe(t) : t.split('\n').map((l) => `<p>${escapeHtml(l) || '<br>'}</p>`).join(''));
export const NEWSLETTER_TEXT = { nlFormName: 'Newsletter Form', nlTitle: 'Subscribe', nlDesc: 'Sign up with your email address to receive news and updates.', nlDisc: 'We respect your privacy.', nlButton: 'Sign Up' };
export const newsletterOf = (b) => ({ ...Object.fromEntries(Object.entries(NEWSLETTER_TEXT).map(([k, v]) => [k, b[k] ?? v])), nlName: !!b.nlName, nlReqFirst: !!b.nlReqFirst, nlReqLast: !!b.nlReqLast, nlLayout: b.nlLayout || 'float', nlAlign: b.nlAlign || 'center', nlListUrl: b.nlListUrl || '' });
function newsletterHtml(b) {
  const n = newsletterOf(b), paras = (t) => unwrapUnsafeLinks(richHtml(t));
  const live = !liveView, to = live ? listNames(b) : {}; // the names a mailing list service reads, when Storage names one
  const input = (type, label, req, purpose, as) => `<label class="newsletter-form-field-label title">${label}</label><input class="newsletter-form-field-element field-element" type="${type}"${as ? ` name="${escapeHtml(as)}"` : ''} placeholder="${label}" aria-label="${label}"${purposeAttr(purpose)}${live ? (req ? ' required' : '') : ' tabindex="-1" readonly'}>`;
  const name = n.nlName ? `<fieldset class="form-item fields name required"><div class="field first-name">${input('text', 'First Name', n.nlReqFirst, FIELD_PURPOSE.name[0], to.first)}</div> <div class="field last-name">${input('text', 'Last Name', n.nlReqLast, FIELD_PURPOSE.name[1], to.last)}</div></fieldset> ` : '';
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const form = live ? newsletterFormTag(b) : '<form class="newsletter-form" novalidate onsubmit="return false">';
  return `<div class="newsletter-form-wrapper newsletter-form-wrapper--layout${escapeHtml(cap(n.nlLayout))} newsletter-form-wrapper--align${escapeHtml(cap(n.nlAlign))}">${form}`
    + `<header class="newsletter-form-header">${n.nlTitle ? `<h2 class="newsletter-form-header-title">${escapeHtml(n.nlTitle)}</h2>` : ''}<div class="newsletter-form-header-description">${paras(n.nlDesc)}</div></header>`
    + `<div class="newsletter-form-body"><div class="newsletter-form-fields-wrapper form-fields">${name}<div class="newsletter-form-field-wrapper form-item field email required">${input('email', 'Email Address', true, FIELD_PURPOSE.email, to.email)}</div></div> `
    + `<div class="newsletter-form-button-wrapper submit-wrapper"><button class="newsletter-form-button" ${live ? 'type="submit"' : 'type="button" tabindex="-1"'}><span class="newsletter-form-button-label">${escapeHtml(n.nlButton || NEWSLETTER_TEXT.nlButton)}</span></button></div></div>`
    + `${live ? newsletterPostHtml(b) : ''}`
    + `<div class="newsletter-form-footnote">${paras(n.nlDisc)}</div></form></div>`;
}
// The menu types whose content sets the height and follows the width (STANDINS.json). The words and
// the 12 plain tiles are local; no picture or service is behind them.
// On a phone a block draws its content's height, not its rows. A stand-in holds the height the oracle's block draws there, by
// its width in phone columns, [least columns, height], widest first: measurements only (CAP-68SCHED.json, CAP-68CAL.json,
// CAP-68ARCH.json, CAP-68PRICE.json, CAP-X6PHONEROWS.json).
export const PHONE_HEIGHTS = {
  Scheduling: [[0, 688]],
  Calendar: [[0, 514]],
  Archive: [[0, 851.2]],
  'Pricing Plan': [[8, 430.1], [0, 455.1]],
  Newsletter: [[0, 362.3]],
  Menu: [[8, 980.7], [7, 1003.1], [0, 1077.2]],
  'Page Link': [[7, 95], [5, 113.1], [4, 151.1], [0, 207.2]],
  RSS: [[7, 95], [5, 113.1], [4, 131.3], [0, 187.4]],
  Bandsintown: [[8, 1011], [7, 1207], [0, 1319]],
  OpenTable: [[4, 270], [0, 316.1]],
};
// Pricing Plan's content by its Elements (CAP-T12PRESS-A.json at 8 columns, CAP-T12PRESS-E.json at 6): each part takes its own
// height, and only the Description wraps with the width, by what the whole content gains (DESK_HEIGHT in editor.js).
export const PLAN_PARTS = [['ppTitle', 'Title', 46], ['ppDesc', 'Description', 97], ['ppPrice', 'Price', 90.7], ['ppBenefits', 'Benefits', 96.8], ['ppButtonOn', 'Button', 88.6]];
// The content height with parts off, from the whole height at this width (all on).
export const planHeight = (b, all) => all - PLAN_PARTS.filter(([k]) => (b.sp || {})[k] === false).reduce((n, [k, , h]) => n + (k === 'ppDesc' ? h + all - 430.1 : h), 0);
export const phoneHeightAt = (label, cols) => PHONE_HEIGHTS[label]?.find(([c]) => cols >= c)?.[1];
const phoneCols = (b) => { const a = b.layout?.mobile?.area; return a ? a[3] - a[1] : 8; };
// A Pricing Plan's phone content less the parts its Elements turn off, in both views (CAP-T12PPPHONE.json, -2.json: 24px rows on
// the phone after Benefits off on desktop, 236.2 high with Benefits and Description off), the parts as on desktop.
export const phoneHeightOf = (b, cols) => { const h = phoneHeightAt(b.label, cols) ?? b.phoneHeight; return b.label === 'Pricing Plan' && b.sp ? planHeight(b, h) : h; };
const phoneH = (b) => phoneHeightOf(b, phoneCols(b));
const STANDIN = {
  // Quote and Source as typed (CAP-T12QUOTE.json): a new line in Quote is a <br>; in Source it stays a plain newline, which
  // shows as a space (CAP-T12QUOTEROWS.json). An empty Source takes the figcaption away.
  quote: (b) => {
    const q = quoteOf(b), lines = (t) => escapeHtml(t).replace(/\n/g, '<br>');
    const st = quoteStyleAttrs(b); // Style: Large marks, Side bar or Card (quote-style.js); Plain adds nothing
    return `<figure class="sqs-quote-block-contents${st.cls}"${st.style}${appearAttr(b)}><blockquote><span>“</span>${lines(q.quote)}<span>”</span></blockquote>${q.source ? `<figcaption class="source">— ${escapeHtml(q.source)}</figcaption>` : ''}${quoteShareHtml({ ...b, ...q }, '', !!liveView)}</figure>`;
  },
  newsletter: (b) => newsletterHtml(b),
  chart: (b, model) => chartHtml(b, pageLang(model)), // numbers in the page's Language (chart-numbers.js)
  // A SoundCloud address draws its player, waiting below the published page's first section as pictures do (lazyAttrs).
  soundcloud: (b) => soundcloudHtml(b.scUrl, lazyPics) ?? '<div class="fe-status"><div class="fe-status-title">SoundCloud Block</div><div class="fe-status-message">Enter a SoundCloud track, playlist, or profile URL.</div></div>',
  // Aspect Ratio, Crop Images, Show Title and Open Links in New Window (CAP-ROWSINSTAGRAM.json, CAP-ROWSFLICKR.json): a
  // cropped tile takes the ratio; an uncropped one shows its picture whole, 16:9 as the oracle's sample pictures read
  // (56.1 high in 99.8). A title is 14px, centred, 22.4 high and 7 below its picture. Our tiles link nowhere.
  gallery: (b) => {
    const g = galleryOf(b), ratio = g.crop ? ASPECTS.find(([n]) => n === g.aspect)?.[1] ?? 1 : 9 / 16;
    const tile = (n) => `<a class="fe-tile ${g.crop ? 'content-fill' : 'content-fit'}"${g.newWindow ? ' target="_blank" rel="noopener noreferrer"' : ''}><span style="aspect-ratio:${1 / ratio}"></span>${g.title ? `<span class="fe-tile-title">Image ${n + 1}</span>` : ''}</a>`;
    return `<div class="fe-tiles">${Array.from({ length: 12 }, (_, n) => tile(n)).join('')}</div>`;
  },
};
const STANDIN_BLOCK = { quote: 'sqs-block-quote quote-block', newsletter: 'sqs-block-newsletter newsletter-block',chart: 'sqs-block-chart chart-block', soundcloud: 'sqs-block-soundcloud soundcloud-block', flickr: 'sqs-block-flickr flickr-block', instagram: 'sqs-block-instagram instagram-block' };
export const standinHtml = (b, model) => `<div class="sqs-block ${STANDIN_BLOCK[b.standin]}${b.standin === 'quote' && b.quotePad === 3 ? ' quote-pad-3' : ''}${b.standin === 'quote' && b.design?.background ? ' sqs-background-enabled' : ''}" data-block-type="1337" id="block-${b.id}"><div class="sqs-block-content">${(STANDIN[b.standin] || STANDIN.gallery)(b, model)}</div></div>`;

export const mapOf = (b) => ({ style: b.mapStyle ?? 2, labels: b.mapLabels !== false, terrain: !!b.mapTerrain, controls: !!b.mapControls, zoom: b.mapZoom ?? 12 });
export const mapArt = (labels = true, terrain = false) => `<rect class="m-land" x="-400" y="-400" width="1200" height="1200"/>${terrain ? '<g class="m-hill"><ellipse cx="90" cy="110" rx="90" ry="60"/><ellipse cx="320" cy="310" rx="110" ry="70"/><ellipse cx="310" cy="70" rx="70" ry="45"/></g>' : ''}<path class="m-park" d="M250 150l60-14 22 58-58 20zM60 300l58-10 14 50-60 14z"/><path class="m-water" d="M-400 330C40 300 90 240 150 170S210 30 250-400H330C300 40 260 130 210 200S120 340-400 480z"/><g class="m-road"><path d="M-400 90L800 40M-400 250L800 210M-400 370L800 330M60-400L110 800M300-400L340 800"/><path class="m-thin" d="M-400 150L800 110M-400 310L800 270M-400 30L800-10M10-400L50 800M180-400L220 800M250-400L290 800M370-400L410 800"/></g>${labels ? '<g class="m-label"><text x="262" y="122">Harbor</text><text x="42" y="214">Old Town</text><text x="238" y="286">Riverside</text><text x="120" y="368">South Park</text></g>' : ''}`;
function mapHtml(b, model) {
  const m = mapOf(b);
  // A typed zoom past the ladder stays in the field; what the oracle's map does with it is not read, ours stops at the ladder's ends.
  const z = Math.max(0, Math.min(MAP_ZOOMS.length - 1, m.zoom)), scale = 2 ** ((z - 12) / 2);
  const ctx = escapeHtml(JSON.stringify({ style: m.style, labels: m.labels, terrain: m.terrain, controls: m.controls, location: { mapZoom: m.zoom } }));
  return `<div class="sqs-block website-component-block sqs-block-website-component sqs-block-map map-block" data-block-type="1337" id="block-${b.id}"><div class="sqs-block-content"><div class="page-map" ${mapNameAttrs(b, !liveView)}${liveView ? '' : ' tabindex="0"'} style="${mapVars(m.style)}" data-context="${ctx}"><svg class="fe-map" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g transform="translate(200 200) scale(${scale}) translate(-200 -200)">${mapArt(m.labels, m.terrain)}</g></svg>${mapPinHtml(b, !liveView, '<svg class="fe-map-pin" viewBox="0 0 24 32" width="24" height="32" aria-hidden="true"><path d="M12 0a12 12 0 0 1 12 12c0 8-12 20-12 20S0 20 0 12A12 12 0 0 1 12 0z"/><circle cx="12" cy="12" r="4" fill="#fff"/></svg>', model)}${m.controls ? `<div class="fe-map-controls"><button type="button" data-map-step="1" aria-label="Zoom in"${z >= MAP_ZOOMS.length - 1 ? ' aria-disabled="true"' : ''}>+</button><button type="button" data-map-step="-1" aria-label="Zoom out"${z <= 0 ? ' aria-disabled="true"' : ''}>−</button></div>` : ''}</div></div></div>`;
}

const VIDEO_PLACEHOLDER = '<div class="sqs-block-video-placeholder sqs-block-video-placeholder--empty"><div class="sqs-block-video-placeholder__ui"><div class="sqs-block-video-placeholder__icon"><svg viewBox="0 0 26 21" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="2 2" aria-hidden="true"><rect x="1" y="1" width="24" height="19"/><path d="M10.5 7v7l6-3.5z" fill="currentColor" stroke="none"/></svg></div></div></div>';
// A video with a file (parity/findings/VIDEOPLAYER.json). Autoplay, Loop and Mute start on, as the
// oracle's only reachable video has them; a video added by upload there is out of scope (0005).
// .intrinsic takes Corner, Background, Padding and Stroke, on an empty block too (CAP-T7CORNER.json, CAP-T7DESIGN2.json).
const videoBoxClass = (b) => `intrinsic${b.design?.corner || b.design?.corners ? ' sqs-border-radius-enabled' : ''}${b.design?.stroke ? ' sqs-stroke-enabled' : ''}`;
function videoPlayerHtml(b) {
  const v = b.video;
  const aspect = v.aspect || 'auto';
  const ratio = aspect === 'auto' ? v.natural || 16 / 9 : aspect;
  const on = (k) => v[k] !== false;
  const controls = v.controls || 'minimal';
  // Autoplay plays muted, as the panel says; a browser blocks an unmuted autoplay.
  const muted = on('muted') || on('autoPlay');
  // The stored settings keep the panel's own Mute choice (VIDEOPLAYER.json toggles); only the <video> and its buttons play muted.
  const settings = { aspectRatio: aspect, muted: on('muted'), autoPlay: on('autoPlay'), loop: on('loop'), controls, ...(v.lazy ? { loading: v.lazy } : {}) };
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  // Settings (CAP-T7SETTINGS.json): one row, Speed, which swaps for the list. The player's look is ours.
  const speeds = ['0.5x', '0.75x', 'Normal', '1.25x', '1.5x', '1.75x', '2x'].map((s) => `<button type="button" role="menuitemradio" class="vp-row" aria-checked="${s === 'Normal'}" data-vp-rate="${s === 'Normal' ? 1 : parseFloat(s)}">${s}</button>`).join('');
  const menu = `<div class="vp-menu" hidden><div class="vp-home" role="menu" aria-label="Settings"><button type="button" role="menuitem" class="vp-row" data-vp-menu="speed"><span>Speed</span><span class="vp-now">Normal</span></button></div><div class="vp-speeds" role="menu" aria-label="Speed" hidden><button type="button" role="menuitem" class="vp-row vp-back" data-vp-menu="home" aria-label="Go back to previous menu">Speed</button>${speeds}</div></div>`;
  const full = controls !== 'full' ? '' : `<button type="button" class="vp-btn" data-vp="mute" aria-label="${muted ? 'Unmute' : 'Mute'}">${svg('M4 9v6h4l5 4V5L8 9z')}</button><input class="vp-volume" data-vp="volume" type="range" min="0" max="1" step="0.05" value="${muted ? 0 : 1}" aria-label="Volume" aria-valuetext="${muted ? 'Muted' : '100%'}"><button type="button" class="vp-btn" data-vp="settings" aria-label="Settings" aria-haspopup="menu" aria-expanded="false">${svg('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z')}</button><button type="button" class="vp-btn" data-vp="fullscreen" aria-label="Enter fullscreen">${svg('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5')}</button>`;
  const ui = controls === 'none' ? '' : `<button type="button" class="vp-play" data-vp="play" aria-label="Play">${svg('M8 5v14l11-7z')}</button><div class="vp-bar"><input class="vp-seek" data-vp="seek" type="range" min="0" max="100" step="0.01" value="0" aria-label="Seek">${controls === 'full' ? `<span class="vp-time" aria-hidden="true">0:00 / ${escapeHtml(v.length || '0:00')}</span>` : ''}${full}</div>${controls === 'full' ? menu : ''}`;
  // Published and exported only: below the first section (Auto), or with Lazy Loading Enabled, the file waits; Full
  // controls fetch its metadata so the length shows. Disabled, the first section and the editor's canvas load it at once.
  const wait = !liveView && v.lazy !== 'eager' && (lazyPics || v.lazy === 'lazy');
  return `<div class="${videoBoxClass(b)}" style="max-width:100%"><div class="embed-block-wrapper"><div class="sqs-native-video" data-config-settings="${escapeHtml(JSON.stringify(settings))}" data-config-loading="${v.lazy === 'eager' ? 'eager' : 'lazy'}"><div class="native-video-player video-player" style="aspect-ratio:${escapeHtml(ratio)};"><video src="${escapeHtml(v.src)}"${trimAttrs(v)}${speedAttr(v)}${wait ? ` preload="${controls === 'full' ? 'metadata' : 'none'}"` : ''}${v.thumb && v.thumbSrc ? ` poster="${escapeHtml(v.thumbSrc)}"` : ''} playsinline${muted ? ' muted' : ''}${on('loop') ? ' loop' : ''}${on('autoPlay') ? ' autoplay' : ''}></video>${ui}</div></div></div></div>`;
}

function blockInner(b, model) {
  switch (b.type) {
    case 'text':
      return `<div class="sqs-block html-block sqs-block-html${(liveView ? designFor(b, liveView) : b.design || {}).background ? ' sqs-background-enabled' : ''}" data-block-type="2" id="block-${b.id}"><div class="sqs-block-content">${calloutHtml(b, readMoreHtml(b, `<div class="sqs-html-content">${liveView ? held(unwrapUnsafeLinks(b.html)) : noopener(unwrapUnsafeLinks(fillTokens(b.html, tokenCtx(model))))}</div>`, !!liveView), model?.siteStyles)}</div></div>${/\bfe-list-/.test(b.html || '') ? `<style class="fe-list-markers">${listMarkerCss()}</style>` : ''}`;
    case 'button':
      // Button style (parity/findings/BUTTONSTYLE.json): Primary is medium, Secondary large,
      // Tertiary small; the oracle writes both on the container and the link.
      {
        const type = escapeHtml(b.buttonStyle || 'primary');
        const size = BUTTON_SIZE[type];
        // Fit, Fill and Alignment per view (parity/findings/BUTTONDESIGN.json): a phone follows the
        // desktop until it is changed; then it has a container of its own. A button stacked once
        // stops filling its block (parity/findings/S3.json fitButton).
        // No safe link: no href at all, so a press does not reload the page (as socialHtml). A Copy text link is a real
        // button with its text and words and no address (link-copy.js).
        const href = safeHref(b.href), copy = /^copy:/i.test(href) && parseCopy(href), tag = copy ? 'button' : 'a';
        const link = copy ? ` type="button" data-copy="${escapeHtml(copy.text)}" data-copied="${escapeHtml(copy.after)}"` : href ? ` href="${escapeHtml(href)}"${b.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}` : '';
        const box = (sys, o = {}) => `<div class="sqs-block-button-container sqs-button-block-container-system_${sys} sqs-block-button-container--${escapeHtml(o.align || 'center')}${o.fit ? '' : ' sqs-stretched'}" data-button-size="${size}" data-button-type="${type}"><${tag} class="sqs-block-button-element--${size} sqs-button-element--${type} sqs-block-button-element"${link}>${labelWithIcon(b, escapeHtml(b.label))}</${tag}></div>`;
        return `<div class="sqs-block button-block sqs-block-button" data-block-type="53" id="block-${b.id}"><div class="sqs-block-content">${box('desktop', { fit: b.fit, align: b.halign })}${b.btnMobile ? box('mobile', b.btnMobile) : ''}</div></div>`;
      }
    case 'shape': {
      if (b.standin) return standinHtml(b, model);
      if (tileOf(b)) return tileHtml(b, b.phoneHeight ? phoneH(b) : null, !liveView, model);
      const kind = shapeById(b.shape), rect = !kind.d, stretched = b.stretch !== false;
      const label = b.label ? `<span class="sqs-shape-label">${escapeHtml(b.label)}</span>` : '';
      // Stroke (SHAPESTYLES.json): black, 2, 6 or 15px unless set, dashes of 5 with a gap of the width
      // plus 15, the same px however the block stretches.
      const drawnIn = (bp) => {
        // A gradient (shape-gradient.js) fills the outline from an SVG gradient, or a box from CSS; a phone's own colour stays solid.
        const own = shapeFill(b, bp), grad = b.gradient && own === b.color ? b.gradient : null, gid = `fe-grad-${b.id}-${bp}`;
        const dg = designFor(b, bp), fill = escapeHtml(grad ? `url(#${gid})` : own || 'var(--shape-theme-fill)'), corner = cornerFor(b, bp), radius = corner.css || '0';
        const style = `--shape-fill:${grad ? gradientCss(grad) : fill};--shape-radius:${radius};--shape-ink:${b.ink || 'inherit'}${stretched ? '' : `;--shape-ratio:${kind.w / kind.h}`}`.replace(/"/g, '&quot;');
        const w = !dg.stroke ? 0 : dg.strokeSize === 'custom' ? dg.strokePx ?? 6 : STROKE_PX[dg.strokeSize || 'M'];
        const ink = w ? ` stroke="${escapeHtml(dg.strokeColor || 'var(--shape-theme-stroke)')}" stroke-width="${escapeHtml(w)}" vector-effect="non-scaling-stroke"${rect ? ' stroke-linecap="square"' : ''}${dg.stroke === 'dashed' ? ` stroke-dasharray="5 ${w + 15}"` : ''}` : '';
        const svg = (attrs, inner) => `<svg class="sqs-shape${rect ? ' sqs-shape-rectangle' : ''}${stretched ? '' : ' is-square'}" preserveAspectRatio="none"${attrs} style="${style};background:none;overflow:visible">${grad ? gradientSvg(grad, gid) : ''}${inner}</svg>`;
        // A rectangle's stroke sits outside its box. With a corner it is a path, starting at the top's
        // middle, drawn at the box's size once that is known (CAP-T6CORNERS.json, watchShapeRects).
        const radii = corner.corners || [corner.first, corner.first, corner.first, corner.first];
        return !rect ? svg(` viewBox="0 0 ${kind.w} ${kind.h}"`, `<path d="${kind.d}" fill="${fill}"${ink}/>`)
          : w && radii.some((r) => r > 0) ? svg('', `<path data-rect="${radii.map((r) => r || 0).join(' ')}" data-w="${w}" fill="${fill}"${ink}/>`)
          : w ? svg('', `<rect style="width:calc(100% + ${w}px);height:calc(100% + ${w}px);x:calc(${w}px / -2);y:calc(${w}px / -2)" fill="${fill}"${ink}/>`)
          // A plain rectangle is an svg holding a rect, as on the oracle (CAP-BLEND.json, difference 92). With a corner or a
          // label it stays a div, its corners in CSS: the oracle's corner without a stroke was not read.
          : !label && radii.every((r) => !r) ? svg('', `<rect width="100%" height="100%" fill="${fill}"/>`)
          : `<div class="sqs-shape${stretched ? '' : ' is-square'}" style="${style}">${label}</div>`;
      };
      // A phone that draws differently has a container of its own, as a button does.
      const box = (sys, inner) => `<div class="sqs-shape-block-container sqs-block-alignment-wrapper sqs-shape-block-container-system_${sys}${stretched ? '' : ' is-contained'}" data-shape-name="${kind.id}">${inner}</div>`;
      const desk = drawnIn('desktop'), phone = b.designMobile ? drawnIn('mobile') : desk;
      return `<div class="sqs-block shape-block sqs-block-shape${stretched ? ' sqs-stretched' : ''}" data-block-type="1337" id="block-${b.id}"><div class="sqs-block-content"${b.phoneHeight ? ` style="--phone-h:${Number(phoneH(b))}px"` : ''}><div class="sqs-shape-block-outer-container">${box('desktop', desk)}${phone !== desk ? box('mobile', phone) : ''}</div></div></div>`;
    }
    case 'stack': {
      // A Stack (S3): one grid block whose children flow in a flex box, measured on the oracle
      // (parity/findings/S3.json). stackCss holds its values, once per layout.
      const kids = (b.children || []).map((c) => `<div class="stack-child-container"${kidAttrs(c)}>${blockInner({ ...c, id: `${b.id}-${c.id}`, fit: c.type === 'button' || c.fit }, model)}${kidDesign(b, c)}</div>`).join('');
      return `<div class="sqs-block stack-block sqs-block-stack" id="block-${b.id}"><div class="sqs-block-content"><div class="sqs-stack-container stack-d-${escapeHtml(stackAxes(b, 'desktop').direction)} stack-m-${escapeHtml(stackAxes(b, 'mobile').direction)}" data-component-id="${b.id}">${kids}</div></div></div><style class="stack-vars">${styleText(stackCss(b))}</style>`;
    }
    case 'image': {
      // Image blocks (T4): Fill, the default here, covers the block. Fit and Shape are measured
      // in parity/findings/IMAGEMODES.json. Without a picture of the user's own (b.src, Content >
      // Replace) it is a neutral placeholder (QUALITY.md O2), and Fit uses b.aspect, or 3:2.
      const r = escapeHtml(b.corners ? `border-radius:${b.corners.map((v) => `${v}px`).join(' ')};` : b.radius ? `border-radius:${b.radius};` : '');
      const mode = (b.mode === 'fit' || b.mode === 'shape' ? ` image-mode-${b.mode}` : '') + (b.mode === 'shape' && b.stretch ? ' image-stretch' : '') + (b.lightbox ? ' image-lightbox' : '');
      // A Shape from an imported page keeps the box it was saved with (IMAGEIMPORT.json); a new one stays square.
      const aspect = b.mode === 'fit' ? `--image-aspect:${Number(b.aspect) || 1.5};` : b.mode === 'shape' && b.shapeRatio ? `--image-aspect:${Number(b.shapeRatio)};` : '';
      const alt = escapeHtml(b.alt || '');
      // Focal point and Overlay (parity/findings/IMAGEDESIGN.json): off, the overlay keeps its color and blend at opacity 0.
      // Without a color of its own it takes the theme's Image Block Overlay Color row (overlay-colors.js).
      const focal = b.focal ? ` style="object-position:${b.focal[0] * 100}% ${b.focal[1] * 100}%"` : '';
      const overlay = b.overlay || b.overlayColor || b.overlayBlend ? `<div class="fluidImageOverlay" style="opacity:${b.overlay ? 1 : 0};background-color:${escapeHtml(b.overlayColor || 'var(--image-overlay, rgba(0, 0, 0, 0.5))')};mix-blend-mode:${escapeHtml(b.overlayBlend || 'normal')}"></div>` : '';
      // The chosen shape clips the picture's box and stretches with it (IMAGESHAPES.json). Circle is the CSS default.
      const shape = b.mode === 'shape' && b.imageShape ? imageShapeById(b.imageShape) : null;
      const clip = shape ? `clip-path:url(#fe-image-clip-${b.id});` : '';
      const clipDef = shape ? `<svg class="fe-image-clip" width="0" height="0" aria-hidden="true"><clipPath id="fe-image-clip-${b.id}" clipPathUnits="objectBoundingBox"><path d="${shape.d}"/></clipPath></svg>` : '';
      // Image Effect (IMAGEEFFECT.json): over the picture and under the overlay. The picture hides once it draws.
      const effect = b.effect && b.src ? `<div class="imageEffectContainer" data-effect="${escapeHtml(effectData(b.effect))}"><canvas></canvas></div>` : '';
      // With Lightbox on the picture is a button: Tab reaches it, Enter or Space opens it (lightbox.js).
      const opens = b.lightbox ? ` tabindex="0" role="button" aria-label="${alt || 'Open image'}"` : '';
      // Its kept main colour (image-tint.js) fills the box until the picture loads.
      // Zoom Lens (image-magnify.js): the page's lens finds the picture by its data-lens.
      const inner = b.src ? `<div class="fluid-image-container has-picture" style="${r}${aspect}${clip}${tintStyle(b.tint)}"${opens}${lensAttrs(b, !!safeHref(b.href))}><img src="${escapeHtml(b.src)}" alt="${alt}"${focal}${lazyAttrs()}${tintOnload(b.tint, 'this.parentNode')}>${effect}${overlay}${compareHtml(b, safeHref, focal)}${hotspotsHtml(b, safeHref)}</div>${hotListHtml(b, safeHref)}${clipDef}`
        : `<div class="fluid-image-container" style="${r}${aspect}${clip}"${alt ? ` role="img" aria-label="${alt}"` : ''}>${overlay}</div>${clipDef}`;
      // A new block has no picture yet (MEDIAEMPTY.json): the editor shows a white box with a +. The + is a control: Tab
      // reaches it, and a press or Enter or Space opens the file picker the Image panel's Add an Image opens (image-empty-add.js).
      // The oracle's leaf is a span (CAP-75IMAGE.json), so it stays one, with a button's role and the panel box's name.
      if (b.empty) return `<div class="sqs-block website-component-block sqs-block-website-component sqs-block-image image-block" data-block-type="1337" id="block-${b.id}"><div class="sqs-block-content"><div class="fluid-image-component-empty-state-node"><input class="fluid-image-input" type="file" accept="image/*" tabindex="-1" aria-hidden="true"><span class="fluid-image-add" role="button" tabindex="0" aria-label="Add an Image"><svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true"><path d="M11 3v16M3 11h16" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></span></div></div></div>`;
      // A link around a picture with no alt is named by where it goes.
      const pic = safeHref(b.href) && !b.lightbox ? `<a class="sqs-block-image-link" href="${escapeHtml(safeHref(b.href))}"${alt ? '' : ` aria-label="${escapeHtml(b.href)}"`}${b.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${inner}</a>` : inner;
      // The measured chain (parity/findings/BLOCKTYPES.json): an image holds the alignment wrapper.
      return `<div class="sqs-block image-block sqs-block-image sqs-stretched${mode}" data-block-type="1337" id="block-${b.id}"${b.lightbox && b.lightboxTheme === 'light' ? ' data-lightbox-theme="light"' : ''}><div class="sqs-block-content"><div class="fluid-image-component-root image-block-outer-wrapper design-layout-fluid image-position-center${b.imageLayout === 'poster' ? ' design-layout-poster' : ''}"><div class="fluid-image-animation-wrapper sqs-image sqs-block-alignment-wrapper"${b.imageLayout === 'poster' ? ' style="position:relative;height:100%"' : ''}>${pic}${posterHtml(b, model?.siteStyles, escapeHtml, safeHref)}</div></div></div></div>`;
    }
    case 'accordion':
      // A Background on marks the block, so its dividers and icon take the theme's "on Background" rows (theme-rows.js).
      return `<div class="sqs-block website-component-block sqs-block-website-component sqs-block-accordion accordion-block${(liveView ? designFor(b, liveView) : b.design || {}).background ? ' sqs-background-enabled' : ''}" data-block-type="1337" id="block-${b.id}"><div class="sqs-block-content">${accordionHtml(b, sectionAnchors(model))}</div></div>`;
    case 'form': {
      // Form block (T9), sized to the oracle Contact form (parity/findings/T9.json).
      const e = escapeHtml;
      // First Input Highlight (FORMADD.json): a layer over the form's first control only.
      let fx = b.highlight;
      const zone = zoneLine(model?.siteStyles, pageLang(model)); // a Time field's line (form-timezone.js)
      const ctl = (html) => { if (!fx) return html; const k = fx; fx = null; return `<span class="form-fx-box">${html}<span class="form-input-effects"><span class="form-fx form-fx--${k}"></span></span></span>`; };
      const form = `<div class="form-wrapper">${formPostHtml(b, holding())}<form class="fe-form" data-name="${e(b.formName || `${model?.title || 'Page'} Form`)}"${formRedirectAttr(b)}${formSendAttrs(b)} onsubmit="${formSubmitJs(b).replace(/"/g, '&quot;')}">${(b.fields || []).map((f) => formFieldHtml(f, ctl, zone)).join('')}${formSendHtml(b)}<div class="form-button-wrapper form-button-wrapper--align-${e(formView(b).buttonAlign)}${phoneAlign('form-button-wrapper', b)}"><button class="form-submit sqs-button-element--${e(formView(b).buttonStyle)}${phoneStyle(b)}" type="submit">${e(b.button || 'Send')}</button></div></form></div>`;
      return `<div class="sqs-block form-block sqs-block-form" id="block-${b.id}"><div class="sqs-block-content">${formBody(b, form, model?.title)}</div></div>`;
    }
    case 'scrolling': {
      // Scrolling text (T12): the oracle draws the line along a wave path; its height is
      // the line height (1.4em, heading formula with size value 5) plus 120px. A wave of n adds n px instead (CAP-U10SC1.json).
      // Its panel's items (scrolling-panel.js) each take the Item Spacing after them, in em, and Paragraph drops the heading's
      // letter spacing: "Dream it" 105.8 wide as a heading, 104.5 as a paragraph (CAP-ROWSSCROLLING.json, two reads alike).
      // A block with text and no items (imported, or made by a layout) is one item of its text, as its panel lists it.
      const words = (b.items || [b.text || '']).map((t) => `<span class="marquee-item" style="margin-right:${escapeHtml(b.spacing ?? 0.5)}em">${escapeHtml(t)}</span>`).join('');
      // The words stay as hidden measure spans; marquee.js draws them along the wave and moves them (CAP-T12WAVE.json).
      // A phone's own Wave Intensity (scrolling-panel.js waveIn) draws under 768 wide, with its height (site.css).
      // Attach link puts one link over the whole block, target _self (CAP-T12SCROLLLIST.json scroll10-a: a page pick, /about).
      // The link carries the words as its name, so the hidden words beside it leave the accessibility tree: read once.
      const motion = ` data-marquee-id="${escapeHtml(b.id)}" data-wave="${escapeHtml(b.wave ?? 120)}"${b.waveMobile != null ? ` data-wave-m="${escapeHtml(b.waveMobile)}"` : ''} data-spacing="${escapeHtml(b.spacing ?? 0.5)}" data-speed="${escapeHtml(b.speed ?? 1)}" data-direction="${escapeHtml(b.direction || 'left')}"${b.pauseHover ? ' data-pause="true"' : ''}`;
      return `<div class="sqs-block scrolling-block sqs-block-scrolling${(liveView ? designFor(b, liveView) : b.design || {}).background ? ' sqs-background-enabled' : ''}" id="block-${b.id}">${safeHref(b.href) ? `<a class="marquee-hitbox" href="${escapeHtml(safeHref(b.href))}" aria-label="${escapeHtml((b.items || [b.text || '']).join(' ').trim() || b.href)}" target="${b.newTab ? '_blank" rel="noopener noreferrer' : '_self'}"></a>` : ''}<div class="sqs-block-content"><div class="marquee${b.scrollStyle === 'paragraph' ? ' is-paragraph' : ''}${b.fadeEdges ? ' is-fade' : ''}" style="--marquee-font-size-value:${escapeHtml(b.size || 5)}${b.wave != null ? `;--marquee-wave:${escapeHtml(b.wave)}px` : ''}${b.waveMobile != null ? `;--marquee-wave-m:${escapeHtml(b.waveMobile)}px` : ''}"${motion}><div class="marquee-display"><span class="marquee-text"${safeHref(b.href) ? ' aria-hidden="true"' : ''}>${words}</span><svg class="marquee-svg" aria-hidden="true"></svg></div></div></div></div>`;
    }
    case 'line': {
      // Line block (T11.json): a 17px content box in the middle of the block, a 1px rule in the middle of that; Dashed, Dotted or Round ends draw it as a stroke (line-style.js).
      // Upright (ours, line-vertical.js) it runs the block's height, as the canvas's view draws it, or each width when published.
      return `<div class="sqs-block horizontalrule-block sqs-block-horizontalrule" id="block-${b.id}"><div class="sqs-block-content"><div>${lineHtml(b, liveView)}</div></div></div>`;
    }
    case 'social': return socialHtml(b, model);
    case 'map': return mapHtml(b, model);
    // Code, Embed and Video (T7, T10; parity/findings/CODEEMBED.json, T7.json): the published
    // class strings and block type 1337 of the corpus pages. An empty embed and an empty video
    // show a placeholder in the editor only. Our demo's code blocks show source text in <pre>.
    case 'embed': {
      const found = b.embedAs !== 'code' && embedPlayer(b.embedUrl), player = found && found.src, video = found && found.kind === 'video';
      // With the Cookie Banner on, the published page's frames wait for the visitor's Accept (cookie-banner.js).
      const gate = !liveView && cookieGated(model), code = b.html && held(gate ? gateFrames(fitFrames(withoutScripts(b.html))) : fitFrames(withoutScripts(b.html)));
      if (player) {
        // A video link plays in its own player; with a Custom thumbnail the picture stands in front, a play
        // mark over it, and a press swaps the player in (bindVideoPlayer). Inferred: the oracle's was not read.
        // Below the published page's first section the player waits until it nears the view, as pictures do (lazyAttrs).
        const frame = `<iframe ${gate ? 'data-src' : 'src'}="${escapeHtml(player)}" title="${video ? 'Embedded video' : escapeHtml(found.title || 'Embedded player')}"${lazyPics ? ' loading="lazy"' : ''} allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
        // Published with no Custom thumbnail, a YouTube video shows its own still the same way (embed-still.js);
        // the editor's canvas and Preview keep the frame.
        const pic = !video || gate ? null : b.embedThumb && b.embedThumbSrc ? b.embedThumbSrc : !liveView && stillOf(player);
        const inner = pic
          ? `<button type="button" class="fe-embed-thumb" aria-label="${pic === b.embedThumbSrc ? 'Play' : 'Play video'}" data-embed-player="${escapeHtml(frame.replace(escapeHtml(player), () => escapeHtml(withParam(player, 'autoplay=1'))))}"><img src="${escapeHtml(pic)}" alt=""${lazyAttrs()}><span class="fe-embed-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span></button>`
          : frame;
        return `<div class="sqs-block website-component-block sqs-block-website-component sqs-block-embed embed-block" data-block-type="1337" id="block-${b.id}"><div class="sqs-block-content"><div class="sqs-embed-container"><div class="fe-embed-video"${found.height ? ` style="aspect-ratio:auto;height:${found.height}px"` : ''}${captionAttrs(b)}>${inner}</div>${captionHtml(b)}</div></div></div>`;
      }
      const status = `<div class="sqs-blockStatus"${b.embedInvalid ? ' data-state="invalid"' : ''}><div class="sqs-blockStatus-box"><div class="sqs-blockStatus-box-title">Embed Block</div><div class="sqs-blockStatus-box-message">${b.embedInvalid ? 'Enter a valid embed URL or code.' : 'Add an embed URL or code.'}</div></div></div>`;
      return `<div class="sqs-block website-component-block sqs-block-website-component sqs-block-embed embed-block" data-block-type="1337" id="block-${b.id}"><div class="sqs-block-content"><div class="sqs-embed-container">${!b.html ? status : captionAttrs(b) ? `<div${captionAttrs(b)}>${code}</div>${captionHtml(b)}` : code}</div></div></div>`;
    }
    case 'video':
      {
      return `<div class="sqs-block website-component-block sqs-block-website-component sqs-block-video video-block" data-block-type="1337" id="block-${b.id}"><div class="sqs-block-content">${b.html ? `<div${captionAttrs(b)}>${held(b.html)}</div>${captionHtml(b)}` : b.video?.src ? `<div${captionAttrs(b)}>${videoPlayerHtml(b)}</div>${captionHtml(b)}` : `<div class="${videoBoxClass(b)}">${VIDEO_PLACEHOLDER}</div>`}</div></div>`;
    }
    // A Markdown block (parity/findings/CAP-T10PRE.json, CAP-T10MD.json): its placeholder shows in the editor and in Preview (CAP-T10MD9.json); hidden on the published page, inferred.
    // Its table cells carry their header as data-label, for a phone's card layout (table-cards.js).
    case 'markdown':
      return `<div class="sqs-block website-component-block sqs-block-website-component sqs-block-markdown markdown-block" data-block-type="1337" id="block-${b.id}"><div class="sqs-block-content">${labelCells(markdownHtml(b.text || '', { takenIds: sectionAnchors(model) })) || '<div class="sqs-blockStatus sqs-html-content">\n      <p>Double-click to edit...</p>\n    </div>'}</div></div>`;
    case 'code': {
      if (b.html != null) return `<div class="sqs-block website-component-block sqs-block-website-component sqs-block-code code-block" data-block-type="1337" data-code-mode="${escapeHtml(b.codeMode || 'html')}" id="block-${b.id}"><div class="sqs-block-content"><div class="sqs-code-container">${codeOutput(b, model)}</div></div></div>`;
      const src = b.codeOf ? sectionGridCss(model.sections.find((s) => s.id === b.codeOf)).trim() : b.code;
      return `<div class="sqs-block code-block sqs-block-code" data-block-type="23" id="block-${b.id}"><div class="sqs-block-content"><pre><code>${escapeHtml(src)}</code></pre></div></div>`;
    }
    default:
      return `<div class="sqs-block" id="block-${b.id}"><div class="sqs-block-content"></div></div>`;
  }
}

// Block design (Edit > Design, parity/findings/DESIGN.json): the oracle writes one rule per
// block in <style class="transform-vars">, in this exact form (corpus pages, 134 blocks).
// --block-transform stays none until a transform is set. Blur adds backdrop-filter:
// blur(15px) and Background a white block background on this site.
export const DESIGN_DEFAULTS = { opacity: 100, tx: 0, ty: 0, rotate: 0, sx: 100, sy: 100, kx: 0, ky: 0, ox: 50, oy: 50 };
const TRANSFORM = 'translateX(var(--translate-x)) translateY(var(--translate-y)) rotate(var(--rotation)) scale(var(--scale-x), var(--scale-y)) skewX(var(--skew-x)) skewY(var(--skew-y))';
// Each layout has its own Design values (PERLAYOUT.json): desktop's flow to the phone, value by
// value, unless the phone set that value itself. Phone values never reach desktop.
export const designBag = (bp) => (bp === 'mobile' ? 'designMobile' : 'design');
// Reset to theme on a phone (CAP-T6FOLLOW.json): the phone follows desktop again, and the row still counts as set.
export const FOLLOW_DESKTOP = 'follow-desktop';
export const designFor = (b, bp) => {
  const d = { ...DESIGN_DEFAULTS, ...b.design, ...(bp === 'mobile' ? b.designMobile : null) };
  if (bp === 'mobile') for (const k in b.designMobile) if (b.designMobile[k] === FOLLOW_DESKTOP) { if (b.design && k in b.design) d[k] = b.design[k]; else delete d[k]; }
  return d;
};
// The Corner of a shape or an image, once per layout: the phone's own, or else desktop's (CAP-L6CORNER.json).
const pxList = (a) => a.map((v) => `${v}px`).join(' ');
export function cornerFor(b, bp) {
  const m = bp === 'mobile' ? b.designMobile : null;
  if (m?.corners) return { corners: m.corners, css: pxList(m.corners), first: m.corners[0] };
  if (m && 'corner' in m) return { corners: null, css: m.corner ? `${m.corner}px` : '', first: m.corner };
  if (b.corners) return { corners: b.corners, css: pxList(b.corners), first: b.corners[0] };
  return { corners: null, css: b.radius || '', first: parseFloat(b.radius) || 0 };
}
export const phoneOwn = (b, k) => { const v = b.designMobile?.[k]; return !!v && v !== FOLLOW_DESKTOP; };
// A shape's Color: desktop's is the block's own, a phone's is a Design value like Stroke (CAP-T6LAYOUT.json).
export const shapeFill = (b, bp) => (bp === 'mobile' && phoneOwn(b, 'color') ? b.designMobile.color : b.color || b.fill);
// The editor's frame draws Blur and Background color, and a phone's variables, from style
// attributes for the view it shows; its transform-vars rule holds desktop's variables alone, with
// no phone part (CAP-T15WHERE-A.json, -B, -C). A saved page keeps them in its rules: the form a
// published page gives them is not read. setLiveView is the editor's; export draws with it off.
let liveView = null;
export const setLiveView = (bp) => { liveView = bp; };
// On the canvas, author HTML (HTML Code, Embed code, a Video's embed code, a text block's HTML, a form's Post-Submit HTML)
// waits escaped in a template until raw-held.js puts it in place cleaned of script: the canvas is the editor's own origin.
// Copy as HTML (block-copy-as.js) takes it as written, through looseRaw.
let rawLoose = false;
export function looseRaw(fn) {
  const was = rawLoose;
  rawLoose = true;
  try { return fn(); } finally { rawLoose = was; }
}
const holding = () => !!liveView && !rawLoose;
const held = (html) => (holding() ? heldHtml(html) : html);
const isMoved = (d) => d.tx || d.ty || d.rotate || d.sx !== 100 || d.sy !== 100 || d.kx || d.ky;
// The editor's rule keeps the values the block had when first drawn (loaded or added) until a phone edit, which
// rewrites it at desktop's; desktop edits leave it (CAP-T15WHERE-A.json, -B, -C). ruleForget is the editor's, on load.
const VARS = ['opacity', 'tx', 'ty', 'rotate', 'sx', 'sy', 'kx', 'ky', 'ox', 'oy'];
const ruleAt = new Map();
export const ruleForget = () => ruleAt.clear();
function ruleValues(b) {
  const phone = JSON.stringify(b.designMobile || null), now = designFor(b, 'desktop'), at = ruleAt.get(b.id);
  if (at && at.phone === phone) return at.d;
  ruleAt.set(b.id, { d: now, phone });
  return now;
}
export function liveStyle(b, bp, rule = null) {
  const d = designFor(b, bp), block = [], inner = [], desk = designFor(b, 'desktop');
  // Once a transform value is set, the block's attribute holds every variable (CAP-T15WHERE-A.json, text opacity 50),
  // and so it does while the rule holds other values than desktop's, so the block draws its own.
  const edited = (g) => !!g && VARS.some((k) => k in g);
  if ((bp === 'mobile' && b.designMobile) || edited(b.design) || (rule && VARS.some((k) => rule[k] !== desk[k]))) block.push(`--block-transform: ${isMoved(d) ? TRANSFORM : 'none'}`, `--opacity: ${d.opacity}%`, `--translate-x: ${d.tx}px`, `--translate-y: ${d.ty}px`, `--rotation: ${d.rotate}deg`, `--scale-x: ${d.sx}%`, `--scale-y: ${d.sy}%`, `--skew-x: ${d.kx}deg`, `--skew-y: ${d.ky}deg`, `--origin-x: ${d.ox}%`, `--origin-y: ${d.oy}%`);
  // A Shape's blur is on its contents, a Text's on the block (CAP-T15BLUR.json).
  if (d.blur) (b.type === 'shape' ? inner : block).push(`${b.type !== 'shape' && d.blurKind !== 'element' ? 'backdrop-filter' : 'filter'}: blur(${d.blurPx ?? 15}px)`);
  // A Text's Background on is a class on its box, its white from site.css; a picked color is in the attribute (CAP-T15WHERE-A.json, -B).
  if (d.background && (b.type !== 'text' || d.bgColor || d.bgClear)) inner.push(`background-color: ${d.bgClear ? 'transparent' : d.bgColor || (b.type === 'social' ? 'var(--social-bg, rgb(255, 255, 255))' : 'var(--block-bg, rgb(255, 255, 255))')}`);
  // A Text's Stroke and Corner are on its box's attribute too (CAP-T15WHERE-A.json, text stroke, text corner 12); its padding is not.
  if (b.type === 'text' && (d.stroke || d.background)) {
    if (d.stroke) inner.push(`border: ${d.strokeSize === 'custom' ? d.strokePx ?? 2 : STROKE_PX[d.strokeSize || 'S']}px ${d.stroke} ${d.strokeColor || 'var(--text-stroke, rgb(0, 0, 0))'}`);
    inner.push(`border-radius: ${d.corners ? d.corners.map((v) => `${v}px`).join(' ') : `${d.corner || 0}px`}`);
  }
  return { block: block.join('; '), inner: inner.join('; ') };
}
function designRule(b, d, phone, live = false) {
  const moved = isMoved(d);
  const off = phone && b.design?.blur;
  const clear = phone && b.design?.background;
  // A Shape's blur is a filter on its contents, not on the block (CAP-T15BLUR.json).
  const contentsBlur = live ? '' : b.type === 'shape' && (d.blur || off) ? `\n    .fe-block-${b.id} .sqs-block { filter: ${d.blur ? `blur(${d.blurPx ?? 15}px)` : 'none'}; }` : '';
  const imageCorner = phone && b.type === 'image' && (b.designMobile.corners || 'corner' in b.designMobile) ? `\n    .fe-block-${b.id} .fluid-image-container { border-radius: ${cornerFor(b, 'mobile').css || '0'} !important; }` : '';
  // An Image's phone Corner stays in the rule: where the editor keeps it is not read.
  if (live && phone) return imageCorner;
  // A Text's Background brings the theme's ink (site.css .sqs-background-enabled), but the page
  // sets that class from desktop alone; a phone that differs sets or drops the ink itself.
  const ink = phone && b.type === 'text' && !d.background !== !b.design?.background
    ? `\n    .fe-block-${b.id} .sqs-block-html${d.background ? ' { --section-ink: var(--text-on-bg); --heading-color: var(--text-on-bg); color: var(--text-on-bg); }' : '.sqs-background-enabled { --section-ink: inherit; --heading-color: inherit; color: inherit; }'}`
    : '';
  return `${imageCorner}
    .fe-block-${b.id} {
      --opacity: ${d.opacity}%;
      --translate-x: ${d.tx}px;
      --translate-y: ${d.ty}px;
      --rotation: ${d.rotate}deg;
      --scale-x: ${d.sx}%;
      --scale-y: ${d.sy}%;
      --skew-x: ${d.kx}deg;
      --skew-y: ${d.ky}deg;
      --origin-x: ${d.ox}%;
      --origin-y: ${d.oy}%;
      --block-transform: ${moved ? TRANSFORM : 'none'};

      opacity: var(--opacity, 1);
      transform: var(--block-transform);
      transform-origin: var(--origin-x) var(--origin-y);${b.type === 'shape' || live ? '' : d.blur ? `\n      ${d.blurKind === 'element' ? 'filter' : 'backdrop-filter'}: blur(${d.blurPx ?? 15}px);${phone && off ? ` ${d.blurKind === 'element' ? 'backdrop-filter' : 'filter'}: none;` : ''}` : off ? '\n      backdrop-filter: none; filter: none;' : ''}
    }${contentsBlur}${live ? '' : d.background ? `\n    .fe-block-${b.id}${b.type === 'stack' ? ' >' : ''} .sqs-block { background-color: ${d.bgClear ? 'transparent' : d.bgColor || (b.type === 'text' ? 'var(--text-bg, rgb(255, 255, 255))' : b.type === 'social' ? 'var(--social-bg, rgb(255, 255, 255))' : 'var(--block-bg, rgb(255, 255, 255))')}; }` : clear ? `\n    .fe-block-${b.id}${b.type === 'stack' ? ' >' : ''} .sqs-block { background-color: transparent; }` : ''}${ink}
  `;
}
export function designCss(b, live = false, rule = null) {
  const base = designRule(b, rule || designFor(b, 'desktop'), false, live);
  if (live) { const phone = b.designMobile ? designRule(b, designFor(b, 'mobile'), true, true) : ''; return phone ? `${base}\n    @media (max-width: 767px) {${phone}}\n  ` : base; }
  return b.designMobile ? `${base}\n    @media (max-width: 767px) {${designRule(b, designFor(b, 'mobile'), true)}}\n  ` : base;
}

// Blend Mode (T15, parity/findings/BLEND.json): on a text block the oracle keeps
// mix-blend-mode: var(--tweak-text-block-blend ) and sets the variable, normal by default.
// Other block types are not measured; they get mix-blend-mode directly.
export const BLEND_MODES = ['Normal', 'Multiply', 'Screen', 'Overlay', 'Darken', 'Lighten', 'Color Dodge', 'Color Burn', 'Hard Light', 'Soft Light', 'Difference', 'Exclusion', 'Hue', 'Saturation', 'Color', 'Luminosity'];
export const BUTTON_SIZE = { primary: 'medium', secondary: 'large', tertiary: 'small' };

// A child's W and H inside its stack (parity/findings/S3.json children): Fill, Hug or a size with
// a unit. A Shape fills both ways by default, others fill across and hug their height.
// Phones keep their own: a phone's W starts at Fill, its H starts at the desktop H, and nothing set on a phone reaches desktop.
export const kidSize = (c, bp = 'desktop') => {
  const h = c.size?.h || (c.type === 'shape' ? 'Fill' : 'Hug');
  return bp === 'mobile' ? { w: c.sizeM?.w || 'Fill', h: c.sizeM?.h || h } : { w: c.size?.w || 'Fill', h };
};
export const kidSizeKey = (bp) => (bp === 'mobile' ? 'sizeM' : 'size');
function kidAttrs(c) {
  const mode = (v) => (v === 'Fill' || v === 'Hug' ? v.toLowerCase() : 'fixed');
  const attrs = [['desktop', ''], ['mobile', 'm']].map(([bp, m]) => { const { w, h } = kidSize(c, bp); return { data: ` data-${m}w="${mode(w)}" data-${m}h="${mode(h)}"`, vars: `${mode(w) === 'fixed' ? `--kid-${m}w:${w};` : ''}${mode(h) === 'fixed' ? `--kid-${m}h:${h};` : ''}` }; });
  // Align Vertically on a Shape with Stretch off moves it inside its box, in each layout (CAP-S3ALIGN.json, CAP-S3ALIGN2.json).
  const aligns = c.type === 'shape' ? [['desktop', ''], ['mobile', 'm']].map(([bp, m]) => (c.layout?.[bp]?.align ? `--kid-${m}align:${c.layout[bp].align};` : '')).join('') : '';
  const vars = attrs[0].vars + attrs[1].vars + aligns;
  const hide = `${c.layout?.desktop?.hidden ? ' data-hide-d' : ''}${c.layout?.mobile?.hidden ? ' data-hide-m' : ''}`;
  return ` data-kid="${escapeHtml(c.id)}"${attrs[0].data}${attrs[1].data}${vars ? ` style="${escapeHtml(vars)}"` : ''}${hide}`;
}
// A stack's direction and position in one layout (parity/findings/S3.json): phones start as a
// column at the top left and keep their own values. Position is stored as left-right and
// top-bottom, so the same tab stays on when the direction changes.
export function stackAxes(b, bp) {
  const s = bp === 'mobile' ? (b.phone || {}) : b;
  return { direction: s.direction || 'column', x: s.posX || 'flex-start', y: s.posY || 'flex-start' };
}
// The oracle's rule for a stack (S3.json): in a row left-right is justify-content and top-bottom
// align-items, in a column the reverse. Fill spreads the children and drops the gap.
export function stackCss(b) {
  const fill = b.gap === 'fill';
  const vars = (bp, spread) => {
    const { direction, x, y } = stackAxes(b, bp), row = direction === 'row';
    return `--stack-flex-direction: ${direction}; --stack-justify-content: ${spread ? 'space-between' : row ? x : y}; --stack-align-items: ${row ? y : x};`;
  };
  const sel = `.sqs-stack-container[data-component-id="${b.id}"]`;
  const p = b.padding;
  const padding = !p ? '' : b.padFour ? `${p.t} ${p.r} ${p.b} ${p.l}` : `${p.t} ${p.l}`;
  const cornerOf = (g) => (g.corners ? g.corners.map((v) => `${v}px`).join(' ') : g.corner ? `${g.corner}px` : '');
  const corner = cornerOf(designFor(b, 'desktop'));
  const own = `${padding ? `padding: ${padding};` : ''}${corner ? `border-radius: ${corner};` : ''}`;
  // A corner set on the phone stays the phone's, like every Design value (PERLAYOUT.json).
  const phoneCorner = cornerOf(designFor(b, 'mobile'));
  const phone = phoneCorner !== corner ? ` #block-${b.id} { border-radius: ${phoneCorner || '0'}; }` : '';
  return `${own ? `#block-${b.id} { ${own} } ` : ''}${sel} { ${vars('desktop', fill)} --stack-gap: ${fill ? 'normal' : `${b.gap ?? 20}px`}; } @media screen and (max-width: 767px) { ${sel} { ${vars('mobile', false)} }${phone} }`;
}

export const STROKE_PX = { S: 2, M: 6, L: 15 };
export const STROKE_PAD = { S: '3%', M: '6%', L: '12%' };
function blendRule(b, g, phone, live = false) {
  const base = b.design || {};
  // Drop Shadow on a shape (SHAPEDESIGN.json): drop-shadow(2px 2px 3px) on the block contents,
  // in the text color as no color is given; its rows set the offsets, blur and colour (shadow-rows.js).
  // Stroke on a text block (parity/findings/STROKE.json): a solid or dashed black border on
  // .sqs-block, 2, 6 or 15px, and padding inside it of 3, 6 or 12% (6% unless set). Corner is
  // ours: the block's corner radius (not measured).
  const on = `.fe-block-${b.id}${b.type === 'stack' ? ' >' : ''} .sqs-block`, boxed = b.type !== 'shape' && b.type !== 'stack' && (g.stroke || g.background);
  const w = g.strokeSize === 'custom' ? g.strokePx ?? 2 : STROKE_PX[g.strokeSize || 'S'];
  const radius = g.corners ? g.corners.map((v) => `${v}px`).join(' ') : `${g.corner || 0}px`;
  const pad = g.pad === 'custom' ? `${g.padY ?? 6}% ${g.padX ?? 6}%` : STROKE_PAD[g.pad || 'M'];
  const inner = b.type === 'social' ? '.sqs-block-content' : b.type === 'form' ? '.form-wrapper' : '.sqs-html-content'; // what the padding goes on
  // Stroke, Corner and Padding (STROKE.json, BLOCKDESIGN.json). A background has the same corner and padding.
  // A video's: on .intrinsic, the Corner on the two above it as well (CAP-T7DESIGN2.json, CAP-T7DESIGN3.json).
  const vAt = `.fe-block-${b.id}`, vBoxed = g.background || g.stroke, vY = g.padY ?? 6, vX = g.padX ?? 6;
  const vPad = !vBoxed ? '0' : g.padFour ? `${g.padT ?? vY}% ${g.padR ?? vX}% ${g.padB ?? vY}% ${g.padL ?? vX}%` : `${vY}% ${vX}%`;
  const video = g.corner || g.corners || vBoxed || phone ? `${vAt} .sqs-block, ${vAt} .sqs-block-content { border-radius: ${radius}; } ${vAt} .intrinsic { border-radius: ${radius}; padding: ${vPad}; background-color: ${g.background && !g.bgClear ? g.bgColor || 'rgb(255, 255, 255)' : 'transparent'}; border: ${g.stroke ? `${g.strokePx ?? 6}px ${g.stroke} ${g.strokeColor || 'rgb(255, 255, 255)'}` : '0'}; }` : '';
  const tl = live && b.type === 'text'; // the frame draws a Text's stroke and corner from its box's attribute (liveStyle)
  const stroke = b.type === 'video' ? video : b.type === 'shape' ? '' : (g.stroke ? tl ? '' : `${on} { border: ${w}px ${g.stroke} ${g.strokeColor || (b.type === 'social' ? 'var(--social-stroke, rgb(0, 0, 0))' : 'var(--block-stroke, rgb(0, 0, 0))')}; border-radius: ${b.type === 'stack' ? `${g.corner || 0}px` : radius}; }` : phone && base.stroke && !tl ? `${on} { border: 0; }` : '')
    + (boxed ? `${g.stroke || tl ? '' : ` ${on} { border-radius: ${radius}; }`} .fe-block-${b.id} { border-radius: ${radius}; } .fe-block-${b.id} ${inner} { padding: ${pad}; }`
      : phone && b.type !== 'shape' && b.type !== 'stack' && (base.stroke || base.background) ? ` .fe-block-${b.id} ${inner} { padding: 0; }${tl ? '' : ` ${on} { border-radius: 0; }`} .fe-block-${b.id} { border-radius: 0; }` : '');
  const drop = g.shadow ? `.fe-block-${b.id} .sqs-block { filter: ${shadowCss(g.shadowColor === FOLLOW_DESKTOP ? { ...g, shadowColor: base.shadowColor } : g)}; }` : phone && base.shadow ? `.fe-block-${b.id} .sqs-block { filter: none; }` : '';
  const shadow = drop + (stroke ? ` ${stroke}` : '');
  const m = g.blend && g.blend !== 'normal' ? g.blend : phone && base.blend && base.blend !== 'normal' ? 'normal' : null;
  if (!m) return shadow;
  if (b.type === 'text') return `${shadow} .fe-block-${b.id} { mix-blend-mode: var(--tweak-text-block-blend ); } .fe-block-${b.id} { --tweak-text-block-blend : ${m}; }`.trim();
  return `${shadow} .fe-block-${b.id} { mix-blend-mode: ${m}; }`.trim();
}
export function blendCss(b, live = false) {
  const base = blendRule(b, b.design || {}, false, live);
  const phone = b.designMobile ? blendRule(b, { ...b.design, ...b.designMobile }, true, live) : '';
  return phone ? `${base} @media (max-width: 767px) { ${phone} }`.trim() : base;
}

// A child's design goes on the block inside its container, so the marks stay square when it turns (S3.json fromLayers.transforms).
function kidDesign(b, c) {
  const css = `${c.design || c.designMobile ? designCss(c) : ''}${blendCss(c)}`;
  if (!css) return '';
  const on = `#block-${b.id}-${c.id}`;
  return `<style class="transform-vars">${styleText(css.replaceAll(`.fe-block-${c.id} .sqs-block`, on).replaceAll(`.fe-block-${c.id}`, on))}</style>`;
}

// A published link that opens a new window carries rel="noopener noreferrer", so the opened page cannot
// reach window.opener. The editor's frame keeps the text as stored (target first, no rel; text-format.js).
// A tag ends at a '>', so the text after the last '>' holds none: reading only up to it keeps every <a open
// there from scanning on to the end, which made a long run of unclosed '<a' quadratic (80,000 took 4.7 s).
export const noopener = (html) => {
  const s = String(html ?? ''), end = s.lastIndexOf('>') + 1;
  return s.slice(0, end).replace(/<a\b[^>]*>/gi, (tag) => (/\starget\s*=\s*["']?_blank\b/i.test(tag) && !/\srel\s*=/i.test(tag) ? tag.replace(/^<a\b/i, '<a rel="noopener noreferrer"') : tag)) + s.slice(end);
};

export function renderBlock(b, model) {
  const blend = blendCss(b, !!liveView);
  const designed = b.design || b.designMobile, rule = liveView ? ruleValues(b) : null, live = rule && designed ? liveStyle(b, liveView, rule) : null;
  const design = (designed ? `<style class="transform-vars">${styleText(designCss(b, !!liveView, rule))}</style>` : '') + (blend ? `<style class="fe-blend">${styleText(blend)}</style>` : '');
  // A block with animations says so on its .sqs-block (ANIMFLOW.json).
  let inner = b.animations?.length ? blockInner(b, model).replace('<div class="sqs-block ', '<div data-has-block-animations="" class="sqs-block ') : blockInner(b, model);
  if (live?.inner) inner = inner.replace(/^<div /, `<div style="${escapeHtml(live.inner)}" `);
  return `<div class="fe-block fe-block-${escapeHtml(b.id)}" data-block-id="${escapeHtml(b.id)}"${scheduleAttrs(b)}${countUpAttr(b, liveView)}${b.animations?.length && siteAnimStyle(model?.siteStyles) ? ' data-site-anim-skip' : ''}${live?.block ? ` style="${escapeHtml(live.block)}"` : ''}>${inner}${design}${columnsCss(b, liveView)}${dropCapCss(b, model?.siteStyles)}</div>`;
}

// Section divider (P5), measured on the oracle (parity/findings/DIVIDER.json, CAP-DIVSHAPES.json):
// the default shape is a wave across the full width in a 6vw band at the section bottom. These
// are the band-relative heights of its edge at 41 even steps, sampled at 1600px and the same at
// 375 and 1280px. The background is clipped along the edge and a 6px stroke follows it.
export const DIVIDER_EDGE = [0.5, 0.438, 0.375, 0.313, 0.253, 0.196, 0.143, 0.097, 0.061, 0.037, 0.03, 0.04, 0.064, 0.1, 0.147, 0.2, 0.257, 0.318, 0.379, 0.443,
  0.505, 0.569, 0.631, 0.693, 0.753, 0.81, 0.864, 0.91, 0.947, 0.972, 0.98, 0.973, 0.95, 0.914, 0.868, 0.815, 0.757, 0.698, 0.636, 0.573, 0.51];
// The other shapes (parity/findings/CAP-DIVSHAPES.json): the edge of one period as [phase, height],
// read along the oracle's stroke at a 96px band. Each repeats at its width.
export const DIVIDER_SHAPES = { ...{ rounded: [[0.0001,0.022],[0.049,0.194],[0.1052,0.37],[0.1634,0.53],[0.2199,0.666],[0.2744,0.777],[0.3287,0.867],[0.3822,0.935],[0.4312,0.978],[0.4634,0.994],[0.4956,1],[0.5278,0.996],[0.56,0.981],[0.5948,0.955],[0.6288,0.92],[0.6633,0.875],[0.6989,0.819],[0.7768,0.666],[0.8514,0.483],[0.9274,0.261],[0.9991,0.014]], soft: [[0,0.014],[0,0.364],[0.0049,0.645],[0.0147,0.836],[0.0295,0.95],[0.0393,0.982],[0.0503,0.998],[0.9497,0.998],[0.9607,0.982],[0.9705,0.95],[0.9853,0.836],[0.9951,0.645],[1,0.364],[1,0.014]], slanted: [[0,0.998],[0.999,0.014]], scalloped: [[0.001,0.999],[0.0838,0.999],[0.1623,0.991],[0.2301,0.974],[0.2957,0.948],[0.3785,0.899],[0.4595,0.832],[0.5396,0.75],[0.6246,0.646],[0.716,0.516],[0.8048,0.374],[0.8998,0.208],[1,0.017]], jagged: [[0,0.016],[0.7484,1],[0.9994,0.014]], pointed: [[0,0.997],[0.4986,0.014],[0.9991,1]] }, wavy: DIVIDER_EDGE.map((r, k) => [k / (DIVIDER_EDGE.length - 1), r]) };
export const DIVIDER_SHAPE_NAMES = [['none', 'No Shape'], ['rounded', 'Rounded Shape'], ['soft', 'Soft Corners Shape'], ['slanted', 'Slanted Shape'], ['scalloped', 'Scalloped Shape'], ['wavy', 'Wavy Shape'], ['jagged', 'Jagged Shape'], ['pointed', 'Pointed Shape']];
// Width S 5vw, M 20vw, L 100vw (custom 1 to 150); Height S 2vw, M 6vw, L 12vw (custom 1 to 150).
export const DIVIDER_WIDTHS = { S: 5, M: 20, L: 100 };
export const DIVIDER_HEIGHTS = { S: 2, M: 6, L: 12 };
// Stroke (parity/findings/DIVOPTS.json): none, solid or dashed (5px dash, 21px gap, square
// caps, measured at 6px); thickness S 2px, M 6px (default), L 15px, or custom 1 to 50.
export const DIVIDER_THICKNESS = { S: 2, M: 6, L: 15 };
export const dividerBand = (s) => ((s.dividerShape || 'wavy') === 'none' ? 0 : s.dividerHeight ?? 6);
// Which Flip buttons a shape shows, and how it mirrors: Scalloped is drawn mirrored until Flip Y Axis is pressed.
export const DIVIDER_FLIPS = { rounded: ['X'], soft: ['X'], slanted: ['Y'], scalloped: ['Y', 'X'], wavy: ['X'], jagged: ['Y', 'X'], pointed: ['X'] };
const dividerMirrored = (s) => !!s.dividerFlipY !== (s.dividerShape === 'scalloped');
// Soft Corners is one piece across the section: no Width or Alignment, and its corners grow with the Height.
const fixedWidth = (s) => s.dividerShape === 'soft';
// Alignment moves the edge A/2 px left at any window size; a mirrored shape moves right.
export const dividerShift = (s) => (fixedWidth(s) ? 0 : ((dividerMirrored(s) ? 1 : -1) * (s.dividerAlign || 0)) / 2);
// The edge across the section, left to right, as [share of the width, height in the band]. Phase
// .5 sits at the middle and a period is dividerWidth vw wide. Flip X mirrors the height over the
// shape's own middle, Flip Y the whole edge over the section's middle. It reaches past the sides
// by what the narrowest window would show of the alignment.
export function dividerEdge(s) {
  const pts = DIVIDER_SHAPES[s.dividerShape || 'wavy'];
  if (!pts) return null;
  const ys = pts.map((q) => q[1]), mirror = s.dividerFlip ? Math.min(...ys) + Math.max(...ys) : null;
  const height = (r) => (mirror == null ? r : +(mirror - r).toFixed(3));
  if (fixedWidth(s)) {
    const k = dividerBand(s) / 6;
    return pts.map(([x, r]) => [x < 0.5 ? Math.min(0.5, x * k) : Math.max(0.5, 1 - (1 - x) * k), height(r)]);
  }
  const p = (s.dividerWidth ?? 100) / 100, m = s.dividerAlign ? Math.abs(s.dividerAlign) / 640 : 0;
  const out = [];
  for (let k = Math.floor((-m - 0.5) / p); k <= Math.ceil((1 + m - 0.5) / p); k++) {
    if (0.5 + (k + 0.5) * p <= -m || 0.5 + (k - 0.5) * p >= 1 + m) continue;
    for (const [ph, r] of pts) out.push([0.5 + (k + ph - 0.5) * p, height(r)]);
  }
  return dividerMirrored(s) ? out.map(([x, r]) => [1 - x, r]).reverse() : out;
}
const dividerClip = (s) => {
  const edge = dividerEdge(s);
  if (!edge) return '';
  const h = dividerBand(s), shift = dividerShift(s);
  const x = (v) => (shift ? `calc(${+(v * 100).toFixed(3)}% + ${shift}px)` : `${+(v * 100).toFixed(3)}%`);
  return `polygon(0 0, 100% 0, ${edge.map(([v, r]) => `${x(v)} calc(100% - ${+(h * (1 - r)).toFixed(3)}vw)`).reverse().join(', ')})`;
};
const dividerSvg = (s) => {
  const style = s.dividerStroke || 'solid';
  if (style === 'none') return '';
  const t = s.dividerThickness, w = typeof t === 'number' ? t : DIVIDER_THICKNESS[t || 'M'];
  const edge = dividerEdge(s), shift = dividerShift(s);
  const d = edge ? `M${edge.map(([v, r]) => `${+v.toFixed(4)} ${r}`).join(' L')}` : 'M0 1 L1 1';
  return `<svg class="section-divider-stroke" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"${shift ? ` style="transform: translateX(${shift}px);"` : ''}><path d="${d}" style="stroke-width: ${w}px;${style === 'dashed' ? ' stroke-dasharray: 5px 21px;' : ''}${s.dividerColor ? ` stroke: ${escapeHtml(s.dividerColor)};` : ''}" /></svg>`;
};
// Art tiles (P5, parity/findings/CAP-DIVSHAPES.json, art): the oracle draws these with WebGL.
// Ours are stand-ins in CSS from the same color rows, not its pictures.
export const ART = [
  ['surface', 'Surface', ['First color', 'Second color', 'Third color', 'Fourth color'], (c) => `linear-gradient(170deg, ${c[0]}, ${c[2]} 40%, ${c[1]} 70%, ${c[3]})`],
  ['conic', 'Conic', ['First color', 'Second color', 'Fog color'], (c) => `radial-gradient(circle at 42% 66%, ${c[1]} 0 12%, transparent 30%), ${c[2]}`],
  ['bokeh', 'Bokeh', ['First color', 'Second color', 'Background color', 'Light color'], (c) => `radial-gradient(circle at 30% 30%, ${c[3]} 0 2%, transparent 3%), radial-gradient(circle at 70% 60%, ${c[0]} 0 3%, transparent 4%), radial-gradient(circle at 55% 20%, ${c[1]} 0 2%, transparent 3%), ${c[2]}`],
  ['images', 'Images', ['Image tint', 'Background color'], (c) => `radial-gradient(circle at 25% 35%, ${c[0]} 0 8%, transparent 8%), radial-gradient(circle at 70% 65%, ${c[0]} 0 6%, transparent 6%), ${c[1]}`],
  ['contours', 'Contours', ['Start color', 'End color'], (c) => `repeating-radial-gradient(circle at 0 100%, ${c[1]} 0 8%, ${c[0]} 8% 16%)`],
  ['gradient', 'Gradient', ['Start color', 'End color'], (c) => `linear-gradient(135deg, ${c[0]}, ${c[1]})`],
  ['gradient2', 'Gradient', ['Start color', 'End color'], (c) => `radial-gradient(circle, ${c[1]}, ${c[0]})`],
  ['shapes', 'Shapes', ['Shape color', 'Background color'], (c) => `repeating-linear-gradient(45deg, ${c[0]} 0 6px, transparent 6px 60px), ${c[1]}`],
  ['isometric', 'Isometric', ['Start color', 'End color'], (c) => `repeating-linear-gradient(60deg, ${c[0]} 0 40px, ${c[1]} 40px 80px)`],
];
const ART_PALETTE = ['#F2B8B4', '#FFCF5A', '#FFFFFF', '#B564F7'];
export const artDefaults = (name) => (ART.find((a) => a[0] === name)?.[2] || []).map((_, k) => ART_PALETTE[k]);
export const artCss = (name, colors) => ART.find((a) => a[0] === name)?.[3](colors) ?? '';
// Video filter: the strength is 0 to 100; what it does to a video needs an upload on the oracle (0005), so this mapping is ours.
const FILTERS = { Blur: (v) => `blur(${v / 5}px)`, Brightness: (v) => `brightness(${100 + v}%)`, Contrast: (v) => `contrast(${100 + v}%)`, Invert: (v) => `invert(${v}%)`, Opacity: (v) => `opacity(${100 - v}%)`, Saturate: (v) => `saturate(${100 + v}%)`, Sepia: (v) => `sepia(${v}%)` };
const bgMedia = (s, model) => {
  if (s.bgKind === 'Gradient' && s.bgGradient) return gradientBgHtml(s);
  if (s.bgKind === 'Slideshow') return slidesBgHtml(s, bgOverlayHtml(s)); // section-bg-slides.js
  if (s.bgKind === 'Art' && s.bgArt) return `<div class="section-background-art" data-art="${escapeHtml(s.bgArt.name)}" style="background: ${escapeHtml(artCss(s.bgArt.name, s.bgArt.colors))};"></div>`;
  if (s.bgKind === 'Video' && !s.bgVideo && s.bgVideoLink) return linkedBgHtml(s, !liveView && cookieGated(model)); // a YouTube or Vimeo link (section-bg-video-link.js)
  if (s.bgKind === 'Video' && s.bgVideo) {
    const filter = s.bgFilter && FILTERS[s.bgFilter] ? FILTERS[s.bgFilter](s.bgFilterStrength || 0) : '';
    return `<video class="section-background-image section-background-video" muted loop autoplay playsinline src="${escapeHtml(s.bgVideo)}"${filter ? ` style="filter: ${filter};"` : ''}${s.bgSpeed && s.bgSpeed !== 1 ? ` onloadedmetadata="this.playbackRate=${+s.bgSpeed}"` : ''}></video>${s.bgFallback ? `<img class="section-background-image section-background-fallback" alt="" src="${escapeHtml(s.bgFallback)}"${lazyAttrs()}>` : ''}`;
  }
  // The picture's focal point and overlay (section-bg-look.js), its kept main colour while it loads (image-tint.js).
  return s.bgKind !== 'Video' && s.bgKind !== 'Art' && s.bgKind !== 'Gradient' && s.bgImage ? `<img class="section-background-image" alt="" src="${escapeHtml(s.bgImage)}"${withTint(bgFocalStyle(s), s.bgTint)}${zoomOn(s) ? ' data-kb' : ''}${lazyAttrs()}${tintOnload(s.bgTint, 'this')}>${bgOverlayHtml(s)}` : '';
};

// A published page (page.html, Export) fetches the pictures below its first section as the visitor scrolls; the first
// section loads at once so the top does not flash. The editor's canvas (liveView set) loads every picture.
let lazyPics = false;
const lazyAttrs = () => (lazyPics ? ' loading="lazy" decoding="async"' : '');
export function renderSection(s, model, index = 0) {
  const was = lazyPics;
  lazyPics = !liveView && index > 0;
  // The published page's new-tab links say so to screen readers; the editor canvas stays as it is.
  try { return liveView ? sectionHtml(s, model) : newTabLinks(sectionHtml(s, model)); } finally { lazyPics = was; }
}
function sectionHtml(s, model) {
  // Section settings (P3, P4, P5): height S/M/L, vertical alignment, content width, background width.
  const cls = [
    'page-section',
    // Two Map-mix layouts leave a section with no height class at all, and so no padding (CAP-U10ROWS-A.json).
    s.height === 'none' ? '' : `section-height--${s.height || 'medium'}`,
    `vertical-alignment--${s.valign || 'middle'}`,
    `content-width--${s.contentWidth || 'wide'}`,
    `horizontal-alignment--${s.halign || 'center'}`,
    `background-width--${s.bgWidth || 'full-bleed'}`,
    s.divider ? 'has-section-divider' : '',
    s.flat && !s.gutter && s.height !== 'custom' ? 'section-pad--flat' : '',
    s.gutter ? 'section-pad--gutter' : '',
    liveView ? '' : viewHideClass(s), // Hide on Mobile / Desktop: site.css hides it at that width; the canvas keeps it to edit
  ].filter(Boolean).join(' ');
  const themeName = (s.theme || '').replace(/^theme-/, '');
  const vars = [s.height === 'custom' ? `--custom-height: ${s.flat ? 0 : s.customHeight ?? 0};` : '', s.divider && dividerBand(s) !== 6 ? `--divider-h: ${dividerBand(s)}vw;` : ''].filter(Boolean).join(' ');
  const style = vars ? ` style="${escapeHtml(vars)}"` : '';
  return `<section class="${escapeHtml(cls)}"${s.anchor ? ` id="${escapeHtml(s.anchor)}"` : ''} data-section-id="${escapeHtml(s.id)}" data-section-theme="${escapeHtml(themeName)}"${style}><div class="section-background"${s.divider && dividerClip(s) ? ` style="clip-path: ${dividerClip(s)};"` : ''}>${bgMedia(s, model)}${patternBgHtml(s)}</div>${s.divider ? dividerSvg(s) : ''}<div class="content-wrapper"><div class="content"><style data-fe-css>${styleText(sectionCss(s))}</style><div class="fluid-engine fe-${escapeHtml(s.id)}">${s.blocks.map((b) => renderBlock(b, model)).join('')}</div></div></div></section>`;
}

// Site header (P7), measured on the oracle (parity/findings/P7.json): it lies over the
// first section; desktop is the title's line height plus 3vw above and below, phones a
// 40px row (the menu button) plus 6vw. A small script switches to the phone header when
// title, menu and actions no longer fit, and pads the first section by the header's
// height, as the oracle's own script does. Spacing: 4vw sides, 1.3vw between menu
// items, 2vw before the actions.
// The header takes the first section's theme (parity/findings/CAP-HEADERTHEME.json).
export const headerTheme = (model) => (model.sections?.[0]?.theme || '').replace(/^theme-/, '');
// The menu button names the nav it opens (aria-controls), so assistive tech links the two.
// The page a nav link opens: /about is about, / is home; any other link is none.
const navPage = (href) => { const m = /^\/([a-z0-9-]*)\/?(?=[?#]|$)/.exec(href || ''); return m ? m[1] || 'home' : null; };
// current is the slug of the page shown ('home' for the bare page); its nav link carries aria-current.
export function renderHeader(h, theme = '', current = '') {
  if (!h) return '';
  const nav = (h.nav || []).map((n) => `<a class="header-nav-item" href="${escapeHtml(safeHref(n.href) || '#')}"${current && navPage(n.href) === current ? ' aria-current="page"' : ''}>${escapeHtml(n.label)}</a>`).join('');
  const actions = (h.actions || []).map((n) => `<a class="header-action" href="${escapeHtml(safeHref(n.href) || '#')}">${escapeHtml(n.label)}</a>`).join('');
  return `<header class="site-header" id="header" data-section-theme="${escapeHtml(theme)}" data-collapse-below="${escapeHtml(h.collapseBelow || 817)}"${headerFixedAttr(h)}>${headerFixedCss(h.fixed) && `<style>${styleText(headerFixedCss(h.fixed))}</style>`}<div class="header-inner"><a class="header-title" href="/">${escapeHtml(h.title)}</a><nav class="header-nav" id="header-nav" aria-label="Main">${nav}</nav><div class="header-actions">${actions}</div><button class="header-burger" type="button" aria-label="Open Menu" aria-controls="header-nav"><span></span><span></span></button></div></header>`;
}

export const HEADER_SCRIPT = `(() => {
  const header = document.getElementById('header');
  if (!header) return;
  const fit = () => {
    header.classList.remove('is-collapsed');
    const inner = header.querySelector('.header-inner');
    // The oracle switched at 817px for this title and menu (measured): the width is stored on
    // the header as a floor; header-fit.js, appended, collapses it wider too when the row does not fit.
    if (window.innerWidth < Number(header.dataset.collapseBelow || 817)) header.classList.add('is-collapsed');
    // An Announcement Bar (announcement-bar.js) sits above the header in the flow: the header moves down by its height.
    const bar = document.querySelector('.fe-announcement');
    header.style.top = bar && !bar.hidden ? bar.getBoundingClientRect().height + 'px' : '';
    const first = document.querySelector('main#page .page-section');
    if (first) first.style.paddingTop = header.getBoundingClientRect().height + 'px';
  };
  fit();
  addEventListener('resize', fit);
  document.fonts && document.fonts.ready.then(fit);
  // The header's height can change with no resize: a reader's text size or text spacing set while the page is open. At
  // 320 with 200 % text the phone title then wrapped to two lines and its second lay on the first heading (scout 18: About
  // by 52 px, Home by 44). So the first section's padding follows the header's own height, as it is at load. Not while the
  // phone menu is open over the whole window. The canvas runs this after every render: an observer whose header is gone stops.
  if (window.ResizeObserver) {
    const ro = new window.ResizeObserver(() => {
      if (!header.isConnected) { ro.disconnect(); return; }
      const first = document.querySelector('main#page .page-section');
      if (first && !header.classList.contains('is-menu-open')) first.style.paddingTop = header.getBoundingClientRect().height + 'px';
    });
    ro.observe(header);
  }
})();
${HEADER_FIT_SCRIPT}`;

// On a published page the collapsed header's button shows and hides the menu (CAP-COVERAGE.json names it
// 'Open Menu' and 'Close Menu'); Escape closes it too. The editor frame does not run this.
// header-menu.js, appended, slides the menu open, holds the page still and closes it on a press outside.
export const MENU_SCRIPT = `(() => {
  const header = document.getElementById('header'), b = header && header.querySelector('.header-burger');
  if (!b) return;
  const set = (open) => { header.classList.toggle('is-menu-open', open); b.setAttribute('aria-expanded', String(open)); b.setAttribute('aria-label', open ? 'Close Menu' : 'Open Menu'); header.feMenuMoved?.(open); };
  const isOpen = () => header.classList.contains('is-menu-open');
  // While open, Tab goes round the menu's links and the button: the first link takes the focus on open,
  // and closing gives it back to the button (ours, J14).
  const ring = () => [...header.querySelectorAll('.header-nav a, .header-actions a'), b];
  set(false);
  b.addEventListener('click', () => { const open = !isOpen(); set(open); (open ? ring()[0] : b).focus(); });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !isOpen()) return;
    const r = ring(), i = r.indexOf(document.activeElement), n = i < 0 ? 0 : i + (e.shiftKey ? -1 : 1);
    if (i < 0 || n < 0 || n >= r.length) { e.preventDefault(); r[(n + r.length) % r.length].focus(); }
  });
  // Escape folds an open menu away and gives the focus back to the button.
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && header.classList.contains('is-menu-open')) { set(false); b.focus(); } });
  addEventListener('resize', () => { if (!header.classList.contains('is-collapsed')) set(false); });
  // Following a menu link (an #anchor on this page too) folds the menu away.
  header.addEventListener('click', (e) => { if (e.target.closest('.header-nav a, .header-actions a')) set(false); });
})();
${HEADER_MENU_SCRIPT}`;

// The player's own buttons and keys, on a published page and in preview. In edit mode a click there selects, and
// `live` says no. The published page gets this function's own text.
export function bindVideoPlayer(document, live = () => true, calm = false, keys = videoKey, bounds = videoTrimBounds) {
  // The published page and the export pass calm: a visitor who asked for less motion gets no autoplay, on a block
  // video or a section background; a block video's Play button still starts it. Inferred, not read on the oracle.
  if (calm && document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    for (const v of document.querySelectorAll('video[autoplay]')) { v.removeAttribute('autoplay'); v.autoplay = false; v.pause(); }
  }
  const vpOf = (e) => e.target.closest('.native-video-player');
  // vpClose(keep) closes every menu but the one inside the player keep.
  const vpClose = (keep) => { for (const m of document.querySelectorAll('.vp-menu')) { if (m.closest('.native-video-player') === keep) continue; m.hidden = true; m.querySelector('.vp-home').hidden = false; m.querySelector('.vp-speeds').hidden = true; m.closest('.native-video-player').querySelector('[data-vp="settings"]').setAttribute('aria-expanded', 'false'); } };
  // The rows of the list that shows, Settings or Speed. Opening or swapping a list focuses its first row.
  const vpRows = (menu) => [...menu.querySelectorAll('[role="menu"]:not([hidden]) .vp-row')];
  // Escape closes the menus; if the focus was inside one, it goes back to that player's Settings button.
  // ArrowDown and ArrowUp go round the rows of the list that has the focus.
  document.addEventListener('keydown', (e) => {
    const held = document.activeElement?.closest?.('.vp-menu');
    if (held && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { const rows = vpRows(held), at = rows.indexOf(document.activeElement); rows[(at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length]?.focus(); e.preventDefault(); return; }
    // With the focus in a player (not its menu), its keys (video-keys.js).
    const foc = document.activeElement, kp = !held && live() && foc?.closest?.('.native-video-player');
    if (kp && !e.ctrlKey && !e.metaKey && !e.altKey && keys(e, kp, foc, document, bounds)) { e.preventDefault(); return; }
    if (e.key !== 'Escape') return;
    const open = [...document.querySelectorAll('.vp-menu')].some((m) => !m.hidden);
    vpClose(); held?.closest('.native-video-player')?.querySelector('[data-vp="settings"]')?.focus();
    // An open menu takes this Escape alone: in the editor, Preview stays on (its Escape listener on the frame comes after this one).
    if (open) e.stopImmediatePropagation();
  });
  // Each button's name says what a press will do (VIDEOPLAYER.json).
  const name = (p, k, label) => p?.querySelector(`[data-vp="${k}"]`)?.setAttribute('aria-label', label);
  for (const t of ['play', 'pause', 'ended']) document.addEventListener(t, (e) => { const p = e.target.closest?.('.native-video-player'); p?.classList.toggle('is-playing', t === 'play'); name(p, 'play', t === 'play' ? 'Pause' : 'Play'); }, true);
  // While muted the Volume slider sits at 0; otherwise it shows the video's volume. A screen reader reads it as '35%' or 'Muted', not 0.35.
  document.addEventListener('volumechange', (e) => { const p = e.target.closest?.('.native-video-player'), s = p?.querySelector('.vp-volume'); name(p, 'mute', e.target.muted ? 'Unmute' : 'Mute'); if (s) { s.value = e.target.muted ? 0 : e.target.volume; s.setAttribute('aria-valuetext', e.target.muted ? 'Muted' : `${Math.round(e.target.volume * 100)}%`); } }, true);
  document.addEventListener('fullscreenchange', () => { for (const p of document.querySelectorAll('.native-video-player')) name(p, 'fullscreen', document.fullscreenElement === p ? 'Exit fullscreen' : 'Enter fullscreen'); });
  document.addEventListener('click', (e) => {
    if (!live()) return;
    // An embedded video's Custom thumbnail: a press puts the player in its place.
    const shot = e.target.closest?.('.fe-embed-thumb');
    if (shot) { shot.outerHTML = shot.dataset.embedPlayer; return; }
    // A press outside a player closes the menu open in it.
    const p = vpOf(e); vpClose(p); if (!p) return;
    const v = p.querySelector('video'), act = e.target.closest('[data-vp]')?.dataset.vp, menu = p.querySelector('.vp-menu');
    const swap = e.target.closest('[data-vp-menu]'), rate = e.target.closest('[data-vp-rate]');
    if (swap || rate) {
      if (rate) { v.playbackRate = Number(rate.dataset.vpRate); menu.querySelectorAll('[data-vp-rate]').forEach((r) => r.setAttribute('aria-checked', String(r === rate))); menu.querySelector('.vp-now').textContent = rate.textContent; }
      const list = swap?.dataset.vpMenu === 'speed';
      menu.querySelector('.vp-home').hidden = list; menu.querySelector('.vp-speeds').hidden = !list;
      vpRows(menu)[0]?.focus();
      return;
    }
    if (act === 'settings') { const open = menu.hidden; vpClose(); if (open) { menu.hidden = false; e.target.closest('[data-vp]').setAttribute('aria-expanded', 'true'); vpRows(menu)[0]?.focus(); } return; }
    if (e.target.closest('.vp-menu')) return;
    if (menu && !menu.hidden) { vpClose(); return; }
    if (act === 'mute') v.muted = !v.muted;
    else if (act === 'fullscreen') { if (document.fullscreenElement === p) document.exitFullscreen?.(); else p.requestFullscreen?.(); }
    else if (act === 'seek' || act === 'volume') return;
    else if (v.paused) v.play(); else v.pause();
  });
  document.addEventListener('input', (e) => {
    const p = live() && vpOf(e); if (!p) return;
    const v = p.querySelector('video'), act = e.target.dataset.vp;
    const [from, end] = bounds(v), len = end - from;
    if (act === 'seek' && Number.isFinite(len)) v.currentTime = from + e.target.value / 100 * len;
    // Moving Volume above 0 unmutes the video (they start muted); 0 mutes it.
    if (act === 'volume') { v.volume = Number(e.target.value); v.muted = v.volume === 0; }
  });
  // Metadata sets the text too, so an unplayed video's slider reads '0:00 of 1:05', not a bare 0.
  const seekText = (e) => {
    const p = e.target.closest?.('.native-video-player'), s = p?.querySelector('.vp-seek'), [from, end] = s ? bounds(e.target) : [], len = end - from;
    if (!s || !Number.isFinite(len)) return;
    const now = Math.max(0, Math.min(len, e.target.currentTime - from));
    s.value = len > 0 ? now / len * 100 : 0;
    // A screen reader reads the slider as a time, '0:12 of 1:05', not as a percent.
    const t = (x) => { x = Math.floor(x); const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, sec = String(x % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`; };
    s.setAttribute('aria-valuetext', `${t(now)} of ${t(len)}`);
    // Full controls show it too, '0:12 / 1:05', hidden from a screen reader, which has the slider's text.
    const shown = p.querySelector('.vp-time');
    if (shown) shown.textContent = `${t(now)} / ${t(len)}`;
  };
  // A recorded clip learns its length late, so durationchange writes the time too.
  for (const k of ['timeupdate', 'loadedmetadata', 'durationchange']) document.addEventListener(k, seekText, true);
}
// Starting a video with sound pauses any other playing with sound (video-solo.js).
export const VIDEO_SCRIPT = `(${bindVideoPlayer})(document, undefined, true, ${videoKey}, ${videoTrimBounds});\n(${soloVideos})(document);`;

// The path of a rectangle with corners, as read (CAP-T6CORNERS.json). W and H are the box in whole px, w the
// stroke, radii top left, top right, bottom right, bottom left. Radii that don't fit shrink together as
// CSS's do, by the box with its stroke, and then each loses half the stroke.
export const rectPath = (W, H, radii, w) => {
  const half = w / 2, L = -half, T = -half, R = W + half, B = H + half, n = (v) => +v.toFixed(3);
  const [a, b, c, d] = radii, f = Math.min(1, (W + w) / (a + b || 1), (W + w) / (c + d || 1), (H + w) / (a + d || 1), (H + w) / (b + c || 1));
  const [tl, tr, br, bl] = radii.map((r) => Math.max(0, r * f - half));
  const arc = (r, x, y) => (r ? ` A${n(r)},${n(r)} 0 0 1 ${n(x)},${n(y)}` : '');
  return `M${n(W / 2)},${n(T)} H${n(R - tr)}${arc(tr, R, T + tr)} V${n(B - br)}${arc(br, R - br, B)} H${n(L + bl)}${arc(bl, L, B - bl)} V${n(T + tl)}${arc(tl, L + tl, T)} Z`;
};
// Draws those paths now and whenever their box changes, on any page. Its own code goes in a script, so it takes rectPath.
export function watchShapeRects(doc, path) {
  const win = doc.defaultView, seen = new WeakSet();
  const draw = (svg) => {
    const p = svg.querySelector('path[data-rect]');
    if (p && svg.clientWidth) p.setAttribute('d', path(svg.clientWidth, svg.clientHeight, p.dataset.rect.split(' ').map(Number), Number(p.dataset.w)));
  };
  const ro = new win.ResizeObserver((all) => all.forEach((e) => draw(e.target)));
  const scan = () => {
    for (const p of doc.querySelectorAll('path[data-rect]')) {
      const svg = p.closest('svg');
      draw(svg);
      if (!seen.has(svg)) { seen.add(svg); ro.observe(svg); }
    }
  };
  new win.MutationObserver(scan).observe(doc.documentElement, { childList: true, subtree: true });
  scan();
}
export const SHAPE_SCRIPT = `(${watchShapeRects})(document, ${rectPath});`;

// On a published page a title opens and closes its item, one at a time unless the block allows
// more. This behaviour is inferred from the block's labels, not measured on a published page.
export const ACCORDION_SCRIPT = `document.addEventListener('click', (e) => {
  const b = e.target.closest('.accordion-item__click-target');
  if (!b || (window.frameElement && !document.body.classList.contains('is-preview'))) return; // while editing a press selects
  const li = b.closest('.accordion-item'), open = !li.hasAttribute('data-is-open'), ul = li.parentElement;
  if (open && ul.dataset.shouldAllowMultipleOpenItems !== 'true') for (const o of ul.querySelectorAll('[data-is-open]')) { o.removeAttribute('data-is-open'); o.querySelector('.accordion-item__click-target').setAttribute('aria-expanded', 'false'); }
  if (open) li.setAttribute('data-is-open', 'true'); else li.removeAttribute('data-is-open');
  b.setAttribute('aria-expanded', String(open));
  // On the published page the address names the open item, so it can be shared; replaceState keeps Back clean
  // and fires no hashchange. Closing the item the address names clears it. Preview and a frame leave it alone.
  if ((window.top !== window && window.__feTop !== true) || !b.id) return; // __feTop: the sealed published page (published-seal.js)
  let named = '';
  try { named = decodeURIComponent(location.hash.slice(1)); } catch {}
  if (open) history.replaceState(history.state, '', '#' + encodeURIComponent(b.id));
  else if (named === b.id) history.replaceState(history.state, '', location.pathname + location.search);
});
// The WAI-ARIA accordion keys: the arrows move between a block's titles, wrapping round; Home and End go to the ends.
document.addEventListener('keydown', (e) => {
  const step = { ArrowDown: 1, ArrowUp: -1, Home: 0, End: 0 }[e.key];
  const b = e.target.closest?.('.accordion-item__click-target');
  if (step === undefined || !b || e.altKey || e.ctrlKey || e.metaKey || (window.frameElement && !document.body.classList.contains('is-preview'))) return;
  const all = [...b.closest('.accordion-item').parentElement.children].map((li) => li.querySelector('.accordion-item__click-target')).filter(Boolean);
  const i = all.indexOf(b), n = all.length;
  const to = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + step + n) % n;
  e.preventDefault();
  all[to].focus();
});
// A link ending in a title's id, page.html#button-<block>-2, opens that item and shows it, on load and on a later hashchange.
{
  const openFromHash = () => {
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const b = id && document.getElementById(id);
    if (!b || !b.classList.contains('accordion-item__click-target') || (window.frameElement && !document.body.classList.contains('is-preview'))) return;
    const li = b.closest('.accordion-item'), ul = li.parentElement;
    if (ul.dataset.shouldAllowMultipleOpenItems !== 'true') for (const o of ul.querySelectorAll('[data-is-open]')) if (o !== li) { o.removeAttribute('data-is-open'); o.querySelector('.accordion-item__click-target').setAttribute('aria-expanded', 'false'); }
    li.setAttribute('data-is-open', 'true');
    b.setAttribute('aria-expanded', 'true');
    b.scrollIntoView({ block: 'start' });
  };
  openFromHash();
  window.addEventListener('hashchange', openFromHash);
}
${ACCORDION_MOTION_SCRIPT}
${READ_MORE_SCRIPT}
${TOKEN_SCRIPT}`;

// A published Map's Zoom in and Zoom out (ours, not read on the oracle): a press moves one step along MAP_ZOOMS and rescales the
// drawn map about the view's centre, keeping a pan (map-pan.js placeMap). The saved zoom stays as it is; a button at its end
// of the ladder is greyed.
function bindMapZoom(doc, last, place) {
  doc.addEventListener('click', (e) => {
    const btn = e.target.closest?.('.fe-map-controls [data-map-step]');
    if (!btn || (doc.defaultView.frameElement && !doc.body.classList.contains('is-preview'))) return; // while editing a press selects
    const pm = btn.closest('.page-map'), saved = Number(JSON.parse(pm.dataset.context || '{}').location?.mapZoom ?? 12);
    const was = Math.max(0, Math.min(last, pm.dataset.mapAt !== undefined ? Number(pm.dataset.mapAt) : saved));
    const at = Math.max(0, Math.min(last, was + Number(btn.dataset.mapStep)));
    if (at === was) return;
    pm.dataset.mapAt = String(at);
    place(pm, last);
    for (const b of pm.querySelectorAll('[data-map-step]')) {
      const end = Number(b.dataset.mapStep) > 0 ? at >= last : at <= 0;
      if (end) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
    }
  });
}
export const MAP_SCRIPT = `(${bindMapZoom})(document, ${MAP_ZOOMS.length - 1}, ${placeMap});\n${MAP_PAN_SCRIPT(MAP_ZOOMS.length - 1)}`;

// Reading time on (model.readingTime, page-stats.js): 'n min read' under the first heading, never on the editor's canvas.
export function renderPage(model) {
  const html = model.sections.map((s, i) => renderSection(s, model, i)).join('\n');
  return model.readingTime && !liveView ? withReadingLine(html, model) : html;
}

// The site footer: Fluid Engine sections of their own (P7). A published page (`pager` { current, pages, hrefOf }, page-pager.js)
// with Page Links on puts its Previous and Next links above it; the editor's canvas gives no pager and draws none.
export function renderFooter(model, pager = null) {
  const links = pager && model.pageLinks ? pagerHtml(pagerLinks(model.header?.nav, pager.current, pager.pages, pager.hrefOf)) : '';
  if (!model.footer?.length) return links;
  return `${links}<footer class="sections" id="footer-sections">${footerSectionsHtml(model, renderSection)}</footer>`;
}

// The page's description for search and link previews (ours, not read on the oracle): the model's own, else the
// first paragraph's plain text cut at a word under 160 characters. '' when the page has neither. The first paragraph is
// the one the page shows first: hidden sections are skipped, and blocks are read by desktop row, then column, as
// pageMarkdown reads them (export-markdown.js). An address in it is written "ada [at] x [dot] io" (email-guard.js), as
// the guarded page reads. The cut counts whole characters, so an emoji is never halved. llms.txt reserves one for an ellipsis.
const descAt = (b) => b.layout?.desktop?.area || [0, 0];
const descOrder = (x, y) => descAt(x)[0] - descAt(y)[0] || descAt(x)[1] - descAt(y)[1];
// The first /<p\b[^>]*>([\s\S]*?)<\/p>/i match, found in one pass. That regex read on to the text's end from every '<p'
// with no '>' or no '</p>' after it, so a long run of them took time growing with its square. The first '<p\b' decides:
// its tag ends at the next '>', and its text at the first '</p>' after that; if either is missing, no later '<p' has one.
const firstParagraph = (html) => {
  const open = /<p\b/i.exec(html);
  const gt = open ? html.indexOf('>', open.index + 2) : -1;
  if (gt < 0) return null;
  const close = /<\/p>/gi;
  close.lastIndex = gt + 1;
  const end = close.exec(html);
  return end ? [html.slice(open.index, end.index + 4), html.slice(gt + 1, end.index)] : null;
};
// The same pieces as s.split(/<br\b[^>]*>/i), in one pass. That regex read on to the text's end from every '<br' with no
// '>' after it, so a long run of them took time growing with its square. A '<br\b' ends at the next '>'; when there is
// none, no later '<br' has one either, and the rest is the last piece.
const splitAtBreaks = (s) => {
  const br = /<br\b/gi, out = [];
  let from = 0;
  for (let m; (m = br.exec(s));) {
    const gt = s.indexOf('>', m.index + 3);
    if (gt < 0) break;
    out.push(s.slice(from, m.index));
    from = br.lastIndex = gt + 1;
  }
  out.push(s.slice(from));
  return out;
};
// The same text as s.replace(/<[^>]+>/g, ''), in one pass: that regex too read to the end from every '<' with no '>'
// after it. A '<' with a '>' right after it ('<>') is no tag and stays; when no '>' is left, nothing more is a tag.
const dropTags = (s) => {
  let out = '', from = 0, at = s.indexOf('<');
  while (at >= 0) {
    const gt = s.indexOf('>', at + 1);
    if (gt < 0) break;
    if (gt > at + 1) { out += s.slice(from, at); from = gt + 1; }
    at = s.indexOf('<', gt > at + 1 ? gt + 1 : at + 1);
  }
  return out + s.slice(from);
};
// A line that ends in one of these needs no ';' before the next. The lines were joined by adding each to the text so far
// and testing that text with /[.!?:;,]$/, which read the whole of it again each time, so many short lines took time
// growing with the square of their count. The text so far always ends in the line before, so that line is read instead.
const ENDS_PHRASE = '.!?:;,';
export function pageDescription(model, { ellipsis = false } = {}) {
  const own = String(model.description || '').replace(/\s+/g, ' ').trim();
  let text = own;
  if (!text) {
    for (const s of (model.sections || []).filter((x) => !x.hidden)) for (const b of [...(s.blocks || [])].sort(descOrder)) {
      const p = !text && b.type === 'text' && shownAt(b) && firstParagraph(fillTokens(b.html || '', tokenCtx(model))); // text-tokens.js
      if (!p) continue;
      // Each authored line break ends a phrase: '; ' joins the lines, unless a line already ends in punctuation.
      const lines = splitAtBreaks(p[1]).map((x) => decodeHtmlEntities(dropTags(x)).replace(/\s+/g, ' ').trim()).filter(Boolean);
      text = lines.map((x, i) => (!i ? x : `${ENDS_PHRASE.includes(lines[i - 1].at(-1)) ? '' : ';'} ${x}`)).join('');
    }
    text = guardEmailText(text);
  }
  const chars = [...text];
  if (chars.length <= 160) return text;
  const limit = ellipsis ? 159 : 160;
  const cut = chars.slice(0, limit).join(''), sp = cut.lastIndexOf(' ');
  const whole = chars[limit] === ' ' ? cut : sp > 0 ? cut.slice(0, sp) : chars.slice(0, 159).join('');
  return whole.replace(/[\s,;:]+$/, '') + (ellipsis ? '…' : '');
}
// The head tags that carry it, with the title as og:title; an empty page gets no description tags. Beside them the tab
// icon and link-preview picture (page-icon.js); `base`, page.html's own address, makes a site-path picture absolute.
// Last, the structured data search engines read (page-schema.js). A page marked noindex (page-missing.js), or hidden from search (page-seo.js), asks them to skip it.
export function pageMetaHtml(model, base) {
  const title = escapeHtml(pageSeoTitle(model)), d = escapeHtml(pageDescription(model)); // the SEO Title (page-seo-title.js)
  return `<meta property="og:title" content="${title}">${model.noindex ? '\n<meta name="robots" content="noindex">' : ''}${seoHeadHtml(model)}${d ? `\n<meta name="description" content="${d}">\n<meta property="og:description" content="${d}">` : ''}\n${pageIconHtml(model, base)}\n${pageSchemaHtml(model)}`;
}

// slug: the page's own name (null for the demo), whose header link the file marks aria-current, as page.html does.
// pager: Export Site's { pages, hrefOf } for Page Links (page-pager.js). Site exports handle their own link paths.
export function exportHtml(model, siteCss, slug = '', pager = {}, { rewritePageLinks = true, files } = {}) {
  const was = liveView;
  liveView = null;
  try {
    const html = exportPage(visibleSections(model), siteCss, slug ?? 'home', pager);
    return withInjection(rewritePageLinks ? rewriteExportPageLinks(html, files ?? exportPageFiles(model, slug)) : html, model);
  } finally { liveView = was; }
}
// A standalone download uses one filename map for both the download and all its page links.
export function exportHtmlFile(model, siteCss, slug = '') {
  const files = exportPageFiles(model, slug);
  const name = slug === '' ? fileName(model.title, 'html') : files.get(slug ?? '');
  return { name, text: exportHtml(model, siteCss, slug, {}, { files }) };
}
// Print Site (print-site.js): the page's shown sections and the site footer as Export HTML draws them, without its
// header, pop-ups or scripts.
export function printPageHtml(model) {
  const was = liveView;
  liveView = null;
  try { const m = visibleSections(model); return `<main>\n${renderPage(m)}\n</main>\n${renderFooter(m)}`; } finally { liveView = was; }
}
// Every block the page shows: its sections' and the site footer's. Animation rows are looked up here, on page.html and in the file.
export function pageBlocks(model) {
  return [...(model.sections || []), ...(model.footer || [])].flatMap((sec) => sec.blocks || []);
}
// Block animations play in the file as on the published page (page.html): each block's rows as JSON, and the player.
function motionScript(model) {
  const rows = {};
  for (const b of pageBlocks(model)) if (b.animations?.some((a) => !a.off)) rows[b.id] = b.animations.filter((a) => !a.off); // an off row stays out of the file
  if (!Object.keys(rows).length) return '';
  return `
(() => { ${MOTION_SCRIPT}
const ROWS = ${JSON.stringify(rows).replace(/</g, '\\u003c')}, phone = matchMedia('(max-width: 767px)');
const rowsOf = (id) => ROWS[id] && ROWS[id].map((a) => rowOn(a, phone.matches ? 'mobile' : 'desktop'));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
bindTriggers(document, rowsOf, () => true, calm); // less motion: only Stay after press, at once
startPageMotion(document, rowsOf, { calm: true });
phone.addEventListener('change', () => startPageMotion(document, rowsOf, { calm: true }));
})();`;
}
function exportPage(model, siteCss, slug, pager) {
  return `<!doctype html>
<html ${htmlLangAttrs(model)}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(pageSeoTitle(model))}</title>
${pageMetaHtml(model)}
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;1,400&display=swap">
<style>${siteCss}</style>
${siteStylesHead(model.siteStyles)}
${NOSCRIPT_HEAD}
</head>
<body${siteAnimAttr(model.siteStyles)}>
<a class="skip-link" href="#page">Skip to content</a>
${announcementHtml(model)}
${renderHeader(model.header, headerTheme(model), slug)}
<main id="page" tabindex="-1">
${guardEmails(nativeControls(renderPage(model)))}
</main>
${guardEmails(nativeControls(renderFooter(model, { ...pager, current: slug })))}
${cookieBannerHtml(model)}
${promoPopupHtml(model, true)}
${guardEmails(infoBarHtml(model.infoBar, true))}
${backToTopHtml(model.siteStyles) && `${backToTopHtml(model.siteStyles)}<script>${BACK_TO_TOP_SCRIPT}</script>`}
<script>${NATIVE_CONTROLS_OFF_SCRIPT}</script>
<script>${EMAIL_GUARD_SCRIPT}</script>
<script>${HEADER_SCRIPT}
${MENU_SCRIPT}
${HEADER_FIXED_SCRIPT}
${ACCORDION_SCRIPT}
${VIDEO_SCRIPT}
${VIDEO_VIEW_SCRIPT}
${VIDEO_SEEK_SCRIPT}
${VIDEO_RESUME_SCRIPT}
${LIGHTBOX_SCRIPT}
${LIGHTBOX_GALLERY_SCRIPT}
${SHAPE_SCRIPT}
${MARQUEE_SCRIPT}
${MAP_SCRIPT}
${CHART_LEGEND_SCRIPT}
${CHART_KEYS_SCRIPT}
${CHART_MOTION_SCRIPT}
${QUOTE_APPEAR_SCRIPT}
${COUNT_UP_SCRIPT}
${BG_VIDEO_SCRIPT}
${BG_SLIDES_SCRIPT}
${BG_ZOOM_SCRIPT}
${CODE_COPY_SCRIPT}
${PAGE_A11Y_SCRIPT}
${MD_TABLE_SORT_SCRIPT}
${TABLE_COPY_SCRIPT}
${MENU_TABS_SCRIPT}
${SEARCH_FIND_SCRIPT}
${QUOTE_LINK_SCRIPT}
${QUOTE_SHARE_SCRIPT}
${SOCIAL_SHARE_SCRIPT}
${SEARCH_PREVIEW_SCRIPT}
${ARCHIVE_PICKER_SCRIPT}
${PRODUCT_BUY_SCRIPT}
${AUDIO_SCRIPT}
${FORM_ERRORS_SCRIPT}
${FORM_POPUP_LINK_SCRIPT}
${SCALED_TEXT_SCRIPT}
${SUMMARY_SCRIPT}
${SCHEDULE_SCRIPT}
(${bindPhonePrefix})(document);
(${bindFormDraft})(document);
(${bindResumePlace})(document);${darkModeScript(model.siteStyles)}
(() => { ${IMAGE_EFFECT_SCRIPT} })();
${IMAGE_EFFECT_PAUSE_SCRIPT}${model.listen ? `
${LISTEN_SCRIPT}` : ''}${announcementHtml(model) ? `
${ANNOUNCEMENT_SCRIPT}` : ''}${cookieGated(model) ? `
${COOKIE_BANNER_SCRIPT}` : ''}${motionScript(model)}${siteAnimStyle(model.siteStyles) ? `
${SITE_ANIM_SCRIPT}` : ''}</script>
</body>
</html>
`;
}
