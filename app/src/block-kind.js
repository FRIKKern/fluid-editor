// A block's kind in words, one source for its pill on the canvas (editor.js drawLabels) and its gridcell's name for a
// screen reader (grid-aria.js cellLabel). Scout 11's slice 5: a stand-in Quote, Chart, Menu or Summary was read as
// "Shape" when it took the focus, while its pill and its Layers row said "Quote". A stand-in is a Shape in the model,
// labelled with the Add Block name it was made from (CAP-X13LABELS.json); a Shape's other labels ("Square" on an
// imported page) are not kinds, so it stays "Shape".
export const KIND_NAMES = { text: 'Text', button: 'Button', shape: 'Shape', image: 'Image', video: 'Video', form: 'Form', accordion: 'Accordion', scrolling: 'Scrolling', line: 'Line', map: 'Map', code: 'Code', markdown: 'Markdown', embed: 'Embed', social: 'Social Links', stack: 'Stack', chart: 'Chart', quote: 'Quote' };
// The Add Block kinds not built yet (T11, T12), each a stand-in Shape of the size the oracle gives, columns by rows
// (parity/findings/U5.json sizes). Add Block's tiles are made from this list (editor.js ADD_TYPES).
export const STANDINS = Object.freeze({ Product: [6, 10], 'Pricing Plan': [8, 11], Donation: [6, 15], Scheduling: [8, 17], Summary: [18, 11], Newsletter: [10, 8], Quote: [6, 6], Audio: [6, 3], Calendar: [12, 18], Menu: [12, 28], Chart: [8, 8], 'Search Field': [8, 8], 'Page Link': [8, 5], 'Tag Cloud': [8, 5], RSS: [8, 5], Archive: [8, 21], Instagram: [8, 12], Tock: [18, 2], SoundCloud: [8, 8], Flickr: [8, 9], OpenTable: [8, 8], Zola: [8, 16], Bandsintown: [8, 5] });
export const isStandin = (b) => !!b && b.type === 'shape' && typeof b.label === 'string' && Object.hasOwn(STANDINS, b.label);
export const kindName = (b) => (!b ? 'Block' : isStandin(b) ? b.label : KIND_NAMES[b.type] || 'Block');
