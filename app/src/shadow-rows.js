// Drop Shadow's rows (ours, not read on the oracle): Offset X and Offset Y from -50 to 50px, Blur from 0 to 50px, and Color,
// the block colour popup with its opacity bar. They start at the shadow drawn before they were here, 2, 2 and 3px in the
// block's own text colour, so a shadow switched on looks the same until a row changes. Off hides them and keeps the values.
// Rule it mirrors: Stroke, whose rows show under its switch while it is on (strokeRows in block-panel.js).
export const SHADOW_LIMITS = { shadowX: [-50, 50], shadowY: [-50, 50], shadowBlur: [0, 50] };

// A colour of '' means none set: the shadow takes the block's text colour, as drop-shadow does with no colour given.
export const shadowOf = (d) => ({ x: d.shadowX ?? 2, y: d.shadowY ?? 2, blur: d.shadowBlur ?? 3, color: d.shadowColor || '' });

export function shadowCss(d) {
  const s = shadowOf(d);
  return `drop-shadow(${s.color ? `${s.color} ` : ''}${s.x}px ${s.y}px ${s.blur}px)`;
}

const attr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// The <> pull on the right of the field, as on a video's Thickness (data-scrub in editor.js); ArrowUp and ArrowDown step it.
const SCRUB = '<svg width="14" height="8" viewBox="0 0 14 8" fill="none" stroke="currentColor" stroke-width="1"><path d="M4 .5.5 4 4 7.5M10 .5 13.5 4 10 7.5"/></svg>';
const field = (label, key, v) => `<div class="sp-row bp-shadow-row"><span class="sp-label">${label}</span><span class="sp-ctl"><label class="bp-vfield"><input type="text" aria-label="Shadow ${label}" data-design="${key}" value="${v}px" autocomplete="off" spellcheck="false"><span class="bp-vscrub" data-scrub="${key}" aria-hidden="true">${SCRUB}</span></label></span></div>`;

// The rows under the switch, or nothing while it is off.
export function shadowRowsHtml(d) {
  if (!d.shadow) return '';
  const s = shadowOf(d);
  return field('Offset X', 'shadowX', s.x) + field('Offset Y', 'shadowY', s.y) + field('Blur', 'shadowBlur', s.blur)
    + `<div class="sp-row bp-shadow-row"><span class="sp-label">Color</span><span class="sp-ctl"><button type="button" class="bp-swatch sh-swatch-btn" data-shape-act="shadowColor" aria-label="Shadow Color"><i style="background:${attr(s.color || 'currentColor')}"></i></button></span></div>`;
}
