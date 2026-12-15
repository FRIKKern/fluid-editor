import { artRowsHtml, artImagesTop, artImagesRows } from './section-art-rows.js';
import { sectionStyleCopyHtml } from './section-style-copy.js';
import { sectionHideHtml } from './section-hide.js';
import { sectionViewHideHtml } from './section-view-hide.js';
import { sectionAnimsHtml } from './section-anims.js';
import { sectionLockHtml } from './section-lock.js';
import { sectionGripHtml } from './section-drag.js';
import { bgLookPadHtml, bgLookRowsHtml } from './section-bg-look.js';
import { gradientRowsHtml } from './section-bg-gradient.js';
import { patternRowsHtml } from './section-bg-pattern.js';
import { slidesRowsHtml } from './section-bg-slides.js';
import { kenBurnsRowsHtml } from './section-bg-kenburns.js';
import { fixedRowHtml } from './section-bg-fixed.js';
import { linkFieldHtml } from './section-bg-video-link.js';
import { ART, DIVIDER_FLIPS, DIVIDER_SHAPES, DIVIDER_SHAPE_NAMES, DIVIDER_WIDTHS, DIVIDER_HEIGHTS, artCss, artDefaults, escapeHtml } from './render.js';

// Section chrome (U9, U10), measured on the oracle at a 1600 by 1000 window
// (parity/findings/SECTIONBAR.json). Positions are relative to the section's top left in the
// page, in px:
//   outline       3px solid #4894ff around the hovered section; its color's alpha fades over 0.2s both ways
//   left          Layers 38 by 36 at (26, 25.1), Add Block 129.6 by 36 at (83, 25.1); white,
//                 #313131, 3px radius, label 12px 500 uppercase; each in a white box 4px larger
//                 on every side with an 8px radius and shadows 0 4px 16px rgba(0,0,0,.12) and
//                 0 0 0 1px rgba(0,0,0,.02)
//   card          178 by 210 at (1383, 21.1) on a 1583px section, so 22px from its right edge;
//                 white, 6px radius, 1px #e7e7e7 border, 6px padding, shadows
//                 0 6px 24px rgba(0,0,0,.12) and 0 0 1px rgba(0,0,0,.08); inside, 164 by 44
//                 buttons Edit Section, View Layouts, a row of four 36px icons (Duplicate, Save
//                 Section, Move Up, Move Down) and Remove Section (#c32d38); 12px 500 0.5px
//                 uppercase, 1px #e7e7e7 borders, 3px radius; Move Up off on the first section,
//                 Move Down off on the last
//   add section   111.1 by 36, centered on the top and the bottom edge; #027aff, white text,
//                 1px #4894ff border, 6px radius
//   header        on the first section everything, the top Add Section too, sits below the
//                 site header
//   scrolled      when the section top is above the canvas, the card sticks 21.3px and the left
//                 boxes 21.3px below the canvas top; neither stops at the section's bottom
//   panel         Edit Section opens a 320 by 476 panel 342px from the window's right edge,
//                 white, 8px radius, shadows 0 16px 64px rgba(0,0,0,.12) and 0 0 1px
//                 rgba(0,0,0,.08). sectionPanelTop holds where its top goes.

const svg = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  layers: '<path d="M12 4l8 4-8 4-8-4 8-4z"/><path d="M4 12l8 4 8-4"/><path d="M4 16l8 4 8-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
  layouts: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M10 4v16M10 12h10"/>',
  duplicate: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  up: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>',
  trash: '<path d="M4 6h16"/><path d="M9 6V4h6v2"/><path d="M6 6l1 14h10l1-14"/>',
};

// A page with no sections left (ours, not read on the oracle: its demo page was never emptied) draws this in place of
// them, so the page can get a first section back: Add Section, centred on the canvas, opens Add a Section (editor-frame.css).
export const EMPTY_PAGE_HTML = '<div class="fe-empty-page"><button type="button" class="fe-empty-add" data-empty-add aria-label="Add Section">Add Section</button></div>';

// Mobile View's way to blocks (ours; scout 11, slice 9): the oracle's phone view has no Add Block (CAP-T14PLACE.json), so the
// phone card offers Switch to Desktop View to add blocks, last under Remove, so the card's controls read on the oracle keep
// their places (CAP-PHONE.json). It shows Desktop View and opens the section's Add
// Block; in a window too narrow for Desktop View it keeps the view and the note strip says how (view-fit.js), its reason read
// with it from the Desktop View button's (#bp-desktop-why, empty while Desktop View fits).
const DESK_BTN = `<button type="button" class="sc-wide sc-desk" data-sc="desktop" aria-describedby="bp-desktop-why">${svg(ICON.plus)}<span>Switch to Desktop View to add blocks</span></button>`;

