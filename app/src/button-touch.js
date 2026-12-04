// Button Hover effects on touch screens (ours): a phone has no hover, so its :hover either never shows or sticks after
// the tap. The hover rules skip coarse (finger) pointers, so no tap leaves them stuck; on (hover: none) the same rules play
// while the finger is down (:active) and let go with it. Keyboard focus shows them on both. A screen with no pointer at
// all (a headless browser) is not coarse, so it keeps :hover.

// The selectors that show a button type's effect: each selector hovered or focused, with an optional tail (::after, > x).
export const pressSelectors = (sels, tail = '') => sels.map((s) => `${s}:hover${tail}, ${s}:focus-visible${tail}`).join(', ');

// css: a type's effect rules written with pressSelectors; '' stays '' (None writes nothing).
export const touchWrap = (css) => (css ? `@media not all and (pointer: coarse) { ${css} }\n@media (hover: none) { ${css.replaceAll(':hover', ':active')} }\n` : '');
