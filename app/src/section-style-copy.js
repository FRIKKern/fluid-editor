// Copy Style and Paste Style on Edit Section's Design tab (ours, not read on the oracle, like the block's Copy Properties).
// The look of a section: gap, height and Fill Screen, vertical alignment, the divider rows, the background's kind, gradient, width
// and filter, and the colour theme. Never its blocks, rows, anchor or pictures. The copy lives for this editor session.
const KEYS = ['gap', 'rowGap', 'height', 'customHeight', 'flat', 'gutter', 'valign',
  'divider', 'dividerShape', 'dividerStroke', 'dividerColor', 'dividerThickness', 'dividerWidth', 'dividerHeight', 'dividerAlign', 'dividerFlip', 'dividerFlipY',
  'bgKind', 'bgGradient', 'bgWidth', 'bgFilter', 'bgFilterStrength', 'theme'];

export const copySectionStyle = (s) => Object.fromEntries(KEYS.filter((k) => s[k] !== undefined).map((k) => [k, structuredClone(s[k])]));

// A value the copy has not is one the section takes its default for, so it goes.
export function pasteSectionStyle(s, style) {
  for (const k of KEYS) if (k in style) s[k] = structuredClone(style[k]); else delete s[k];
}

// Paste is greyed until a style is copied.
export const sectionStyleCopyHtml = (copied) => `<div class="sp-head">Style</div><div class="sp-style-copy">`
  + '<button type="button" class="sp-shuffle" data-sact="copyStyle">Copy Style</button>'
  + `<button type="button" class="sp-shuffle" data-sact="pasteStyle"${copied ? '' : ' disabled aria-disabled="true"'}>Paste Style</button></div>`;
