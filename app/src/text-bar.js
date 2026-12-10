// The floating text toolbar (E4), laid out like the oracle's while writing (parity/findings/
// TEXTBAR.json and its screenshots): a white 44px bar above the block with Squarespace AI, the
// Text Style dropdown, Bold, Italic, Text Color, Scaled Text, Text Highlight, Link | Text
// Alignment (a menu of four) | Quote, Bullet List, Numbered List | Strike | Outdent, Indent |
// Clear Formatting, on a 40px pitch. Our icons are our own (O2). AI is out of scope
// (docs/decisions/0005). Link opens the link editor (E7);
// Text Color opens the palette, Text Highlight applies at once. Ours: Special Characters (Ω) before Strike (text-symbols.js).
import { STYLES, TEXT_COLORS } from './text-format.js';
import { mapAria, hueAria } from './color-math.js';
import { recentEyeHtml, recentRowHtml } from './color-recent.js';
import { listMarkerMenuHtml } from './list-markers.js';

const svg = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',
  italic: '<path d="M10 5h8M6 19h8M14 5l-4 14"/>',
  underline: '<path d="M7 4v8a5 5 0 0 0 10 0V4M5 20h14"/>',
  color: '<circle cx="12" cy="12" r="6" fill="currentColor"/>',
  scaled: '<path d="M4 19l4-10 4 10M5.5 15.5h5"/><path d="M15 4h5v5M20 4l-5 5"/>',
  highlight: '<path d="M5 15l4-10 4 10M6.5 11.5h5"/><path d="M4 19h16" stroke-width="2.4"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  'align:left': '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
  'align:center': '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  'align:right': '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  'align:justify': '<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
  quote: '<path d="M6 17c-1-3 0-7 4-9M14 17c-1-3 0-7 4-9"/>',
  bullet: '<circle cx="5" cy="7" r="1" fill="currentColor"/><circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="5" cy="17" r="1" fill="currentColor"/><path d="M9 7h11M9 12h11M9 17h11"/>',
  numbered: '<path d="M9 7h11M9 12h11M9 17h11M4 6l1-1v4M4 15h2l-2 3h2"/>',
  strike: '<path d="M4 12h16M16 7a4 4 0 0 0-4-2c-2.5 0-4 1.3-4 3M8 17a4 4 0 0 0 4 2c2.5 0 4-1.3 4-3"/>',
  outdent: '<path d="M4 6h16M11 10h9M11 14h9M4 18h16M8 9l-3 3 3 3"/>',
  indent: '<path d="M4 6h16M11 10h9M11 14h9M4 18h16M5 9l3 3-3 3"/>',
  clear: '<path d="M6 6h11M11 6l-3 13M15 15l5 5M20 15l-5 5"/>',
  symbols: '<path d="M5 19h4v-2.5a6 6 0 1 1 6 0V19h4"/>',
  ai: '<circle cx="8" cy="8" r="3" fill="currentColor"/><circle cx="16" cy="11" r="2" fill="currentColor"/><circle cx="9" cy="16" r="1.5" fill="currentColor"/>',
  chevron: '<path d="M8 10l4 4 4-4"/>',
  marker: '<path d="M3.5 7l1.5 1.5L8 5.5M3.5 13l1.5 1.5L8 11.5M4 18h3M11 7h9M11 13h9M11 18h9"/>',
};
// A toggle is role=checkbox with aria-checked, as the oracle's are (text-toggles.js). A <button> still
// takes Space and Enter, so the keys and presses stay as they were.
const TOGGLES = new Set(['bold', 'italic', 'underline', 'scaled', 'quote', 'bullet', 'numbered', 'strike', 'align:left', 'align:center', 'align:right', 'align:justify']);
const btn = (act, label, opts = {}) => `<button type="button"${TOGGLES.has(act) ? ` role="checkbox" aria-checked="${!!opts.checked}"` : ''} class="tx-btn${opts.on ? ' is-on' : ''}" data-fmt="${act}" aria-label="${label}" title="${label}"${opts.unbuilt ? ' data-unbuilt disabled' : ''}>${svg(I[opts.icon || act])}</button>`;
const sep = '<span class="tx-sep" aria-hidden="true"></span>';

// The oracle lists each style's shortcut: Cmd+Opt+6 to 3 for headings, 2 to 0 for paragraphs, M.
const STYLE_KEYS = { h1: '6', h2: '5', h3: '4', h4: '3', 'p.sqsrte-large': '2', p: '1', 'p.sqsrte-small': '0', pre: 'M' };
const styleMenuHtml = (style) => `<div class="tx-pop tx-styles" role="menu">${STYLES.map(([l, v]) => `<button type="button" role="menuitemradio" aria-checked="${v === style}" data-fmt="style" data-v="${v}" aria-label="${l}"><span class="tx-check">${v === style ? '✓' : ''}</span><span class="tx-sname">${l}</span><span class="tx-keys"><kbd>⌘</kbd><kbd>⌥</kbd><kbd>${STYLE_KEYS[v]}</kbd></span></button>`).join('')}</div>`;