// Fold (section-fold.js, ours), under the card and not on the footer: the section drawn as a bar; Alt: every other one.
// mode 'phone': no Add Block and no View Layouts (the oracle's phone view), Switch to Desktop View to add blocks in the card
// instead, under Remove (DESK_BTN, ours; not on the footer). blockSelected: only
// the outline and Layers stay, as on the oracle while a block of the section is selected.
// footer: a section of the site footer (footer-edit.js, ours) keeps Edit Section, Layers and Add Block; no View Layouts,
// Duplicate, Save, Move, Remove nor Add Section.
// locked: the section's lock beside Edit Section shows its padlock shut (section-lock.js, ours).
// The grip left of the lock drags the section up or down the page (section-drag.js, ours); not on phones nor the footer.
// sheet: Edit Section is open as a sheet under the card (no room beside the phone, sectionSheetTop): no Add Section nor row
// handle, which would sit under the held card or the sheet.
export function sectionChromeHtml({ first, last, phone = false, blockSelected = false, layouts = false, open = null, footer = false, locked = false, sheet = false }) {
  // aria-expanded on the buttons that open a panel: open names the one that is ('layers', 'add-block', 'edit', 'layouts').
  const ex = (act) => ` aria-expanded="${open === act}"`;
  const wide = (act, icon, label, cls = '', text = label) => `<button type="button" class="sc-wide ${cls}" data-sc="${act}" aria-label="${label}"${act === 'edit' || act === 'layouts' ? ex(act) : ''}${cls.includes('sc-unbuilt') ? ' data-unbuilt aria-disabled="true"' : ''}>${svg(ICON[icon])}<span>${text}</span></button>`;
  const sq = (act, icon, label, off) => `<button type="button" class="sc-sq${off ? ' is-off' : ''}" data-sc="${act}" aria-label="${label}" title="${label}"${off ? ' aria-disabled="true"' : ''}>${svg(ICON[icon])}</button>`;
  // Parts are dropped line by line below, so each part stays on one line.
  return `<div class="sc-outline" data-sc-part="outline"></div>
    <div class="sc-pill" data-sc-part="layers"><button type="button" class="sc-left sc-layers" data-sc="layers" aria-label="Open Layers Panel"${ex('layers')}>${svg(ICON.layers)}</button></div>
    ${blockSelected ? '' : '<div class="sc-rows" data-sc-part="rows" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Drag to change the row count" title="Drag to add or remove rows"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4"/></svg></div>'}
    <div class="sc-pill" data-sc-part="add-block"><button type="button" class="sc-left sc-add-block" data-sc="add-block" aria-label="Add Block"${ex('add-block')}>${svg(ICON.plus)}<span>Add Block</span></button></div>
    <div class="sc-card" data-sc-part="card">${footer ? '' : sectionLockHtml(locked)}${footer || phone ? '' : sectionGripHtml()}${wide('edit', 'pencil', 'Open Section Settings', '', 'Edit Section')}${phone || footer ? '' : wide('layouts', 'layouts', 'View Layouts', layouts ? '' : 'sc-unbuilt')}${footer ? '' : `<div class="sc-row">${sq('duplicate', 'duplicate', 'Duplicate Section')}${sq('save', 'heart', 'Save Section')}${sq('up', 'up', 'Move Section Up', first)}${sq('down', 'down', 'Move Section Down', last)}</div>${wide('remove', 'trash', 'Remove Section', 'sc-remove', 'Remove')}${phone ? DESK_BTN : ''}<button type="button" class="sc-fold" data-sc="fold" aria-label="Fold Section" title="Fold Section (Alt: fold every other section)">Fold</button>`}</div>
    <button type="button" class="sc-add-section" data-sc="add-section-above" data-sc-part="add-top" aria-label="Add Section">Add Section</button>
    <button type="button" class="sc-add-section" data-sc="add-section-below" data-sc-part="add-bottom" aria-label="Add Section">Add Section</button>`
    .split('\n').filter((line) => !(blockSelected && /data-sc-part="(card|add-block|add-top|add-bottom)"/.test(line)) && !(phone && /data-sc-part="add-block"/.test(line)) && !(footer && /data-sc-part="add-(top|bottom)"/.test(line)) && !(sheet && /data-sc-part="(add-top|add-bottom|rows)"/.test(line))).join('\n')
    .replace('class="sc-card"', `class="sc-card${phone ? ' is-phone' : ''}"`);
}

// Boxes in the stage's coordinates. `sec` is the section's rect inside the canvas, `frame`
// and `stage` are rects in the editor window, `headerBottom` the site header's bottom in the
// canvas on the first section (0 otherwise).
// No room beside the phone for Layers (68 left of it) and the card (22 right of it, 178 wide): a window too narrow for
// Desktop View shows Mobile View (view-fit.js), and they come inside the canvas at Desktop View's places.
export const chromeInside = (frame, stage) => {
  const ox = frame.left - stage.left;
  return ox < 68 || ox + frame.width + 22 + 178 > stage.width;
};

