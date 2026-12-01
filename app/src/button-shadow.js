// A button type's Shadow (ours): Site Styles > Buttons > a type shows these tiles after its Hover effect, kept in styles.buttons[type].shadow.
// Soft and Lifted are blurs under the button; Hard is a solid offset in the type's fill darkened, a flat sticker look.
export const SHADOWS = ['None', 'Soft', 'Lifted', 'Hard'];
const slug = (n) => n.toLowerCase();
// At rest, and grown under the Lift hover effect.
const DRAW = {
  Soft: ['0px 2px 8px rgba(0, 0, 0, .16)', '0px 6px 14px rgba(0, 0, 0, .22)'],
  Lifted: ['0px 8px 20px rgba(0, 0, 0, .28)', '0px 14px 30px rgba(0, 0, 0, .32)'],
};

// sels: the type's selectors; fill: its fill colour (an Outline button's outline colour), any CSS colour or an 'h,s%,l%' triple.
export function shadowCss(sels, shadow, fill, lift = false) {
  if (!SHADOWS.includes(shadow) || shadow === 'None') return '';
  const color = /^\s*-?[\d.]+\s*,/.test(String(fill)) ? `hsl(${fill})` : fill || 'currentColor';
  const dark = `color-mix(in srgb, ${color} 65%, #000)`;
  const [rest, up] = DRAW[shadow] || [`4px 4px 0px ${dark}`, `6px 6px 0px ${dark}`];
  const on = sels.map((s) => `${s}:is(:hover, :focus-visible)`).join(', ');
  return `${sels.join(', ')} { box-shadow: ${rest}; }\n${lift ? `@media (prefers-reduced-motion: no-preference) { ${on} { box-shadow: ${up}; } }\n` : ''}`;
}

// The tiles, as the Hover effect tiles: each shows its shadow on a small button.
export const shadowTilesHtml = (tier, now = 'None') => `<div class="ss-fx-h ss-bh-h">Shadow</div><div class="ss-fx-grid ss-bh-grid" role="group" aria-label="Shadow">${SHADOWS.map((n) => `<button type="button" class="ss-fx ss-bs ss-bsp-${slug(n)}${n === now ? ' is-on' : ''}" aria-label="${n}" aria-pressed="${n === now}" data-ss-set="buttons.${tier}.shadow" data-v="${n}"><span class="ss-bh-btn">Button</span><span class="ss-fx-n">${n}</span></button>`).join('')}</div>`;
