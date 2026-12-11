// scripts/cases/chrome/dark-contrast.mjs: Dark Mode's contrast (ss-dark-contrast.js) in plain Node. With the starter
// palette and Follow visitor, the switched Dark 1 and Dark 2 sections read body text at 4.5:1 and headings at 3:1 or
// more (white on the purple read 3.43:1), on a derived background drawn only on [data-dark-set] sections; Off writes
// nothing; every palette pack reads at its lines; a row the author set is never changed and, short of its line, puts
// one warning in the Dark Mode view naming the colours and the fix; the starter palette gets none. The help text
// names the footer switch the page, the export and Preview draw.
import { darkContrast, darkContrastCss, darkContrastWarning } from '../../../app/src/ss-dark-contrast.js';
import { darkModeHtml, FOLLOW } from '../../../app/src/ss-dark-mode.js';
import { ROW_NAMES, contrastOf, rowValue, SECTION_BG } from '../../../app/src/theme-rows.js';
import { PALETTES, siteStylesCss, VARS, BASE_VARS } from '../../../app/src/site-style-packs.js';

export default ({ errors }) => {
  const is = (what, ok, got) => { if (!ok) errors.push(`dark-contrast: ${what}: ${JSON.stringify(got)}`); };
  const on = { darkMode: { follow: FOLLOW } }, P2 = ROW_NAMES.indexOf('Paragraph 2'), H1 = ROW_NAMES.indexOf('Heading 1');
  const lines = (r) => r.rows.every((x) => x.ratio >= x.line);

  // On main the starter's Dark 1 read white on purple at 3.43:1.
  const v = Object.fromEntries(VARS.map((k, i) => [k, BASE_VARS[i]]));
  const was = contrastOf(rowValue({}, false, 'Dark 1', P2), rowValue({}, false, 'Dark 1', SECTION_BG), v);
  is('the starter palette alone reads Dark 1 at 3.43:1', was.toFixed(2) === '3.43', was);

  const starter = darkContrast(on), byName = Object.fromEntries(starter.map((r) => [r.theme, r]));
  is('Follow visitor reads the four default dark themes', JSON.stringify(Object.keys(byName).sort()) === JSON.stringify(['Dark 1', 'Dark 2', 'Darkest 1', 'Darkest 2']), Object.keys(byName));
  for (const r of starter) is(`starter ${r.theme}: every row at its line`, lines(r), r.rows.map((x) => `${x.name} ${x.ratio.toFixed(2)}/${x.line}`));
  const p2 = byName['Dark 1']?.rows.find((x) => x.name === 'Paragraph 2'), h1 = byName['Dark 2']?.rows.find((x) => x.name === 'Heading 1');
  is('starter Dark 1: Paragraph 2 white at 4.5:1 or more', p2?.color === '#FFFFFF' && p2.ratio >= 4.5, p2);
  is('starter Dark 2: Heading 1 at 3:1 or more', h1 && h1.ratio >= 3, h1);
  is('starter Dark 1: the derived background keeps the purple hue, darker', byName['Dark 1']?.bg === '#A441F5', byName['Dark 1']?.bg);

  const css = darkContrastCss(on);
  is('the derived background is drawn on switched sections only', /\.page-section\[data-dark-set="dark"\] \{ --section-bg: #A441F5; \}/.test(css) && !/data-section-theme/.test(css), css);
  is('Darkest 1 needs no rule', !css.includes('"black"'), css);
  is('the page head carries it', siteStylesCss(on).includes('[data-dark-set="dark"]'), '');
  is('Off writes nothing', darkContrastCss({ darkMode: { follow: 'Off' } }) === '' && darkContrastCss({}) === '' && !siteStylesCss({ darkMode: { follow: 'Off' } }).includes('data-dark-set'), '');
  is('the starter palette has no warning', darkContrastWarning(on) === '', darkContrastWarning(on));

  for (const p of PALETTES) {
    const short = darkContrast({ ...on, palette: p.id }).filter((r) => !lines(r));
    is(`palette ${p.id}: every switched section at its lines`, !short.length, short.map((r) => r.theme));
  }
  // An edited palette whose Light is mid grey still reads: the headings and text take white or black.
  const grey = darkContrast({ ...on, colors: { white: '0,0%,62%', black: '0,0%,38%', darkAccent: '0,0%,50%' } });
  is('a grey palette still reads at its lines', grey.every(lines), grey.map((r) => [r.theme, r.css]));

  // The author's own Paragraph 2 in Dark 1: kept as set, and warned about with its colour, background and fix.
  const own = { ...on, themeRows: { 'Dark 1': { [P2]: { rgb: [160, 120, 200], a: 1 } } } };
  const ownCss = darkContrastCss(own), warn = darkContrastWarning(own);
  is('the own row is not changed', !/--section-ink/.test(ownCss), ownCss);
  is('one warning names the row, its colour, the background and the ratio', (warn.match(/class="ss-dark-warn"/g) || []).length === 1 && warn.includes('Dark 1: Paragraph 2 #A078C8 on #A441F5 reads 1.29:1, needs 4.5:1'), warn);
  is('and the fix', warn.includes('open Colors, then Dark 1') && warn.includes('lighter or darker'), warn);
  // The author's own background: not changed either, and the warning says so.
  const bgOwn = { ...on, themeRows: { 'Dark 2': { [SECTION_BG]: { rgb: [150, 150, 150], a: 1 } } } };
  is('an own background gets no derived rule', !darkContrastCss(bgOwn).includes('"dark-bold"'), darkContrastCss(bgOwn));
  is('and a warning naming it', darkContrastWarning(bgOwn).includes('on your background #969696') && darkContrastWarning(bgOwn).includes('or the Section Background'), darkContrastWarning(bgOwn));
  // A heading the author set that reads is no reason to warn.
  const fine = { ...on, themeRows: { 'Dark 1': { [H1]: { rgb: [255, 255, 255], a: 1 } } } };
  is('an own row at its line gives no warning', darkContrastWarning(fine) === '', darkContrastWarning(fine));

  const select = (k, l, val) => `[${k}|${l}|${val}]`;
  const view = darkModeHtml(own, { select, warning: warn }), offView = darkModeHtml({}, { select, warning: warn });
  is('the Dark Mode view shows the warning with Follow visitor', view.includes('ss-dark-warn'), view);
  is('and not when Off', !offView.includes('ss-dark-warn'), offView);
  is('the help text names the footer switch and Preview', view.includes('A Light and Dark switch at the bottom of the footer') && view.includes('Preview shows it too'), view);
};
