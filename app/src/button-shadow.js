// A button type's Shadow (ours): Site Styles > Buttons > a type shows these tiles after its Hover effect, kept in
// styles.buttons[type].shadow. Every button of that type draws it; with the Lift hover the shadow grows while hovered.
export const SHADOWS = ['None', 'Soft', 'Lifted', 'Hard'];
const slug = (n) => n.toLowerCase();

// A palette triple ('210,50%,40%') reads as hsl(); any other value is already a CSS colour.
const color = (f) => (/^-?[\d.]+\s*,/.test(String(f)) ? `hsl(${f})` : f);
// Each shadow at rest and grown: Soft and Lifted are blurs, Hard a solid offset in the type's fill darkened.
const BOX = {
  Soft: ['0 2px 8px rgba(0, 0, 0, .16)', '0 6px 16px rgba(0, 0, 0, .22)'],
  Lifted: ['0 8px 18px -4px rgba(0, 0, 0, .3)', '0 14px 28px -6px rgba(0, 0, 0, .36)'],
  Hard: ['4px 4px 0px D', '6px 6px 0px D'],
};

// sels: the type's selectors; fill: its fill, or its outline colour when it has none; lift: its Hover effect is Lift.
export function shadowCss(sels, shadow, fill, lift = false) {
  if (!SHADOWS.includes(shadow) || shadow === 'None') return '';
  const dark = `color-mix(in srgb, ${color(fill)} 65%, #000)`, [rest, grown] = BOX[shadow].map((s) => s.replace('D', dark));
  const on = sels.map((s) => `${s}:is(:hover, :focus-visible)`).join(', ');
  return `${sels.join(', ')} { box-shadow: ${rest}; }\n${lift ? `@media (prefers-reduced-motion: no-preference) { ${on} { box-shadow: ${grown}; } }\n` : ''}`;
}

// The tiles, as the Hover effect tiles: each shows its shadow on a small button.
const SAMPLE = { None: 'none', Soft: '0 2px 6px rgba(0, 0, 0, .25)', Lifted: '0 6px 10px -3px rgba(0, 0, 0, .45)', Hard: '3px 3px 0px #8a8a8a' };
export const shadowTilesHtml = (tier, now = 'None') => `<div class="ss-fx-h ss-bh-h">Shadow</div><div class="ss-fx-grid ss-bh-grid" role="group" aria-label="Shadow">${SHADOWS.map((n) => `<button type="button" class="ss-fx ss-bh ss-bs-${slug(n)}${n === now ? ' is-on' : ''}" aria-label="${n}" aria-pressed="${n === now}" data-ss-set="buttons.${tier}.shadow" data-v="${n}"><span class="ss-bh-btn" style="box-shadow: ${SAMPLE[n]}">Button</span><span class="ss-fx-n">${n}</span></button>`).join('')}</div>`;