// Text Style's width follows its word, as read. Heading 2 and 3 are not read and take Heading 4's.
const STYLE_WIDTHS = { h1: 106, h2: 108, h3: 108, h4: 108, 'p.sqsrte-large': 119, p: 121, 'p.sqsrte-small': 121, pre: 120 };
// The Message box's short bar (FORMFIELDS.json, postSubmit.messageBox): 384 by 44 with 36 square
// controls 4 apart. `on` holds what shows as pressed, `linkOff` fades Link in an empty box.
export function messageBarHtml(style, open, on = {}, linkOff = false) {
  const styleLabel = (STYLES.find(([, v]) => v === style) || STYLES[5])[0];
  const mark = (act, label) => btn(act, label, { on: on[act], checked: on[act] });
  const items = [
    `<button type="button" class="tx-btn" aria-label="Squarespace AI" title="Squarespace AI (out of scope)" data-unbuilt disabled>${svg(I.ai)}</button>`,
    sep,
    `<button type="button" class="tx-style" style="width:${STYLE_WIDTHS[style] || 121}px" data-fmt="style-menu" aria-label="Text Style" aria-haspopup="menu" aria-expanded="${open === 'style'}">${styleLabel}${svg(I.chevron)}</button>`,
    sep,
    mark('bold', 'Bold'), mark('italic', 'Italic'), mark('underline', 'Underline'),
    `<button type="button" class="tx-btn${on.link ? ' is-on' : ''}${linkOff ? ' is-faded' : ''}" data-fmt="link" aria-label="Link" title="Link"${linkOff ? ' aria-disabled="true"' : ''}>${svg(I.link)}</button>`,
    sep,
    btn('clear', 'Clear Formatting'),
  ].join('');
  return `<div class="tx-row">${items}</div>${open === 'style' ? styleMenuHtml(style) : ''}`;
}

// `checked` holds which toggles are on (text-toggles.js), for their aria-checked only: nothing here shows lit.
// `swatches`: the five [label, key, rgb] of the site's palette as it stands (editor.js), TEXT_COLORS by default.
// `list`: the list the caret is in, if any: a Marker button follows Numbered List and opens its menu (list-markers.js, ours).
// `count`: the block's word count, drawn last in the row (text-count.js, ours).
export function textBarHtml(style, open, color = null, custom = null, checked = {}, swatches = TEXT_COLORS, list = null, count = '') {
  const styleLabel = (STYLES.find(([, v]) => v === style) || STYLES[5])[0];
  const items = [
    `<button type="button" class="tx-btn" aria-label="Squarespace AI" title="Squarespace AI (out of scope)" data-unbuilt disabled>${svg(I.ai)}</button>`,
    sep,
    `<button type="button" class="tx-style" data-fmt="style-menu" aria-label="Text Style" aria-haspopup="menu" aria-expanded="${open === 'style'}">${styleLabel}${svg(I.chevron)}</button>`,
    sep,
    btn('bold', 'Bold', { checked: checked.bold }), btn('italic', 'Italic', { checked: checked.italic }), `<button type="button" class="tx-btn" data-fmt="color-menu" aria-label="Text Color" title="Text Color" aria-haspopup="dialog" aria-expanded="${open === 'color'}">${svg(I.color)}</button>`, btn('scaled', 'Scaled Text', { checked: checked.scaled }), btn('highlight', 'Text Highlight'), btn('link', 'Link'),
    sep,
    `<button type="button" class="tx-btn" data-fmt="align-menu" aria-label="Text Alignment" aria-haspopup="menu" aria-expanded="${open === 'align'}">${svg(I['align:left'])}</button>`,
    sep,
    btn('quote', 'Quote', { checked: checked.quote }), btn('bullet', 'Bullet List', { checked: checked.bullet }), btn('numbered', 'Numbered List', { checked: checked.numbered }),
    list ? `<button type="button" class="tx-btn" data-fmt="marker-menu" aria-label="List Marker" title="List Marker" aria-haspopup="menu" aria-expanded="${open === 'marker'}">${svg(I.marker)}</button>` : '',
    sep,
    btn('symbols', 'Special Characters'), btn('strike', 'Strike', { checked: checked.strike }),
    sep,
    btn('outdent', 'Outdent'), btn('indent', 'Indent'),
    sep,
    btn('clear', 'Clear Formatting'),
  ].join('');
  const styleMenu = open === 'style' ? styleMenuHtml(style) : '';
  const alignMenu = open === 'align' ? `<div class="tx-pop tx-aligns" role="menu">${['left', 'center', 'right', 'justify'].map((a) => btn(`align:${a}`, `Text align: ${a}`, { checked: checked[`align:${a}`] })).join('')}</div>` : '';
  // Text Color (parity/findings/TEXTCOLOR.json): Palette and Custom tabs, five 34px swatches
  // named after the site colors, the current one checked. Custom: a color map, a hue bar, Hex and
  // an Alpha field that changes nothing (`custom` holds the tab's color, null for Palette). Ours: the eyedropper in the
  // Hex field and the Recent row hung under the popover, out of its box (color-recent.js).
  // The tabs are one Tab stop and the swatches another, on the selected tab and the current swatch (else Lightest); the arrow
  // keys move within them (text-menu-keys.js).
  const tab = (label, on) => `<button type="button" role="tab" class="tx-ctab${on ? ' is-on' : ''}" aria-selected="${on}" tabindex="${on ? 0 : -1}" data-ctab="${label}">${label}</button>`;
  const stop = swatches.some(([, k]) => k === color) ? color : swatches[0]?.[1];
  const palette = `<div class="tx-swatches">${swatches.map(([l, k, rgb]) => `<label class="tx-swatch"><span style="background:${rgb}"></span><input type="checkbox" aria-label="${l}" data-fmt="color" data-v="${k}" tabindex="${k === stop ? 0 : -1}" ${color === k ? 'checked' : ''}></label>`).join('')}</div>`;
  const customTab = custom && `<div class="tx-cmap"><i class="tx-cthumb" role="slider" tabindex="0" aria-label="Color Map" ${mapAria(custom.s ?? 0, custom.v ?? 0)}></i></div><div class="tx-chue"><i class="tx-cthumb" role="slider" tabindex="0" aria-label="Hue slider" ${hueAria(custom.h ?? 0)}></i></div><div class="tx-cfields"><input type="text" aria-label="Hex" spellcheck="false" value="${custom.hex}"><input type="text" aria-label="Alpha" value="100%">${recentEyeHtml('tx-ceye')}</div>${recentRowHtml('tx-crecent')}`;
  const colorMenu = open === 'color' ? `<div class="tx-pop tx-colors${custom ? ' is-custom' : ''}" role="dialog" aria-label="Text Color"><div class="tx-ctabs" role="tablist">${tab('Palette', !custom)}${tab('Custom', !!custom)}</div>${custom ? customTab : palette}</div>` : '';
  // The arrows over the row's ends show when it scrolls (editor-shell.css #text-bar.is-scroll): a pointer's way along it.
  // The keys need none, as the focus brings each tool into view (revealInRow), so they are out of the Tab order and hidden.
  const arrows = ['left', 'right'].map((d) => `<button type="button" class="tx-scroll is-${d}" data-tx-scroll="${d === 'left' ? -1 : 1}" tabindex="-1" aria-hidden="true" aria-label="Scroll the tools ${d}">${svg(d === 'left' ? '<path d="M14 6l-6 6 6 6"/>' : '<path d="M10 6l6 6-6 6"/>')}</button>`).join('');
  return `<div class="tx-row">${items}${count}</div>${arrows}${styleMenu}${alignMenu}${colorMenu}${open === 'marker' && list ? listMarkerMenuHtml(list) : ''}`;
}