// Mobile View with the chrome inside the canvas (ours, not read on the oracle, which was read at 1600). in, all in the
// canvas's coordinates: floor, how far below the canvas's top Layers and the card stay (22 as on desktop, or under the
// phone's width chip, which draws over the chrome); chip, that chip's box, which the Add Section buttons step right of;
// sheet, Edit Section open as a sheet under the card, which holds Layers and the card at the floor while it is open.
// note: the bottom of view-fit.js's note strip in the stage's coordinates while it shows (0 when not): the strip draws over the
// chrome (z 15), so a top Add Section that would start under it, though partly below it, comes whole 4 px below it, and Layers
// and the card 4 px below that (ours; scout 11, slice 13, seen at 320 and at 720 by 450). A section scrolled above the canvas
// keeps its top Add Section at the canvas's top (top never goes above it), so below the strip too.
export function sectionChromeLayout(sec, frame, stage, headerBottom, phone = false, grid = null, drift = [0, 0], { floor = 22, chip = null, sheet = false, note = 0 } = {}) {
  const ox = frame.left - stage.left, oy = frame.top - stage.top;
  if (phone) {
    // Phone view (oracle screenshot): the canvas is 428 wide in the middle; Layers sits 68px left
    // of it and the card 22px right of it, both at the same height as on desktop.
    const top = Math.max(sec.top + drift[0], headerBottom);
    const below = note - oy; // the strip's bottom in the canvas's coordinates
    const lifted = note > 0 && top - 18 < below + 4 && top + 18 > below;
    const addTop = lifted ? below + 4 : top - 18;
    if (lifted) floor = Math.max(floor, addTop + 36 + 4);
    const inside = chromeInside(frame, stage);
    const cardTop = !inside ? Math.max(Math.max(top, 0) + 22, lifted ? floor : 0) : sheet ? floor : Math.max(top + 22, floor);
    const midX = sec.left + sec.width / 2 - 111.1 / 2;
    // An Add Section button the chip would cover steps right of it, still on the section's edge.
    const clear = (y) => (inside && chip && midX < chip.right && midX + 111.1 > chip.left && y < chip.bottom && y + 36 > chip.top
      ? Math.min(chip.right + 8, sec.right - 111.1 - 8) : midX);
    return {
      outline: { left: ox + sec.left, top: oy + sec.top, width: sec.width, height: sec.height },
      layers: { left: inside ? ox + sec.left + 22 : ox - 68, top: oy + cardTop },
      card: { left: inside ? ox + sec.right - 22 - 178 : ox + frame.width + 22, top: oy + cardTop },
      'add-top': { left: ox + clear(addTop), top: oy + addTop },
      'add-bottom': { left: ox + clear(sec.bottom + drift[1] - 18), top: oy + sec.bottom + drift[1] - 18 },
      // The row handle on phones (CAP-S4PHONE.json): 340 from the left of the 428 canvas.
      ...(grid ? { rows: { left: ox + grid.right - 88, top: oy + grid.bottom - 16 } } : {}),
    };
  }
  // 22 below the section's top or the canvas's top, whichever is lower, and past the section's bottom
  // if it comes to that. As with Add Section, the top is the sum of the rounded heights above, so
  // Edit Section reads 27.5 to 29.2 below the true top (parity/findings/SECTIONBAR.json, sticky).
  const top = Math.max(sec.top + drift[0], headerBottom);
  const cardTop = Math.max(top, 0) + 22;
  const leftTop = Math.max(top, 0) + 26;
  const midX = sec.left + sec.width / 2 - 111.1 / 2;
  return {
    outline: { left: ox + sec.left, top: oy + sec.top, width: sec.width, height: sec.height },
    // The two left buttons sit 4px inside their white boxes.
    layers: { left: ox + sec.left + 22, top: oy + leftTop - 4 },
    'add-block': { left: ox + sec.left + 79, top: oy + leftTop - 4 },
    card: { left: ox + sec.right - 22 - 178, top: oy + cardTop },
    'add-top': { left: ox + midX, top: oy + Math.max(sec.top + drift[0], headerBottom) - 18 },
    'add-bottom': { left: ox + midX, top: oy + sec.bottom + drift[1] - 18 },
    // The row handle (S4, parity/findings/S4.json): 44 by 33, its left 272px in from the grid's
    // right edge (1311 in a 1583px grid), centred on the grid's bottom edge.
    ...(grid ? { rows: { left: ox + grid.right - 272, top: oy + grid.bottom - 16 } } : {}),
  };
}

// Edit Section with the chrome inside the canvas (ours): the panel opens 8 under the card and whatever hangs under it (Fold,
// the changes chip), down to the stage's bottom, so it never hides the card's buttons. In a window under 768 px it is a
// sheet as wide as the stage (editor-shell.css, .is-sheet); from 768 it keeps its 320 width at Desktop View's left.
// cardBottom, stageTop and stageBottom are in window coordinates; returns the panel's top and its height there.
// least: the sheet's floor (ours; scout 12, slice 3). In a short window the card's foot sits low (at 720 by 450, 200 % zoom, the
// sheet was 20 tall after #2132's Switch button, and showed none of its tabs): the sheet then starts higher, over the card's
// lower buttons, so it is least tall, never above the stage's top. 280 holds the tabs (55) and the Design tab's Grid head with
// its rows and the next head's first row whole. 0 (from 768 up) keeps it under the card.
export const SHEET_LEAST = 280;
export const sectionSheetTop = ({ cardBottom, stageTop = -Infinity, stageBottom, least = 0 }) => {
  const top = Math.round(Math.max(stageTop, Math.min(cardBottom + 8, stageBottom - least)));
  return { top, height: Math.max(0, Math.round(stageBottom - top)) };
};

