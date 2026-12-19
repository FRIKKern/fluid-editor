// An exported page read with scripts off (ours, not read on the oracle): email previews, reading apps, reader modes and
// visitors who turn scripts off. Export HTML and Export Site write NOSCRIPT_HEAD in the file's <head>; a <noscript> style
// applies only while scripts are off, so with them on nothing changes. Modelled on site.css's @media print rules: every
// accordion description open (titles as they are), every menu of a Menu block one under the other, blocks that wait for
// an On Appear or site animation at rest, charts drawn, and the buttons that need scripts (a video's own Play and bar,
// Show data, the Search Field, the corner player) hidden. page.html needs scripts to draw at all, so only the export
// carries it.
const RULES = [
  '.accordion-item__dropdown { display: block !important; height: auto !important; }',
  '.menu-block .menus > .menu[hidden] { display: block; }',
  '.menu-block .menus > .menu + .menu { margin-top: 80px; }',
  '.fe-block[data-appear-wait], .fe-block[data-appear-wait] [data-split], .fe-block[data-appear-wait] [data-split] > span, .fe-appear-wait, body[data-site-anim] .fe-block.site-anim-wait > :not(style) { transform: none !important; translate: none !important; opacity: 1 !important; clip-path: none !important; }',
  '.fe-chart-plot .fe-chart-bar { transform: none !important; }',
  '.fe-chart-plot .fe-chart-line, .fe-chart-plot .fe-chart-area { clip-path: none !important; }',
  '.fe-chart-plot .fe-chart-point { opacity: 1 !important; }',
  '.fe-chart-plot .fe-chart-pie { -webkit-mask-image: none !important; mask-image: none !important; }',
  '.vp-play, .vp-bar, .vp-menu, .vp-resume, .fe-video-dock, .fe-chart-data-toggle, .search-block { display: none !important; }',
];
export const NOSCRIPT_HEAD = `<noscript><style>\n${RULES.join('\n')}\n</style></noscript>`;

// A video player with its own buttons is written with the browser's controls as well, so it can still be played with
// scripts off; the export's first script takes them off again, leaving the player's own buttons. A <video with an earlier
// <video before it and no > between them is skipped (the lookbehind): both read on to the same >, so the earlier one's
// match or miss decides it, and from each <video reading on to the end made 40,000 "<video " with no > take about 4 s.
export const nativeControls = (html) => html.replace(/<video (?<!<video [^>]*?<video )([^>]*)><\/video><button type="button" class="vp-play"/g, '<video controls data-noscript-controls $1></video><button type="button" class="vp-play"');
export const NATIVE_CONTROLS_OFF_SCRIPT = "for (const v of document.querySelectorAll('video[data-noscript-controls]')) { v.removeAttribute('controls'); v.controls = false; }";
