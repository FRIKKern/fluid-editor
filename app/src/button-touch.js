// Button Hover effects on touch screens (ours): a phone has no hover, so its :hover either never shows or sticks after
// the tap. The hover rules go under (hover: hover); on (hover: none) the same rules play while the finger is down (:active).
// Keyboard focus shows them on both.

// The selectors that show a button type's effect: each selector hovered or focused, with an optional tail (::after, > x).
export const pressSelectors = (sels, tail = '') => sels.map((s) => `${s}:hover${tail}, ${s}:focus-visible${tail}`).join(', ');

// css: a type's effect rules written with pressSelectors; '' stays '' (None writes nothing).
export const touchWrap = (css) => (css ? `@media (hover: hover) { ${css} }\n@media (hover: none) { ${css.replaceAll(':hover', ':active')} }\n` : '');