// Where Edit Section's panel sits, in window coordinates (parity/findings/SECTIONBAR.json, panelTop).
// edit is the top of the Edit Section button, H the window height. On opening: 49px under the button
// while the panel ends 170px above the window's bottom; then H - 520 until the section's top catches
// up; then held at H - 476, with the panel hanging out of the window once the button is low enough.
// prev is the panel's place while it stays open: it comes along when the button moves down.
const panelInside = (secTop, secBottom) => Math.max(secBottom + 1 - 476, secTop + 121 + 0.316 * (secBottom - secTop - 562));
// Scrolled up past its section, the panel closes once its top, without the hold at 0, passes this: about where the
// bottom of the 476 tall panel meets the top bar at 55. Inferred from the reads: 3 of 3 predictions at new heights, frames
// and sections, each within 2 px, closed between -418 and -422 (CAP-U9PREDICT2.json, CAP-U9CLOSE.json). The oracle's top
// without the hold comes from its own band (difference 52, no rule yet), and ours from ours, so ours closes later.
export const PANEL_CLOSES_AT = -421;
export const sectionPanelGone = ({ secTop, secBottom }) => Math.max(secTop, panelInside(secTop, secBottom)) < PANEL_CLOSES_AT;
// While the page scrolls, Edit Section's open panel keeps its last top, pushed to stay in a band that moves with the page:
// low is the section's content box top + 1, high its bottom + 1 - 476 (the content box is the section less its padding).
// A push from below that would put the panel's bottom past the window doesn't happen: it stays. It is held at 0, and
// closes once high is above -421 in the window. Refit 1 (CAP-U9BAND-PREDICT.json): seen 2110 of 2110 steps within 1 px
// (CAP-U9SCROLL2, -SCROLL3, -CLOSE, -TALL2); fresh 529 of 540 (CAP-U9BAND.json), the misses three 40 px jumps on one walk.
export const PANEL_BAND_CLOSES_AT = PANEL_CLOSES_AT;
export function sectionPanelScrolled({ prev, H, low, high, heightStep = null, scrolled = false }) {
  let p = Math.max(prev, low);
  if (Math.round(p) > H - 476 && low > prev) p = prev;
  // U14. Some height changes move the dialog twice by the same rounded
  // distance (also seen on scroll in CAP-U9PLUS24). Infer the second push
  // from the band before the edit, never from the requested height.
  if (heightStep && Math.round(p) > prev) {
    const { first, compact, overflows, spans, top } = heightStep;
    const next = 2 * Math.round(p) - prev;
    // A single fill leaving the minimum height or an overflowing wrapper
    // (CAP-P3SETTLE), or a replacement rebounding past the previous edit
    // after its short first digits (CAP-P3STILL2). In the scrolled walks
    // the extra push lands on the window edge (CAP-P3EDGE, CAP-P3FRAME E).
    const push = scrolled ? first && spans && next >= H - 476
      : first ? compact || overflows : spans && prev < top && p > top;
    if (push) p = Math.min(next, H - 476);
  }
  return Math.round(Math.max(Math.min(p, high), 0));
}
// Below the first section View Layouts opens in the content band. Its
// lower limit is the wrapper top + 1, capped where the panel still fits
// in the window (CAP-U10OPEN, H900 at 302: 424 instead of 422). Keep
// U9's hanging position when it already opens beyond the window.
export function layoutsOpenTop({ opened, low, high, H, first = false, secTop, divider = false }) {
  // Keep the first section's overhang (CAP-VIEWLAYOUTS). With a
  // divider and a short wrapper the panel centres above the divider,
  // subject to the same +121 limit (CAP-U10READ6: 585.4 above it).
  if (first) return divider && high < low ? Math.round(Math.min(opened, Math.max(secTop + 121, (low + high) / 2))) : opened;
  return Math.round(Math.min(high, Math.max(opened, Math.min(low, H - 476))));
}

// U14 (CAP-P3PANELTOP, CAP-P3PANELTOP2). Beyond two frames the section reopens
// centred 11 px below the frame centre. Its sticky Edit Section button then reads
// 73 instead of 84 (CAP-P3REMEMBER). Measure the wrapper after that scroll.
const REOPEN_OFFSET = 11;
export const sectionPanelReopenScroll = (height, frameHeight) =>
  height > 2 * frameHeight ? (height - frameHeight) / 2 - REOPEN_OFFSET : 0;

export function sectionPanelTop({ edit, H, secTop, secBottom, prev = null, reopenLow = null }) {
  if (prev == null && reopenLow != null) {
    // Open below Edit Section or at the band's top, whichever is lower. The
    // wrapper already accounts for the header, grid, vmax padding and scroll.
    const button = secTop < 0 ? edit - REOPEN_OFFSET : edit;
    return Math.max(0, Math.min(H - 476, Math.round(Math.max(button + 49, reopenLow))));
  }
  let p;
  if (prev != null) p = Math.max(prev, Math.min(edit - 3, H - 476));
  else if (edit + 49 + 476 <= H - 170) p = edit + 49;
  else if (edit < H - 245) p = Math.min(H - 476, Math.max(H - 520, secTop + 1));
  else p = H - 267 + 1.087 * (edit - (H - 240));
  // It stays inside its section, but never above the section's top or the window's. A short section
  // lets it hang out by more: 121 under the section's top at 562 tall, 134 at 603.1 (CAP-VIEWLAYOUTS.json).
  const inside = panelInside(secTop, secBottom);
  // The oracle's panel reads whole pixels.
  return Math.round(p > inside ? Math.max(secTop, 0, inside) : p);
}

