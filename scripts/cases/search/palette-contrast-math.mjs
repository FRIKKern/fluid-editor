import { rgbToHsl } from '../../../app/src/color-math.js';
import { contrastHtml, fixFor, markOf, pairGrid } from '../../../app/src/palette-contrast.js';
import { hardPairs, seeAs, simulate } from '../../../app/src/palette-cvd.js';

export default ({ query }) => {
  const white = '0,0%,100%', black = '0,0%,0%', palette = { white, lightAccent: white, accent: black, darkAccent: black, black };
  const grey = (v) => rgbToHsl([v, v, v]);
  query(fixFor('0,100%,99.96%', white, 21) === '0,100%,0%', 'Fix can reach exactly black from fractional lightness');
  query(fixFor('0,100%,0.04%', black, 21) === '0,100%,100%', 'Fix can reach exactly white from fractional lightness');
  query(fixFor('0,100%,100%', white, 21.01) === null, 'a ratio above 21 has no fix');
  query(fixFor(grey(118), white) === grey(118), 'a colour already above 4.5 needs no movement');
  query(fixFor('0,0%,50.14%', white) === '0,0%,46.4%', 'Fix finds the nearest passing tenth from a fractional lightness');

  query(pairGrid({ ...palette, black: '0,0%,-50%' })[4][0].ratio === 21, 'negative lightness clamps to black for contrast');
  query(pairGrid({ ...palette, white: '0,0%,150%' })[4][0].ratio === 21, 'lightness above 100 clamps to white for contrast');
  query(pairGrid({ ...palette, black: '0,150%,50%' })[4][0].ratio === pairGrid({ ...palette, black: '0,100%,50%' })[4][0].ratio, 'saturation above 100 clamps before contrast');
  query(pairGrid(palette)[0][0].ratio === 1, 'equal colours have a ratio of 1');
  query(Math.abs(pairGrid({ ...palette, accent: '0,100%,50%' })[2][4].ratio - 5.252) < 1e-12, 'red on black uses linear light and the WCAG red weight');
  for (const [byte, mark, shown] of [[89, 'AAA', '7.0'], [90, 'AA', '6.8'], [118, 'AA', '4.5'], [119, 'Large', '4.4'], [148, 'Large', '3.0'], [149, 'Fail', '2.9']]) {
    const v = { ...palette, accent: grey(byte) };
    query(pairGrid(v)[2][0].mark === mark && contrastHtml(v, 'accent|white').includes(`Accent on Light: ${shown}, ${mark}`), `grey ${byte} displays ${shown} and ${mark} on white`);
  }
  query([3, 4.5, 7].map(markOf).join() === 'Large,AA,AAA', 'WCAG thresholds are inclusive');

  query(simulate([255, 0, 0], 'greyscale').join() === '127,127,127', 'greyscale uses linear light before encoding sRGB');
  query(simulate(Uint8ClampedArray.of(128, 0, 0), 'greyscale').join() === '60,60,60', 'byte arrays keep fractions during the linear-light transform');
  query(simulate([300, -10, NaN], 'greyscale').join() === '127,127,127', 'CVD clamps RGB inputs before the matrix');
  query(seeAs({ accent: '0,150%,50%' }, 'greyscale').accent === rgbToHsl([127, 127, 127]), 'simulated palette colours clamp HSL channels');
  try { query(simulate([1, 2, 3], 'constructor').join() === '1,2,3', 'an unknown CVD mode returns an unchanged colour'); }
  catch { query(false, 'an unknown CVD mode threw instead of returning an unchanged colour'); }
  try { query(seeAs(palette, 'toString').accent === black && hardPairs(palette, 'toString').length === 0, 'unrecognized CVD modes leave the palette alone'); }
  catch { query(false, 'an unknown CVD mode threw instead of returning the palette'); }
};