// Where the bar goes. The oracle's place wherever it fits: 58px above the block's top edge, its left edge on the block's
// (oracle screenshot, TEXTBAR.json: read on a block at the left only). Ours past that, as the oracle was never read near an
// edge (scout 4, 2026-12-10: a right-hand heading's bar ran 300 px off a 1440 window). `bar` is the bar's own size.
// - Across: a bar that would end past the stage's right edge slides left until it ends TX_EDGE inside it, never closer than
//   4px to the stage's left edge. It stays above the block, so sliding never covers the words being written.
// - Down: with no room above the block in the frame (a block high in the view), the bar sits 14px under the block, the
//   oracle's gap between bar and block, when it fits there inside the frame and the stage; only with no room either side does
//   it keep the old place clamped 4px under the frame's top.
// A bar wider than the stage less TX_EDGE on each side scrolls within itself (editor.js placeTextBar, editor-shell.css).
export const TX_EDGE = 8;
export function textBarPosition(block, frame, stage, bar = { width: 0, height: 44 }) {
  const ox = frame.left - stage.left, oy = frame.top - stage.top;
  const right = stage.width - TX_EDGE;
  let left = Math.max(4, ox + block.left + 1);
  if (left + bar.width > right) left = Math.max(4, right - bar.width);
  const above = oy + block.top - 58;
  if (above >= oy + 4) return { left, top: above };
  const below = oy + block.bottom + 14, floor = Math.min(oy + frame.height, stage.height) - TX_EDGE;
  if (bar.height && below + bar.height <= floor) return { left, top: below };
  return { left, top: oy + 4 };
}

// Keeps a bar tool the focus reached in view in a bar that scrolls (the arrows' room at either end kept clear).
export function revealInRow(button, pad = 40) {
  const row = button?.closest?.('.tx-row');
  if (!row || row.scrollWidth <= row.clientWidth) return;
  const all = row.querySelectorAll('button:not(:disabled)');
  if (button === all[0]) { row.scrollLeft = 0; return; } // the first tool and the last show the row's very ends, the word count too
  if (button === all[all.length - 1]) { row.scrollLeft = row.scrollWidth; return; }
  const r = row.getBoundingClientRect(), b = button.getBoundingClientRect();
  if (b.left < r.left + pad) row.scrollLeft -= r.left + pad - b.left;
  else if (b.right > r.right - pad) row.scrollLeft += b.right - (r.right - pad);
}