// The Edit Section panel (U9), drawn like the oracle's (parity/findings/PANEL.json,
// SETTINGS.json, screenshots in the gap review): text tabs with an underline, small grey
// group headings, one row per setting with its control on the right and a line under it,
// switches for Fill Screen and Divider, icon toggles for Gap and Alignment. The control hooks
// (data-sact, data-act) are the ones the editor and the checks already use.
const pi = (d, w = 20) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PI = {
  gapZero: '<rect x="5" y="5" width="14" height="14"/><path d="M12 5v14M5 12h14"/>',
  gapMedium: '<rect x="4" y="4" width="6.5" height="6.5"/><rect x="13.5" y="4" width="6.5" height="6.5"/><rect x="4" y="13.5" width="6.5" height="6.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5"/>',
  more: '<circle cx="6" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18" cy="12" r="1.3" fill="currentColor"/>',
  top: '<path d="M6 5h12"/><path d="M12 19V9"/><path d="M8.5 12.5L12 9l3.5 3.5"/>',
  middle: '<path d="M6 12h12"/><path d="M12 4v5"/><path d="M9.5 6.5L12 9l2.5-2.5"/><path d="M12 20v-5"/><path d="M9.5 17.5L12 15l2.5 2.5"/>',
  bottom: '<path d="M6 19h12"/><path d="M12 5v10"/><path d="M8.5 11.5L12 15l3.5-3.5"/>',
  none: '<circle cx="12" cy="12" r="7"/><path d="M7 17L17 7"/>',
  solid: '<path d="M5 12h14"/>',
  dashed: '<path d="M4 12h3M10.5 12h3M17 12h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  shuffle: '<path d="M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 5l2 2-2 2M18 15l2 2-2 2"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 12h2M10 12h10M4 17h8M16 17h4"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="17" r="2"/>',
  flip: '<path d="M12 3v6l6-3zM12 21v-6l6 3zM4 12h2M9 12h2M14 12h2M19 12h2"/>',
  flipY: '<path d="M3 12h6l-3 6zM21 12h-6l3 6zM12 4v2M12 9v2M12 14v2M12 19v2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
};
// A small picture of a shape: the section over it in dark, drawn from our measured edge.
const shapeThumb = (id) => {
  const pts = DIVIDER_SHAPES[id];
  const line = pts ? pts.map(([x, y]) => `${+(x * 60).toFixed(1)},${+(20 + y * 12).toFixed(1)}`).join(' ') : '0,32 60,32';
  return `<svg viewBox="0 0 60 50" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,0 60,0 ${line.split(' ').reverse().join(' ')}" fill="#2e2e2e"/></svg>`;
};
const VIDEO_FILTERS = ['None', 'Blur', 'Brightness', 'Contrast', 'Invert', 'Opacity', 'Saturate', 'Sepia'];
// What an Edit Section text box shows for the section, with its unit, as sectionPanelHtml draws it.
// A typed value the section refuses or already has puts this back in the box.
export function sectionActValue(s, act) {
  const thick = typeof s.dividerThickness === 'number' ? s.dividerThickness : { S: 2, M: 6, L: 15 }[s.dividerThickness || 'M'];
  return {
    dividerWidth: `${s.dividerWidth ?? 100}vw`, dividerHeight: `${s.dividerHeight ?? 6}vw`, dividerThickness: `${thick}px`,
    dividerAlign: `${s.dividerAlign || 0}px`, bgFilterStrength: `${s.bgFilterStrength || 0}`,
    gap: `${s.gap}`, rowGap: `${s.rowGap ?? s.gap}`, customHeight: `${s.customHeight}`, anchor: s.anchor || '',
  }[act];
}

// Fit beside Row Count (ours, not read on the oracle): the number box takes its own min, the least rows the blocks need in
// this layout, and sends it down the box's change path, so it is one undo step like a typed count.
export function wireRowFit(root) {
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-fit-rows]');
    const box = btn?.parentElement.querySelector('input[data-act="rows"]');
    if (!box || btn.disabled) return;
    box.value = box.min;
    box.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

