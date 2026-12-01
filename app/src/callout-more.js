// The Text callout kinds after Success (text-callout.js): [key, name, palette role or a fixed 'h,s%,l%', the svg's inside on
// a 24 grid, and how it differs]. Question takes the Light accent, Important a fixed red, Example the Dark accent at half
// strength (mix: the band's share against white) and Quote the Text colour (the palette's black), its title off until typed.
// Ours. Nothing imported, so text-callout.js can spread it in at load.
export const MORE_CALLOUTS = [
  ['question', 'Question', 'lightAccent', '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17v.5"/>', {}],
  ['important', 'Important', '0,72%,45%', '<path d="M12 3.5L2.5 20h19z"/><path d="M12 9v5.5M12 17.2v.3"/>', {}],
  ['example', 'Example', 'darkAccent', '<path d="M9.5 3.5h5M10.5 3.5v6L5 19a1.2 1.2 0 0 0 1 1.5h12a1.2 1.2 0 0 0 1-1.5l-5.5-9.5v-6M7.5 15h9"/>', { mix: 0.5 }],
  ['quote', 'Quote', 'black', '<path d="M4 18v-5.5C4 8.5 6 6 9.5 5.5M4 12.5h5V18H4zM13 18v-5.5c0-4 2-6.5 5.5-7M13 12.5h5V18h-5z"/>', { noTitle: true }],
];