export function sectionPanelHtml(s, o) {
  const tab = (t) => `<button type="button" role="tab" class="sp-tab${t === o.tab ? ' is-on' : ''}" aria-selected="${t === o.tab}" tabindex="${t === o.tab ? 0 : -1}" data-sact="tab" data-v="${t}">${t}</button>`;
  const seg = (act, v, label, on, html = label) => `<button type="button" class="sp-seg${on ? ' is-on' : ''}" data-sact="${act}" data-v="${v}" aria-label="${label}" aria-pressed="${on}" title="${label}">${html}</button>`;
  const row = (label, control, cls = '') => `<div class="sp-row ${cls}"><span class="sp-label">${label}</span><span class="sp-ctl">${control}</span></div>`;
  const sw = (act, on, label) => `<label class="sp-switch"><input type="checkbox" data-act="${act}" aria-label="${label}" ${on ? 'checked' : ''}><span aria-hidden="true"></span></label>`;
  const head = (t) => `<div class="sp-head">${t}</div>`;
  // A row with S, M, L and a more button; more shows a slider with the value and its unit.
  const sizeRow = (label, act, presets, now, value, max, unit) => {
    const more = o.more?.[act];
    return row(label, ['S', 'M', 'L'].map((k) => seg(act, k, k, !more && now === presets[k])).join('') + seg(act, 'more', `Custom ${label.toLowerCase()}`, !!more, pi(PI.more)))
      + (more ? `<div class="sp-row sp-slide"><input type="range" data-act="${act}" data-unit="${unit}" aria-label="${label} slider" min="1" max="${max}" step="1" value="${value}"><input type="text" data-act="${act}" aria-label="${label}" value="${value}${unit}"></div>` : '');
  };
  let body = '';
  if (o.view === 'shape') {
    const cur = s.dividerShape || 'wavy', w = s.dividerWidth ?? 100, h = s.dividerHeight ?? 6, A = s.dividerAlign || 0;
    const flips = DIVIDER_FLIPS[cur] || [];
    const flip = (k) => { const act = k === 'Y' ? 'dividerFlipY' : 'dividerFlip', on = !!s[act]; return `<button type="button" class="sp-seg sp-flip${on ? ' is-on' : ''}" data-sact="${act}" aria-label="Flip ${k} Axis" aria-pressed="${on}">${pi(k === 'Y' ? PI.flipY : PI.flip)}</button>`; };
    const free = cur !== 'none' && cur !== 'soft';
    return `<div class="sp-sub"><button type="button" class="sp-subback" data-sact="view" data-v="">${pi(PI.back)}<span>Back</span></button><span class="sp-subtitle">Shape</span></div><div class="sp-shapes">${DIVIDER_SHAPE_NAMES.map(([id, name]) => `<button type="button" class="sp-shape-tile${id === cur ? ' is-on' : ''}" data-sact="dividerShape" data-v="${id}" aria-label="${name}" title="${name}" aria-pressed="${id === cur}">${shapeThumb(id)}</button>`).join('')}</div><div class="sp-body">`
      + (cur !== 'none' ? `<button type="button" class="sp-shuffle" data-sact="shuffle">Shuffle Settings</button>` : '')
      + (free ? sizeRow('Width', 'dividerWidth', DIVIDER_WIDTHS, w, w, 150, 'vw') : '')
      + (cur !== 'none' ? sizeRow('Height', 'dividerHeight', DIVIDER_HEIGHTS, h, h, 150, 'vw') : '')
      + (flips.length ? row('Flip', flips.map(flip).join('')) : '')
      + (free ? `<div class="sp-row sp-align-row"><span class="sp-label">Alignment</span><input type="text" data-act="dividerAlign" aria-label="Alignment" value="${A}px"></div><input class="sp-align-slide" type="range" data-act="dividerAlign" data-unit="px" aria-label="Alignment" min="-1000" max="1000" step="1" value="${A}">` : '')
      + '</div>';
  }
  if (o.view === 'art' && s.bgArt) {
    const art = ART.find((a) => a[0] === s.bgArt.name);
    const colors = art[2].map((label, k) => `<button type="button" class="sp-row sp-color-row sp-art-color" data-sp-color="art:${k}" aria-label="${label}"><span class="sp-label">${label}</span><i class="sp-dot" style="background:${escapeHtml(s.bgArt.colors[k])}"></i></button>`).join('');
    const invert = art[2][0] === 'Start color' ? `<button type="button" class="sp-invert" data-sact="artInvert">Invert colors</button>` : '';
    const set = s.bgArt.set, more = o.more || {}, images = s.bgArt.name === 'images';
    const pattern = images ? `<button type="button" class="sp-row sp-color-row sp-art-color" data-sp-color="art:2" aria-label="Pattern color"><span class="sp-label">Pattern color</span><i class="sp-dot" style="background:${escapeHtml(s.bgArt.colors[2] || '#000000')}"></i></button>` : '';
    const rows = images ? artImagesRows(set, more, pattern) : artRowsHtml(s.bgArt.name, set, more);
    return `<div class="sp-sub"><button type="button" class="sp-subback" data-sact="view" data-v="">${pi(PI.back)}<span>Back</span></button></div><div class="sp-body sp-art-body">${images ? artImagesTop(set, more) : ''}${colors}${invert}${rows}<button type="button" class="sp-shuffle" data-sact="artShuffle">Shuffle Settings</button></div>`;
  }
  if (o.tab === 'Design') {
    const gk = o.gapKind;
    body = head('Grid')
      + row('Row Count', `<input class="sp-num" type="number" data-act="rows" aria-label="Row Count" min="${o.minRows}" max="10000" value="${escapeHtml(s.rows[o.bp])}"><button type="button" class="sp-fit" data-fit-rows aria-label="Fit rows to blocks" title="Fit rows to blocks"${s.rows[o.bp] === o.minRows ? ' disabled' : ''}>Fit</button>`)
      // Restack from Desktop (phone-order.js restackFromDesktop): only in Mobile view, once the phone stopped following.
      + (o.restack ? '<button type="button" class="sp-shuffle sp-restack" data-sact="restack">Restack from Desktop</button>' : '')
      + row('Gap', seg('gap', 'zero', 'Zero gap', gk === 'zero', pi(PI.gapZero)) + seg('gap', 'medium', 'Medium gap', gk === 'medium', pi(PI.gapMedium)) + seg('gap', 'custom', 'Custom gap', gk === 'custom', pi(PI.more)))
      + (gk === 'custom' ? row('Column gap', `<input type="range" data-act="gap" aria-label="Column gap slider" min="0" max="50" value="${escapeHtml(s.gap)}"><input type="text" inputmode="numeric" class="sp-val" data-act="gap" aria-label="Column gap" value="${escapeHtml(s.gap)}">`) + row('Row gap', `<input type="range" data-act="rowGap" aria-label="Row gap slider" min="0" max="50" value="${escapeHtml(s.rowGap ?? s.gap)}"><input type="text" inputmode="numeric" class="sp-val" data-act="rowGap" aria-label="Row gap" value="${escapeHtml(s.rowGap ?? s.gap)}">`) : '')
      + head('Section')
      + row('Fill Screen', sw('fill', o.fill, 'Fill Screen'))
      + (o.fill ? row('Height', seg('height', 'small', 'S', s.height === 'small') + seg('height', 'medium', 'M', s.height === 'medium') + seg('height', 'large', 'L', s.height === 'large') + seg('height', 'custom', 'Custom height', s.height === 'custom', pi(PI.more)))
        + (s.height === 'custom' ? `<div class="sp-row sp-custom-height"><input type="range" data-act="customHeight" aria-label="Custom height slider" min="1" max="100" step="1" value="${Math.min(100, s.customHeight)}"><input type="text" inputmode="numeric" data-act="customHeight" aria-label="Custom height" value="${s.customHeight}"></div>` : '')
        + row('Alignment', seg('valign', 'top', 'Vertical top', s.valign === 'top', pi(PI.top)) + seg('valign', 'middle', 'Vertical center', (s.valign || 'middle') === 'middle', pi(PI.middle)) + seg('valign', 'bottom', 'Vertical bottom', s.valign === 'bottom', pi(PI.bottom))) : '')
      + '<p class="sp-help">Fill screen will expand the background height to fill a portion of the user’s screen.</p>'
      + head('Styling')
      + row('Divider', sw('divider', !!s.divider, 'Divider'))
      + (s.divider ? `<div class="sp-shape-label">Shape</div><div class="sp-shape-box"><button type="button" class="sp-seg" data-sact="shapeShuffle" aria-label="Shuffle Settings" title="Shuffle Settings">${pi(PI.shuffle)}</button><span class="sp-shape-now">${shapeThumb(s.dividerShape || 'wavy')}</span><button type="button" class="sp-seg" data-sact="view" data-v="shape" aria-label="Edit Settings" title="Edit Settings">${pi(PI.sliders)}</button></div>`
        + row('Stroke', seg('dividerStroke', 'none', 'No stroke', s.dividerStroke === 'none', pi(PI.none)) + seg('dividerStroke', 'solid', 'Solid stroke', (s.dividerStroke || 'solid') === 'solid', pi(PI.solid)) + seg('dividerStroke', 'dashed', 'Dashed stroke', s.dividerStroke === 'dashed', pi(PI.dashed)))
        + `<button type="button" class="sp-row sp-color-row" data-sp-color="divider" aria-label="Color"><span class="sp-label">Color</span><i class="sp-dot" style="background:${escapeHtml(s.dividerColor || '#000')}"></i></button>`
        + sizeRow('Thickness', 'dividerThickness', { S: 'S', M: 'M', L: 'L' }, typeof s.dividerThickness === 'number' ? s.dividerThickness : s.dividerThickness || 'M', typeof s.dividerThickness === 'number' ? s.dividerThickness : { S: 2, M: 6, L: 15 }[s.dividerThickness || 'M'], 50, 'px') : '')
      + head('Anchor Link')
      + `<div class="sp-anchor"><span>#</span><input type="text" data-act="anchor" aria-label="Anchor Link" placeholder="Add name" value="${(s.anchor || '').replace(/"/g, '&quot;')}"></div>`
      + sectionStyleCopyHtml(o.styleCopied)
      + sectionHideHtml(!!s.hidden, sectionViewHideHtml(s))
      + sectionAnimsHtml(o.anims || []);
  } else if (o.tab === 'Background') {
    // Gradient is ours (section-bg-gradient.js).
    // Image, Video and Art (parity/findings/CAP-BACKGROUND.json, CAP-DIVSHAPES.json). Add an Image and
    // Add a Video read a file from this computer; the oracle's upload is not probed (0005).
    const kindNow = s.bgKind || 'Image';
    const kind = (n) => `<button type="button" role="radio" class="sp-seg sp-kind${n === kindNow ? ' is-on' : ''}" aria-checked="${n === kindNow}" aria-label="${n}" data-sact="bgKind" data-v="${n}">${n}</button>`;
    const widthRow = head('Background Width') + `<div class="sp-kinds sp-widths">${seg('bgWidth', 'full-bleed', 'Full Bleed', (s.bgWidth || 'full-bleed') === 'full-bleed')}${seg('bgWidth', 'inset', 'Inset', s.bgWidth === 'inset')}</div>`;
    const card = (act, label, sub) => `<button type="button" class="sp-bgadd" data-sbg="${act}" aria-label="${label}">${pi(PI.plus)}<strong>${label}</strong><span>${sub}</span></button>`;
    let pane = '';
    if (kindNow === 'Image') {
      const image = s.bgImage
        ? `<div class="bp-pic">${bgLookPadHtml(s, o.bp === 'mobile')}<div class="bp-pic-actions"><button type="button" data-sbg="add">Replace</button><button type="button" class="bp-link-remove" data-sbg="remove">Remove</button></div></div>${bgLookRowsHtml(s)}${fixedRowHtml(s)}${kenBurnsRowsHtml(s)}`
        : card('add', 'Add an Image', '20 MB max');
      pane = `${image}<input type="file" accept="image/*" hidden data-sbg-file>${widthRow}`;
    } else if (kindNow === 'Video') {
      const video = s.bgVideo
        ? `<div class="bp-pic"><video class="bp-pic-img" muted src="${s.bgVideo.replace(/"/g, '&quot;')}"></video><div class="bp-pic-actions"><button type="button" data-sbg="addVideo">Replace</button><button type="button" class="bp-link-remove" data-sbg="removeVideo">Remove</button></div></div>`
        : card('addVideo', 'Add a Video', '1 minute max');
      const f = s.bgFilter || 'None', sp = s.bgSpeed ?? 1;
      const list = o.filterOpen ? `<div class="sp-options" role="listbox" style="top:${-45 * VIDEO_FILTERS.indexOf(f)}px">${VIDEO_FILTERS.map((n) => `<button type="button" role="option" class="sp-option${n === f ? ' is-on' : ''}" aria-selected="${n === f}" data-sact="bgFilter" data-v="${n}">${n}</button>`).join('')}</div>` : '';
      pane = `${video}${linkFieldHtml(s)}<input type="file" accept="video/*" hidden data-sbg-video>`
        + `<div class="sp-storage"><span class="sp-storage-label">Video Storage</span><span class="sp-storage-left">30 min left</span><button type="button" class="sp-seg" data-sact="storageTip" aria-label="Open storage dialog" aria-expanded="${!!o.tipOpen}">${pi(PI.help)}</button><i></i></div>`
        + (o.tipOpen ? '<div class="sp-tip" role="dialog" aria-label="Video Storage">Your plan includes 30 minutes of free uploaded video storage.</div>' : '')
        + widthRow + head('Filter') + `<div class="sp-select-wrap"><button type="button" class="sp-select" data-sact="filterOpen" aria-label="Filter" aria-expanded="${!!o.filterOpen}"><span>${f}</span>${pi(PI.chevron)}</button>${list}</div>`
        + (f !== 'None' ? `<div class="sp-row sp-slide"><input type="range" data-act="bgFilterStrength" data-unit="" aria-label="Filter strength" min="0" max="100" step="1" value="${s.bgFilterStrength || 0}"><input type="text" data-act="bgFilterStrength" aria-label="Filter strength value" value="${s.bgFilterStrength || 0}"></div>` : '')
        + row('Playback Speed', `<span class="sp-speed">${sp} x</span><button type="button" class="sp-seg" data-sact="bgSpeed" data-v="-0.5" aria-label="Decrement"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12h14" stroke="currentColor" fill="none"/></svg></button><button type="button" class="sp-seg" data-sact="bgSpeed" data-v="0.5" aria-label="Increment">${pi(PI.plus)}</button>`)
        + head('Mobile Fallback Image') + '<p class="sp-help sp-fallback-help">Add an image to replace your video in mobile browsers. If left blank a background color will display. You can change this color in the Style panel.</p>'
        + (s.bgFallback ? `<div class="bp-pic"><img class="bp-pic-img" alt="" src="${s.bgFallback.replace(/"/g, '&quot;')}"><div class="bp-pic-actions"><button type="button" data-sbg="addFallback">Replace</button><button type="button" class="bp-link-remove" data-sbg="removeFallback">Remove</button></div></div>` : card('addFallback', 'Add an Image', '20 MB max'))
        + '<input type="file" accept="image/*" hidden data-sbg-fallback>';
    } else if (kindNow === 'Slideshow') {
      pane = slidesRowsHtml(s, pi(PI.plus)) + (s.bgSlides?.pics?.length ? bgLookRowsHtml(s) : '') + widthRow;
    } else if (kindNow === 'Gradient') {
      pane = gradientRowsHtml(s) + widthRow;
    } else {
      const cur = s.bgArt?.name || 'none';
      const tile = (id, name, css) => `<div class="sp-art-tile${id === cur ? ' is-on' : ''}"><button type="button" class="sp-art-pick" data-sact="art" data-v="${id}" aria-label="${name}" aria-pressed="${id === cur}" style="background:${css}">${id === 'none' ? '<span>None</span>' : ''}</button>${id === cur && id !== 'none' ? `<div class="sp-art-tools"><button type="button" class="sp-seg" data-sact="artShuffle" aria-label="Shuffle Settings">${pi(PI.shuffle)}</button><button type="button" class="sp-seg" data-sact="view" data-v="art" aria-label="Edit Settings">${pi(PI.sliders)}</button></div>` : ''}</div>`;
      pane = `<div class="sp-art-grid">${tile('none', 'None', '#f6f6f6')}${ART.map(([id, name]) => tile(id, name, artCss(id, s.bgArt?.name === id ? s.bgArt.colors : artDefaults(id)))).join('')}</div>`
        + '<p class="sp-help sp-art-note">Background art will only appear in browsers that support WebGL.</p>' + widthRow;
    }
    body = `<div class="sp-kinds" role="radiogroup" aria-label="Background type">${['Image', 'Video', 'Art', 'Gradient', 'Slideshow'].map(kind).join('')}</div>${pane}${patternRowsHtml(s)}`; // Pattern (section-bg-pattern.js) over every kind
  } else {
    const cur = (s.theme || '').replace(/^theme-/, '');
    body = `<a href="#" class="sp-theme-editor" data-sbg="themes">Color Theme Editor</a><div class="sp-themes">${o.themes.map(([label, v]) => { const c = o.themeColors[v] || {}; return `<button type="button" class="sp-theme${cur === v ? ' is-on' : ''}" data-sact="theme" data-v="${v}" aria-label="Aa${label}" aria-pressed="${cur === v}" style="background:${c.bg || '#fff'};color:${c.ink || '#000'}"><span class="sp-aa">Aa</span><span class="sp-tname">${label}</span></button>`; }).join('')}</div>`;
  }
  return `<div class="sp-tabs" role="tablist">${['Design', 'Background', 'Colors'].map(tab).join('')}</div><div class="sp-body">${body}</div>`;
}
